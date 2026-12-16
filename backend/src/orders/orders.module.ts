import { Module } from '@nestjs/common';
import { PublicController } from '../public/public.controller.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

/** Commandes : création transactionnelle (mini-site / QR et caisse), statuts, encaissement et suivi. */
@Module({
  controllers: [PublicController, OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
