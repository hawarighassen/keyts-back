import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import type { SignOptions } from 'jsonwebtoken';

function parseExpiresIn(rawValue?: string): SignOptions['expiresIn'] {
  const value = rawValue?.trim();
  if (!value) {
    return '7d';
  }
  if (/^\d+$/.test(value)) {
    return Number(value);
  }
  return value as SignOptions['expiresIn'];
}

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET?.trim();
        if (!secret) {
          throw new Error('Missing required JWT_SECRET environment variable');
        }
        return {
          secret,
          signOptions: { expiresIn: parseExpiresIn(process.env.JWT_EXPIRES_IN) },
        };
      },
    }),
  ],
  exports: [JwtModule],
})
export class JwtConfigModule {}
