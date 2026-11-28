import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { HttpException, HttpStatus, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { LogMailTransport, Mailer, MailTransport } from '@nestjs/mail';
import type { AuthSessionDto, RequestEmailCodeDto, VerifyEmailCodeDto } from '@dari/shared';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { env } from '../../../config/env.js';
import { EmailSignInCodeMail } from '../infrastructure/mail/email-sign-in-code.mail.js';

const expiresIn = 600;
const resendDelay = 60_000;
const maxAttempts = 5;

@Injectable()
export class EmailSignInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
    private readonly transport: MailTransport,
    private readonly tokens: TokenService,
  ) {}

  private digest(id: string, code: string) {
    return createHmac('sha256', env.JWT_SECRET).update(`dari:email-sign-in:${id}:${code}`).digest('hex');
  }

  async requestCode({ email, locale }: RequestEmailCodeDto) {
    // The development log transport must never print authentication codes.
    if (this.transport instanceof LogMailTransport) throw new ServiceUnavailableException('Email sign-in is unavailable');
    const id = randomUUID();
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const now = new Date();
    const expiry = new Date(now.getTime() + expiresIn * 1000);
    const cutoff = new Date(now.getTime() - resendDelay);
    const digest = this.digest(id, code);
    const updated = await this.prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO "EmailSignInChallenge" ("id", "email", "codeDigest", "requestedAt", "expiresAt")
      VALUES (${id}, ${email}, ${digest}, ${now}, ${expiry})
      ON CONFLICT ("email") DO UPDATE SET
        "id" = EXCLUDED."id", "codeDigest" = EXCLUDED."codeDigest", "requestedAt" = EXCLUDED."requestedAt",
        "expiresAt" = EXCLUDED."expiresAt", "attempts" = 0, "consumedAt" = NULL
      WHERE "EmailSignInChallenge"."requestedAt" <= ${cutoff}
      RETURNING "id"
    `;
    if (!updated.length) throw new HttpException('Wait before requesting another code', HttpStatus.TOO_MANY_REQUESTS);

    try {
      const result = await this.mailer.send(EmailSignInCodeMail, { to: email, data: { code, locale } });
      if (!result.accepted?.includes(email)) throw new Error('Mail was not accepted');
    } catch {
      await this.prisma.emailSignInChallenge.deleteMany({ where: { id } });
      throw new ServiceUnavailableException('The code could not be sent');
    }
    return { challengeId: id, expiresIn };
  }

  async verifyCode({ challengeId, code, name }: VerifyEmailCodeDto): Promise<AuthSessionDto> {
    const user = await this.prisma.$transaction(async (tx) => {
      const challenge = await tx.emailSignInChallenge.findUnique({ where: { id: challengeId } });
      if (!challenge) return null;

      const valid = timingSafeEqual(Buffer.from(challenge.codeDigest, 'hex'), Buffer.from(this.digest(challengeId, code), 'hex'));
      const now = new Date();
      const updated = await tx.emailSignInChallenge.updateMany({
        where: { id: challengeId, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: maxAttempts } },
        data: { attempts: { increment: 1 }, ...(valid ? { consumedAt: now } : {}) },
      });
      if (!valid || !updated.count) return null;

      const account = await tx.user.upsert({
        where: { email: challenge.email },
        create: { email: challenge.email, role: 'client', name },
        update: {},
        select: { id: true, role: true },
      });
      return account.role === 'client' ? account : null;
    });
    if (!user) throw new UnauthorizedException('Invalid or expired code');

    const { accessToken, expiresIn: ttl } = await this.tokens.issue(user.id, { method: 'email-otp' });
    return { accessToken, expiresIn: ttl };
  }
}
