import { Module } from '@nestjs/common';
import { MenuController } from '../menu/menu.controller.js';
import { MenuService } from '../menu/menu.service.js';
import { StockController } from '../stock/stock.controller.js';
import { StockService } from '../stock/stock.service.js';
import { StatsController } from '../stats/stats.controller.js';
import { TablesController } from '../tables/tables.controller.js';
import { TeamController } from '../team/team.controller.js';

/** Espace de gestion du restaurant : stock, menu & recettes, tables (étape 3), équipe (étape 7). */
@Module({
  controllers: [StockController, MenuController, TablesController, StatsController, TeamController],
  providers: [StockService, MenuService],
  exports: [StockService, MenuService],
})
export class BackOfficeModule {}
