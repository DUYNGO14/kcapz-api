import {
  BadRequestException,
  ClassSerializerInterceptor,
  ValidationPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { parseCorsOrigins } from './config/environment.js';
import type { AppEnvironment } from './config/environment.js';
import { ApiExceptionFilter } from './common/filters/api-exception.filter.js';
import { requestIdMiddleware } from './common/middleware/request-id.middleware.js';

export function configureApp(
  app: INestApplication,
  environment: AppEnvironment,
): void {
  app.use(cookieParser());
  app.use(requestIdMiddleware);
  app.setGlobalPrefix('api/v1', {
    exclude: ['health', 'health/ready'],
  });
  app.enableCors({
    origin: parseCorsOrigins(environment.CORS_ORIGINS),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) =>
        new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: errors.flatMap((error) =>
            Object.keys(error.constraints ?? {}).map((constraint) => ({
              field: error.property,
              reason: constraint,
            })),
          ),
        }),
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.enableShutdownHooks();
}
