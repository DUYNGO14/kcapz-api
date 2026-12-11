import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  it('reports readiness when PostgreSQL responds', async () => {
    const prisma = new PrismaService(new ConfigService());
    const check = vi.spyOn(prisma, 'checkConnectivity').mockResolvedValue();
    const service = new HealthService(prisma);

    await expect(service.isReady()).resolves.toBe(true);
    expect(check).toHaveBeenCalledOnce();
  });

  it('reports unavailable without exposing database error details', async () => {
    const prisma = new PrismaService(new ConfigService());
    vi.spyOn(prisma, 'checkConnectivity').mockRejectedValue(
      new Error('private connection detail'),
    );
    const service = new HealthService(prisma);

    await expect(service.isReady()).resolves.toBe(false);
  });
});
