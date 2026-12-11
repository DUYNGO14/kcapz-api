import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

@Injectable()
export class HealthService {
  constructor(private readonly prismaService: PrismaService) {}

  async isReady(): Promise<boolean> {
    try {
      await this.prismaService.checkConnectivity();
      return true;
    } catch {
      return false;
    }
  }
}
