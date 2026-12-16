import { ArgumentsHost, Catch, HttpException, Injectable } from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthUser } from '../auth/auth.types.js';
import { requestMeta } from '../common/request-context.js';
import { ErrorLogService } from './error-log.service.js';

/**
 * Filtre global : enregistre toute erreur serveur (500 et plus) dans la page « Erreurs »
 * du super-admin, puis laisse Nest répondre comme d'habitude (aucun détail interne au client).
 */
@Catch()
@Injectable()
export class AllExceptionsFilter {
  private base?: BaseExceptionFilter;
  constructor(private readonly adapterHost: HttpAdapterHost, private readonly errors: ErrorLogService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() === 'http') {
      const status = exception instanceof HttpException ? exception.getStatus() : 500;
      if (status >= 500) {
        const req = host.switchToHttp().getRequest<Request & { user?: AuthUser | null }>();
        const route = (req.route as { path?: string } | undefined)?.path;
        void this.errors.record({
          source: 'api',
          status,
          method: req.method,
          // le modèle de route (/orders/:id) regroupe les occurrences ; jamais la chaîne de requête
          path: route ?? req.path,
          message: exception instanceof Error ? `${exception.name}: ${exception.message}` : String(exception),
          stack: exception instanceof Error ? exception.stack : undefined,
          userId: req.user?.id,
          restaurantId: req.user?.restaurantId,
          requestId: requestMeta()?.requestId,
          userAgent: requestMeta()?.userAgent,
        });
      }
    }
    // L'adaptateur HTTP n'existe qu'une fois l'application créée : réponse standard de Nest.
    this.base ??= new BaseExceptionFilter(this.adapterHost.httpAdapter);
    this.base.catch(exception, host);
  }
}
