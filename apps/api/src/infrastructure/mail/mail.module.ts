import { Module } from '@nestjs/common';
import { LogMailTransport, MailModule, ResendTransport, SmtpTransport } from '@nestjs/mail';
import { env } from '../../config/env.js';

function mailTransport() {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
    return new SmtpTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
      timeouts: { connect: '10s', greeting: '10s', command: '20s', data: '30s' },
    });
  }
  if (env.RESEND_API_KEY) return new ResendTransport({ apiKey: env.RESEND_API_KEY });
  return new LogMailTransport();
}
@Module({
  imports: [
    MailModule.forRoot({
      transport: mailTransport(),
      from: env.MAIL_FROM,
    }),
  ],
})
export class AppMailModule {}
