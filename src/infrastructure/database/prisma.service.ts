import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private instance?: PrismaClient;

  constructor(private readonly configService: ConfigService) {}

  get client(): PrismaClient {
    if (!this.instance) {
      const connectionString = this.configService.get<string>('DATABASE_URL');
      if (!connectionString) {
        throw new Error('Set DATABASE_URL before using database services');
      }
      this.instance = new PrismaClient({
        adapter: new PrismaPg({ connectionString }),
      });
    }
    return this.instance;
  }

  async checkConnectivity(): Promise<void> {
    await this.client.$queryRaw`SELECT 1 AS ok`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.instance?.$disconnect();
  }
}
