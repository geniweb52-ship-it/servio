import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/** Informations de la requête en cours, lisibles partout (journal d'audit, erreurs, tentatives de connexion). */
export interface RequestMeta {
  requestId: string;
  ip?: string;
  userAgent?: string;
}

const storage = new AsyncLocalStorage<RequestMeta>();

export function requestMeta(): RequestMeta | undefined {
  return storage.getStore();
}

/**
 * Donne un identifiant à chaque requête (en-tête `x-request-id`, renvoyé au client) :
 * une erreur signalée par un restaurant se retrouve ainsi dans la page « Erreurs ».
 * Derrière un proxy (Render), activer `trust proxy` pour que l'IP soit celle du client.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const header = req.headers['x-request-id'];
    const requestId = typeof header === 'string' && /^[\w-]{8,64}$/.test(header) ? header : randomUUID();
    res.setHeader('x-request-id', requestId);
    storage.run({ requestId, ip: req.ip, userAgent: (req.headers['user-agent'] ?? '').slice(0, 300) }, next);
  }
}
