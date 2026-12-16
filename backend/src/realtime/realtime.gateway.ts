import { Logger, type OnModuleDestroy } from '@nestjs/common';
import { Public, WsAuthenticator } from '@nestjs/authentication';
import {
  ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer,
  type OnGatewayConnection, type OnGatewayInit,
} from '@nestjs/websockets';
import { SkipThrottle } from '@nestjs/throttler';
import type { Server, Socket } from 'socket.io';
import type { AuthUser } from '../auth/auth.types.js';
import { stockItemOut } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { blockedReason } from '../subscription/subscription.access.js';

/** Contrôle des connexions ouvertes : une révocation coupe le direct en moins d'une minute. */
export const RECHECK_MS = 60_000;
/** Une page de suivi n'écoute que quelques commandes ; au-delà, c'est un abus. */
const MAX_ORDER_ROOMS = 5;

const restaurantRoom = (id: string) => `restaurant:${id}`;
const orderRoom = (id: string) => `order:${id}`;

interface SocketData {
  user?: AuthUser;
  orderRooms?: number;
}
type Client = Socket<Record<string, never>, Record<string, never>, Record<string, never>, SocketData>;

type JoinReply = { ok: true } | { ok: false; error: string };

/**
 * Temps réel (docs/backend.md, « Socket.IO ») :
 * - personnel : jeton dans `auth.token` ; le SERVEUR le place dans `restaurant:{id}` (jamais le navigateur) ;
 * - client : `join { room: "order:{id}" }` pour suivre sa commande (l'identifiant, impossible à deviner, sert de clé).
 * Événements : order.created, order.updated, stock.updated (ajouté), stock.low.
 *
 * Une connexion ouverte garde son utilisateur : on revérifie donc chaque minute le jeton (expiration,
 * « déconnecter partout », compte désactivé) et l'abonnement, et on coupe ce qui n'est plus valide.
 * Une seule instance d'API : pour plusieurs, il faudra l'adaptateur Redis de Socket.IO.
 */
// Le limiteur HTTP global ne sait pas lire une connexion Socket.IO ; les abus sont bornés par MAX_ORDER_ROOMS.
@SkipThrottle()
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
  private readonly logger = new Logger(RealtimeGateway.name);
  private timer?: NodeJS.Timeout;

  @WebSocketServer()
  private server!: Server;

  constructor(private readonly wsAuth: WsAuthenticator, private readonly prisma: PrismaService) {}

  afterInit() {
    this.timer = setInterval(() => void this.recheck(), RECHECK_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async handleConnection(client: Client) {
    try {
      const hasToken = typeof client.handshake.auth?.token === 'string' && client.handshake.auth.token.length > 0;
      // Sans jeton : visiteur (suivi de commande). Avec un jeton invalide : connexion fermée.
      const result = await this.wsAuth.authenticateConnection(client, undefined, { required: hasToken });
      if (!client.connected) return;
      const user = result?.user as AuthUser | undefined;
      if (!user) return;
      if (!(await this.allowed(user))) {
        client.disconnect(true);
        return;
      }
      client.data.user = user;
      await client.join(restaurantRoom(user.restaurantId!));
    } catch (e) {
      // Nest ignore la promesse de handleConnection : une erreur non rattrapée arrêterait le processus.
      this.logger.error('Connexion temps réel refusée', (e as Error).stack);
      client.disconnect(true);
    }
  }

  /** Membre d'un restaurant dont l'abonnement est actif (le mode support voit même un compte bloqué). */
  private async allowed(user: AuthUser) {
    if (!user.restaurantId || user.mustChangePassword) return false;
    if (user.support) return true;
    const sub = await this.prisma.subscription.findUnique({ where: { restaurantId: user.restaurantId }, select: { status: true, renewsAt: true } });
    return !blockedReason(sub);
  }

  /**
   * Le frontend envoie `join` après connexion. Salle du restaurant : acceptée seulement si c'est la sienne
   * (il y est déjà) ; salle d'une commande : ouverte à tous, si la commande existe.
   */
  @Public()
  @SubscribeMessage('join')
  async join(@ConnectedSocket() client: Client, @MessageBody() body: unknown): Promise<JoinReply> {
    const room = typeof body === 'object' && body && 'room' in body && typeof body.room === 'string' ? body.room : '';
    if (room.startsWith('restaurant:')) {
      return client.rooms.has(room) ? { ok: true } : { ok: false, error: 'Accès refusé.' };
    }
    const id = room.startsWith('order:') ? room.slice('order:'.length) : '';
    if (!id || id.length > 40) return { ok: false, error: 'Salle inconnue.' };
    if (client.rooms.has(room)) return { ok: true };
    if ((client.data.orderRooms ?? 0) >= MAX_ORDER_ROOMS) return { ok: false, error: 'Trop de commandes suivies.' };
    const exists = await this.prisma.order.count({ where: { id } });
    if (!exists) return { ok: false, error: 'Commande introuvable.' };
    client.data.orderRooms = (client.data.orderRooms ?? 0) + 1;
    await client.join(room);
    return { ok: true };
  }

  /** Revérifie chaque connexion du personnel ; coupe celles dont le jeton ou l'accès n'est plus valable. */
  async recheck() {
    if (!this.server) return;
    for (const client of [...this.server.sockets.sockets.values()] as Client[]) {
      if (!client.data.user) continue;
      try {
        const result = await this.wsAuth.authenticateConnection(client, undefined, { required: true });
        const user = result?.user as AuthUser | undefined;
        if (!client.connected) continue;
        if (!user || user.restaurantId !== client.data.user.restaurantId || !(await this.allowed(user))) {
          client.disconnect(true);
          continue;
        }
        client.data.user = user;
      } catch (e) {
        this.logger.error('Revérification temps réel impossible', (e as Error).stack);
      }
    }
  }

  // ----------------------------------------------------------------- émission

  orderCreated(restaurantId: string, order: { id: string }) {
    this.server?.to(restaurantRoom(restaurantId)).emit('order.created', order);
  }

  orderUpdated(restaurantId: string, order: { id: string }) {
    this.server?.to([restaurantRoom(restaurantId), orderRoom(order.id)]).emit('order.updated', order);
  }

  /**
   * Stock modifié (vente, annulation, mouvement manuel) : envoie les articles à jour à l'équipe,
   * et `stock.low` pour ceux qui viennent de passer sous leur seuil d'alerte.
   * `deltas` : variation appliquée à chaque article (négative = baisse).
   */
  async stockChanged(restaurantId: string, deltas: Map<string, number>) {
    if (!this.server || !deltas.size) return;
    try {
      const items = await this.prisma.stockItem.findMany({ where: { restaurantId, id: { in: [...deltas.keys()] } } });
      if (!items.length) return;
      const out = items.map(stockItemOut);
      this.server.to(restaurantRoom(restaurantId)).emit('stock.updated', out);
      const low = out.filter((i) => {
        const delta = deltas.get(i.id) ?? 0;
        const before = i.quantity - delta;
        return delta < 0 && i.alertThreshold > 0 && i.quantity <= i.alertThreshold && before > i.alertThreshold;
      });
      if (low.length) this.server.to(restaurantRoom(restaurantId)).emit('stock.low', low);
    } catch (e) {
      // Le direct est un plus : une erreur ici ne doit jamais faire échouer la vente qui l'a déclenché.
      this.logger.error('Envoi du stock en direct impossible', (e as Error).stack);
    }
  }
}
