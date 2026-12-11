import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { PrismaService } from './infrastructure/database/prisma.service.js';

const logger = new Logger('DatabaseCheck');
const prisma = new PrismaService(
  new ConfigService({ DATABASE_URL: process.env.DATABASE_URL }),
);

try {
  await prisma.checkConnectivity();
  logger.log('PostgreSQL connectivity check passed');
} catch {
  logger.error('PostgreSQL connectivity check failed');
  process.exitCode = 1;
} finally {
  await prisma.onModuleDestroy();
}
