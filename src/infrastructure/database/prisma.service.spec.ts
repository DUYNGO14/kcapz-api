import { PrismaService } from './prisma.service.js';
import { ConfigService } from '@nestjs/config';

describe('PrismaService', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('allows the Nest app to initialize before database credentials are configured', () => {
    vi.stubEnv('DATABASE_URL', '');
    const service = new PrismaService(new ConfigService({ DATABASE_URL: '' }));

    expect(() => service.client).toThrow('Set DATABASE_URL');
  });

  it('reuses one client for queries', async () => {
    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:password@localhost:5432/postgres',
    );
    const service = new PrismaService(
      new ConfigService({
        DATABASE_URL: 'postgresql://user:password@localhost:5432/postgres',
      }),
    );

    expect(service.client).toBe(service.client);
    await service.onModuleDestroy();
  });
});
