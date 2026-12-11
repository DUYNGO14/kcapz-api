import { z } from 'zod';
import type { ConfigService } from '@nestjs/config';

const POSTGRES_PROTOCOLS = ['postgres:', 'postgresql:'];

function isOriginAllowlist(value: string): boolean {
  return value.split(',').every((entry) => {
    const origin = entry.trim();
    if (!origin) return true;
    try {
      const parsed = new URL(origin);
      return (
        ['http:', 'https:'].includes(parsed.protocol) &&
        parsed.origin === origin &&
        parsed.pathname === '/' &&
        !parsed.search &&
        !parsed.hash
      );
    } catch {
      return false;
    }
  });
}

export const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z
      .string()
      .url()
      .refine((value) => POSTGRES_PROTOCOLS.includes(new URL(value).protocol), {
        message: 'DATABASE_URL must use the PostgreSQL protocol',
      })
      .optional(),
    DIRECT_URL: z
      .string()
      .url()
      .refine((value) => POSTGRES_PROTOCOLS.includes(new URL(value).protocol), {
        message: 'DIRECT_URL must use the PostgreSQL protocol',
      })
      .optional(),
    CORS_ORIGINS: z
      .string()
      .default('')
      .refine(
        isOriginAllowlist,
        'CORS_ORIGINS must contain exact http(s) origins',
      ),
    OBSERVE_APP_KEY: z.string().optional(),
    OBSERVE_APP_SECRET: z.string().optional(),
  })
  .superRefine((environment, context) => {
    if (environment.NODE_ENV === 'production' && !environment.DATABASE_URL) {
      context.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message: 'DATABASE_URL is required in production',
      });
    }
    if (
      environment.NODE_ENV === 'production' &&
      !environment.CORS_ORIGINS.trim()
    ) {
      context.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'CORS_ORIGINS must be configured in production',
      });
    }
    if (
      Boolean(environment.OBSERVE_APP_KEY) !==
      Boolean(environment.OBSERVE_APP_SECRET)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['OBSERVE_APP_KEY'],
        message: 'Observe app key and secret must be configured together',
      });
    }
  });

export type AppEnvironment = z.infer<typeof environmentSchema>;

export function validateEnvironment(
  config: Record<string, unknown>,
): AppEnvironment {
  return environmentSchema.parse(config);
}

export function parseCorsOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function readEnvironment(config: ConfigService): AppEnvironment {
  return environmentSchema.parse({
    NODE_ENV: config.get('NODE_ENV'),
    PORT: config.get('PORT'),
    DATABASE_URL: config.get('DATABASE_URL'),
    DIRECT_URL: config.get('DIRECT_URL'),
    CORS_ORIGINS: config.get('CORS_ORIGINS'),
    OBSERVE_APP_KEY: config.get('OBSERVE_APP_KEY'),
    OBSERVE_APP_SECRET: config.get('OBSERVE_APP_SECRET'),
  });
}
