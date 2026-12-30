import { registerAs } from '@nestjs/config';

export const redisConfig = registerAs('redis', () => ({
  url: process.env.REDIS_URL?.trim() || undefined,
  host: process.env.REDIS_HOST?.trim() || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD?.trim() || undefined,
  db: Number(process.env.REDIS_DB) || 0,
}));
