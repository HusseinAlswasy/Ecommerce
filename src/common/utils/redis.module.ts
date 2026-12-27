import { Global, Module } from '@nestjs/common';
import { createClient } from 'redis';
import { RedisService } from '../services/redis.service.js';

@Global()
@Module({
  imports: [],
  controllers: [],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: async () => {
        const url = process.env.REDIS_URL;
        if (!url) {
          throw new Error('REDIS_URL is not configured');
        }

        const redis = createClient({
          url,
          // Fail at once while Redis is down, instead of leaving requests waiting
          disableOfflineQueue: true,
        });

        // Register the listener before connect; node-redis emits errors while
        // resolving the host, and an unhandled error event can terminate Node.
        redis.on('error', (err) => {
          console.error('Redis connection error:', err.message);
        });

        try {
          await redis.connect();
        } catch (error) {
          // Keep the app bootable if Redis is temporarily unavailable. The
          // client reconnects automatically using node-redis's retry policy.
          const message = error instanceof Error ? error.message : String(error);
          console.error('Initial Redis connection failed; retrying:', message);
        }

        return redis;
      },
    },
    RedisService,
  ],
  exports: ['REDIS_CLIENT', RedisService],
})
export class redisModule {}
