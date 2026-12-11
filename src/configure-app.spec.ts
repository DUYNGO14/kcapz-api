import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsEmail, IsString, MinLength } from 'class-validator';
import request from 'supertest';
import type { Request } from 'express';
import type { AppEnvironment } from './config/environment.js';
import { configureApp } from './configure-app.js';

class ProbeDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(3)
  name: string;
}

@Controller('probe')
class ProbeController {
  @Post()
  validateInput(@Body() input: ProbeDto): ProbeDto {
    return input;
  }

  @Get('failure')
  fail(): never {
    throw new Error('private failure detail');
  }

  @Get('cookie')
  getCookie(@Req() request: Request): { theme: string | undefined } {
    return { theme: request.cookies?.theme };
  }
}

describe('application configuration', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProbeController],
    }).compile();
    app = module.createNestApplication();
    const environment: AppEnvironment = {
      NODE_ENV: 'test',
      PORT: 3000,
      CORS_ORIGINS: 'https://store.example',
      OBSERVE_APP_KEY: undefined,
      OBSERVE_APP_SECRET: undefined,
      DATABASE_URL: undefined,
      DIRECT_URL: undefined,
    };
    configureApp(app, environment);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('applies the versioned API prefix and rejects invalid or unknown DTO fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/probe')
      .send({ email: 'invalid', name: 'ok', extra: 'rejected' })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        { field: 'email', reason: 'isEmail' },
        { field: 'extra', reason: 'whitelistValidation' },
      ]),
    );
    expect(response.body.requestId).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it('returns a safe generic response and correlation id for unexpected errors', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/probe/failure')
      .expect(500);

    expect(response.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
    expect(response.body).not.toContain('private failure detail');
    expect(response.headers['x-request-id']).toBe(response.body.requestId);
  });

  it('parses cookies and applies the configured CORS allowlist', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/probe/cookie')
      .set('Cookie', 'theme=dark')
      .expect(200)
      .expect({ theme: 'dark' });

    const preflight = await request(app.getHttpServer())
      .options('/api/v1/probe')
      .set('Origin', 'https://store.example')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(preflight.headers['access-control-allow-origin']).toBe(
      'https://store.example',
    );
  });
});
