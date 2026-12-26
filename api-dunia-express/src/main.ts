import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { join } from 'node:path';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { CentralizedExceptionFilter } from './common/filters/http-exception.filter.js';
import { AppModule } from './app.module.js';
import {
  DEV_DEFAULT_ORIGINS,
  parseAllowedOrigins,
} from './auth/auth-cookie.util.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService);

  // Enable cookie parsing
  app.use(cookieParser());

  // Centralized Exception Filter
  app.useGlobalFilters(new CentralizedExceptionFilter());

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // CORS configuration: explicit origin allowlist with credentials
  const isProduction =
    configService.get<string>('NODE_ENV') === 'production';
  const configuredOrigins = parseAllowedOrigins(
    configService.get<string>('FRONTEND_ORIGIN'),
  );
  if (isProduction && configuredOrigins.length === 0) {
    throw new Error(
      'FRONTEND_ORIGIN must be configured in production for credentialed CORS.',
    );
  }
  const allowedOrigins =
    configuredOrigins.length > 0 ? configuredOrigins : DEV_DEFAULT_ORIGINS;

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'), false);
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    exposedHeaders: ['X-CSRF-Token'],
  });

  // Swagger Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Dunia Express API')
    .setDescription('Authentication and Core Services API Documentation')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT access token',
      },
      'access-token',
    )
    .addCookieAuth('refreshToken')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
    dotfiles: 'deny',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; sandbox",
      );
    },
  });

  app.setGlobalPrefix('api');

  const port = configService.get<number>('PORT') ?? 3000;
  
  await app.listen(port, '0.0.0.0');
}

await bootstrap();
