import { createClient,type RedisClientType } from "redis";
import { Types } from "mongoose";
import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";

@Injectable()
export class RedisService {

  constructor(@Inject('REDIS_CLIENT') private readonly redis_client: RedisClientType) {}
  handleEvent() {
    this.redis_client.on("error", (error) => {
      console.log("Redis connection failed:🤷‍♂️", error.message);
    });
  }
  async connect() {
    try {
      await this.redis_client.connect();
      console.log("Redis connected successfully❤️");
    } catch (error) {
      console.log("Redis connect() failed:🤷‍♂️", error);
    }
  }

  async max_otp_key(email: string) {
    return `otp::${email}::max`;
  }
  async block_otp_key(email: string) {
    return `block_otp_key:${email}::block`;
  }

  async setValue({
    key,
    value,
    ttl,
  }: {
    key: string;
    value: any;
    ttl?: number | undefined;
  }) {
    try {
      value = typeof value == "string" ? value : JSON.stringify(value);
      return ttl
        ? await this.redis_client.set(key, value, { EX: ttl })
        : await this.redis_client.set(key, value);
    } catch (error) {
      console.log(error, `\nRedis setValue Failed`);
    }
  }

  async updateValue({
    key,
    value,
    ttl,
  }: {
    key: string;
    value: any;
    ttl?: number;
  }) {
    try {
      if (!(await this.redis_client.exists(key))) {
        throw new Error(`Key:${key} not found in Redis`);
      }
      return await this.setValue({ key, value, ttl });
    } catch (error) {
      console.log(error, `\nRedis updateValue Failed`);
    }
  }

  async getValue(key: string) {
    try {
      const raw = await this.redis_client.get(key);
      if (raw === null) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch (error) {
      console.log(error, `\nRedis getValue Failed`);
    }
  }

  async ttl(key: string) {
    try {
      return await this.redis_client.ttl(key);
    } catch (error) {
      console.log(error, `\nRedis ttl Failed`);
    }
  }

  async exists(key: string) {
    try {
      return await this.redis_client.exists(key);
    } catch (error) {
      console.log(error, `\nRedis ttl Failed`);
    }
  }

  async expire({ key, ttl }: { key: string; ttl: number }) {
    try {
      return await this.redis_client.expire(key, ttl);
    } catch (error) {
      console.log(error, `\nRedis expire Failed`);
    }
  }

  async deleteKey(key: string) {
    try {
      if (!key?.length) throw new Error(`Key:${key} not found in Redis`);
      return await this.redis_client.del(key);
    } catch (error) {
      console.log(error, `\nRedis delete Failed`);
    }
  }

  async keys(pattern: string) {
    try {
      return await this.redis_client.keys(`${pattern}*`);
    } catch (error) {
      console.log(error, `\nRedis key Failed`);
    }
  }

  async incr(value: string) {
    try {
      return await this.redis_client.incr(value);
    } catch (error) {
      console.log(error, `\nRedis incr Failed`);
    }
  }

  // Counts a call and throws 429 after `max` calls in `ttl` seconds.
  // It counts before the work starts, so parallel requests can't slip past the limit.
  async limit({
    key,
    max,
    ttl,
    message,
  }: {
    key: string;
    max: number;
    ttl: number;
    message: string;
  }) {
    let count: number;
    try {
      // multi: the key can never exist without an expiry
      const [, result] = await this.redis_client
        .multi()
        .set(key, "0", { EX: ttl, NX: true })
        .incr(key)
        .exec();
      count = Number(result);
    } catch (error) {
      console.log(error, `\nRedis limit Failed`);
      throw new ServiceUnavailableException("Service unavailable, try again later");
    }
    if (count > max) {
      throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  // FCM
  key(userId: Types.ObjectId) {
    return `user:FCM:${userId}`;
  }

  async addFCM({
    userId,
    FCMToken,
  }: {
    userId: Types.ObjectId;
    FCMToken: string;
  }) {
    return await this.redis_client.sAdd(this.key(userId), FCMToken);
  }

  async removeFCM({
    userId,
    FCMToken,
  }: {
    userId: Types.ObjectId;
    FCMToken: string;
  }) {
    return await this.redis_client.sRem(this.key(userId), FCMToken);
  }

  async getFCMs(userId: Types.ObjectId) {
    return await this.redis_client.sMembers(this.key(userId));
  }

  async hasFCMs(userId: Types.ObjectId) {
    return await this.redis_client.sCard(this.key(userId));
  }

  async removeFCMUser(userId: Types.ObjectId) {
    return await this.redis_client.del(this.key(userId));
  }


  socketKey(userId: Types.ObjectId) {
  return `user:Socket:${userId}`;
}

async addSocket({ userId, SocketId }: { userId: Types.ObjectId; SocketId: string }) {
  return await this.redis_client.sAdd(this.socketKey(userId), SocketId);
}

async removeSocket({ userId, SocketId }: { userId: Types.ObjectId; SocketId: string }) {
  return await this.redis_client.sRem(this.socketKey(userId), SocketId);
}

async getSockets(userId: Types.ObjectId) {
  return await this.redis_client.sMembers(this.socketKey(userId));
}

async hasSockets(userId: Types.ObjectId) {
  return await this.redis_client.sCard(this.socketKey(userId));
}

async removeSocketUser(userId: Types.ObjectId) {
  return await this.redis_client.del(this.socketKey(userId));
}
}

