import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Redis, type RedisOptions } from 'ioredis';
import { redisConfig } from './redis.config.js';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;

  constructor(
    @Inject(redisConfig.KEY)
    private readonly config: ConfigType<typeof redisConfig>,
  ) {}

  onModuleInit(): void {
    const redisUrl = this.config.url;
    const commonOptions: RedisOptions = {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 3000,
      commandTimeout: 2000,
      retryStrategy: (times: number) => {
        if (times > 5) {
          this.logger.warn(
            'Redis reconnect attempts exceeded limit; continuing without cache.',
          );
          return null;
        }
        return Math.min(times * 500, 3000);
      },
    };

    try {
      this.client = redisUrl
        ? new Redis(redisUrl, commonOptions)
        : new Redis({
            host: this.config.host,
            port: this.config.port,
            password: this.config.password,
            db: this.config.db,
            ...commonOptions,
          });

      this.client.on('connect', () => {
        this.logger.log('Redis connection established.');
      });

      this.client.on('ready', () => {
        this.logger.log('Redis client ready.');
      });

      this.client.on('error', (error: Error) => {
        this.logger.error(`Redis error: ${error.message}`);
      });

      this.client.connect().catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Initial Redis connection failed (${message}); continuing with database fallback.`,
        );
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to initialize Redis client (${message}); continuing without cache.`,
      );
      this.client = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.client) return;

    try {
      await this.client.quit();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Error closing Redis connection cleanly: ${message}`);
      this.client.disconnect();
    } finally {
      this.client = null;
    }
  }

  getClient(): Redis | null {
    return this.client;
  }

  private getReadyClient(): Redis | null {
    if (!this.client || this.client.status !== 'ready') {
      return null;
    }
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    const client = this.getReadyClient();
    if (!client) return null;

    try {
      return await client.get(key);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Redis GET failed for key "${key}": ${message}`);
      return null;
    }
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    const client = this.getReadyClient();
    if (!client) return false;

    try {
      const result = await client.set(key, value, 'EX', ttlSeconds);
      return result === 'OK';
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Redis SET failed for key "${key}": ${message}`);
      return false;
    }
  }

  async del(...keys: string[]): Promise<number> {
    const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
    if (uniqueKeys.length === 0) return 0;

    const client = this.getReadyClient();
    if (!client) return 0;

    try {
      return await client.del(...uniqueKeys);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Redis DEL failed for keys "${uniqueKeys.join(', ')}": ${message}`,
      );
      return 0;
    }
  }

  async delByPattern(pattern: string): Promise<number> {
    if (!pattern) return 0;

    const client = this.getReadyClient();
    if (!client) return 0;

    let cursor = '0';
    let deletedCount = 0;

    try {
      do {
        const [nextCursor, keys] = await client.scan(
          cursor,
          'MATCH',
          pattern,
          'COUNT',
          100,
        );
        cursor = nextCursor;

        if (keys.length > 0) {
          deletedCount += await client.del(...keys);
        }
      } while (cursor !== '0');

      return deletedCount;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Redis pattern DEL failed for pattern "${pattern}": ${message}`,
      );
      return deletedCount;
    }
  }

  async ttl(key: string): Promise<number | null> {
    const client = this.getReadyClient();
    if (!client) return null;

    try {
      return await client.ttl(key);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Redis TTL failed for key "${key}": ${message}`);
      return null;
    }
  }
}
