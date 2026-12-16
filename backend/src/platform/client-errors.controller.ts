import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { requestMeta } from '../common/request-context.js';
import { ErrorLogService } from './error-log.service.js';

const clientErrorSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  stack: z.string().max(8000).optional(),
  /** Page où l'erreur est survenue : seul le chemin est gardé (jamais la chaîne de requête). */
  url: z.string().max(500).optional(),
});

/** Erreurs d'écran remontées par le navigateur (pages qui plantent chez un restaurant ou un client). */
@Controller('client-errors')
export class ClientErrorsController {
  constructor(private readonly errors: ErrorLogService) {}

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  @HttpCode(204)
  async report(@Body({ schema: clientErrorSchema }) body: z.infer<typeof clientErrorSchema>) {
    let path: string | undefined;
    try { path = body.url ? new URL(body.url, 'http://x').pathname : undefined; } catch { path = undefined; }
    await this.errors.record({
      source: 'web', message: body.message, stack: body.stack, path,
      requestId: requestMeta()?.requestId, userAgent: requestMeta()?.userAgent,
    });
  }
}
