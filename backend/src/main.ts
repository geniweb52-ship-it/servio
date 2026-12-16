import { Logger, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { ServioIoAdapter } from './realtime/io.adapter.js';
import type { Env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<Env, true>);

  // Derrière Render : l'adresse IP du client est lue dans X-Forwarded-For (limites anti-abus, journal).
  const proxies = config.get('TRUST_PROXY', { infer: true });
  if (proxies > 0) app.set('trust proxy', proxies);

  // Seul le frontend SERVIO (localhost en dev, Vercel en prod) peut appeler l'API depuis un navigateur.
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }), credentials: true });
  // Temps réel (Socket.IO) sur le même port, avec les mêmes origines autorisées.
  app.useWebSocketAdapter(new ServioIoAdapter(app, config.get('CORS_ORIGINS', { infer: true })));
  app.enableShutdownHooks();
  // Valide chaque corps de requête qui déclare un schéma Zod (@Body({ schema })).
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`API SERVIO prête sur http://localhost:${port}`, 'Bootstrap');
}
await bootstrap();
