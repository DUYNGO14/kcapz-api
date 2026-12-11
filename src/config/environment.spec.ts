import { environmentSchema, parseCorsOrigins } from './environment.js';

describe('environment configuration', () => {
  it('uses safe development defaults when optional database configuration is absent', () => {
    expect(environmentSchema.parse({})).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      CORS_ORIGINS: '',
    });
  });

  it('rejects invalid ports and non-PostgreSQL database URLs', () => {
    expect(environmentSchema.safeParse({ PORT: '70000' }).success).toBe(false);
    expect(
      environmentSchema.safeParse({ DATABASE_URL: 'https://example.test' })
        .success,
    ).toBe(false);
  });

  it('requires a database URL in production and validates Observe keys as a pair', () => {
    expect(
      environmentSchema.safeParse({ NODE_ENV: 'production' }).success,
    ).toBe(false);
    expect(
      environmentSchema.safeParse({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:password@localhost:5432/postgres',
      }).success,
    ).toBe(false);
    expect(
      environmentSchema.safeParse({
        OBSERVE_APP_KEY: 'configured',
        OBSERVE_APP_SECRET: '',
      }).success,
    ).toBe(false);
  });

  it('parses a comma-separated CORS origin allowlist', () => {
    expect(
      parseCorsOrigins('https://store.example, https://admin.example,'),
    ).toEqual(['https://store.example', 'https://admin.example']);
    expect(environmentSchema.safeParse({ CORS_ORIGINS: '*' }).success).toBe(
      false,
    );
    expect(
      environmentSchema.safeParse({
        CORS_ORIGINS: 'https://store.example/path',
      }).success,
    ).toBe(false);
  });
});
