import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SecurityService {
  private readonly key: Buffer;

  constructor() {
    const keyHex = process.env.ENCRYPTION_KEY;

    if (!keyHex || !/^[0-9a-fA-F]{64}$/.test(keyHex)) {
      throw new InternalServerErrorException(
        'ENCRYPTION_KEY must be a 32-byte key encoded as 64 hex characters',
      );
    }

    this.key = Buffer.from(keyHex, 'hex');
  }

  encrypt(plainText: string): string {
    const iv = randomBytes(12); // nonce جديد لكل عملية
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);

    const encrypted = Buffer.concat([
      cipher.update(plainText, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return [iv, authTag, encrypted]
      .map((part) => part.toString('hex'))
      .join(':');
  }

  decrypt(cipherText: string): string {
    const parts = cipherText.split(':');
    if (
      parts.length !== 3 ||
      parts.some((part) => !/^(?:[0-9a-fA-F]{2})+$/.test(part))
    ) {
      throw new Error('Invalid encrypted value');
    }

    const [ivHex, tagHex, encryptedHex] = parts as [string, string, string];
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(tagHex, 'hex');

    if (iv.length !== 12 || authTag.length !== 16) {
      throw new Error('Invalid encrypted value');
    }

    const decipher = createDecipheriv('aes-256-gcm', this.key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, 'hex')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  }

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
