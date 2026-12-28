import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { html, Mailer } from '@nestjs/mail';
import { randomInt } from 'node:crypto';
import { SecurityService } from '../../security/security.services.js';
import { OtpEnum } from '../enum/user.enum.js';
import { RedisService } from './redis.service.js';

const OTP_TTL = 10 * 60; // the code works for 10 minutes
const RESEND_AFTER = 60; // one email per minute
const MAX_EMAILS_PER_HOUR = 5;
const MAX_TRIES = 5; // wrong guesses allowed per code

const SUBJECTS = {
  [OtpEnum.CONFIRM_EMAIL]: 'Confirm your email',
  [OtpEnum.RESET_PASSWORD]: 'Reset your password',
};

@Injectable()
export class OtpService {
  constructor(
    private readonly redisService: RedisService,
    private readonly securityService: SecurityService,
    private readonly mailer: Mailer,
  ) {}

  private key(type: OtpEnum, email: string) {
    return `otp::${type}::${email}`;
  }

  // Call before send(), so nobody can flood an inbox
  async checkSendLimit(type: OtpEnum, email: string) {
    const key = this.key(type, email);
    await this.redisService.limit({
      key: `${key}::cooldown`,
      max: 1,
      ttl: RESEND_AFTER,
      message: 'Please wait a minute before asking for another code',
    });
    await this.redisService.limit({
      key: `${key}::sent`,
      max: MAX_EMAILS_PER_HOUR,
      ttl: 60 * 60,
      message: 'Too many codes requested, try again later',
    });
  }

  async send(type: OtpEnum, email: string) {
    const key = this.key(type, email);
    const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');

    // Only the hash is stored, like a password
    const saved = await this.redisService.setValue({
      key,
      value: await this.securityService.hashPassword(otp),
      ttl: OTP_TTL,
    });
    if (!saved) throw new ServiceUnavailableException('Try again later');
    await this.redisService.deleteKey(`${key}::tries`);

    await this.mailer.send({
      to: email,
      subject: SUBJECTS[type],
      html: html`<p>Your code is:</p>
        <h2>${otp}</h2>
        <p>It expires in ${OTP_TTL / 60} minutes. If you didn't ask for it, ignore this email.</p>`,
    });
  }

  // Throws if the code is wrong. A correct code works only once.
  async verify(type: OtpEnum, email: string, otp: string) {
    const key = this.key(type, email);
    await this.redisService.limit({
      key: `${key}::tries`,
      max: MAX_TRIES,
      ttl: OTP_TTL,
      message: 'Too many wrong codes, ask for a new one',
    });

    const hash = await this.redisService.getValue(key);
    const valid =
      hash && (await this.securityService.comparePassword(otp, hash));
    // deleteKey returns 1 for one request only, even if two arrive together
    if (!valid || (await this.redisService.deleteKey(key)) !== 1) {
      throw new BadRequestException('Invalid or expired code');
    }
    await this.redisService.deleteKey(`${key}::tries`);
  }
}
