import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service.js';

/** Sonde de santé : utilisée en local et par l'hébergeur pour savoir si l'API est prête. */
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    const db = await this.prisma.ping();
    const body = { status: db ? 'ok' : 'degraded', database: db ? 'up' : 'down', time: new Date().toISOString() };
    if (!db) throw new ServiceUnavailableException(body);
    return body;
  }
}
