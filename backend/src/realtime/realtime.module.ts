import { Global, Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway.js';

/** Temps réel Socket.IO, global : commandes et stock l'utilisent pour prévenir les écrans. */
@Global()
@Module({
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
