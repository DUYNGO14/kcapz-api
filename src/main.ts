import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';
import { readEnvironment } from './config/environment.js';
import { configureApp } from './configure-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  const environment = readEnvironment(app.get(ConfigService));
  configureApp(app, environment);
  const config = new DocumentBuilder()
    .setTitle('KCAPS API')
    .setDescription('REST API for the KCAPS commerce platform.')
    .setVersion('1.0.0')
    .setContact('KCAPS API team', '', '')
    .addBearerAuth()
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  if (environment.NODE_ENV !== 'production') {
    SwaggerModule.setup('docs', app, documentFactory, {
      jsonDocumentUrl: 'docs-json',
      yamlDocumentUrl: 'docs-yaml',
      useGlobalPrefix: true,
    });
  }
  await app.listen(environment.PORT);
}
await bootstrap();
