import 'dotenv/config';
import { z } from 'zod';

/** Environment is validated once at startup: a missing variable fails fast instead of at the first request. */
const schema = z
  .object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().url(),
  /** HS256 signing key for staff access tokens. At least 32 bytes: openssl rand -base64 48 */
  JWT_SECRET: z.string().min(32),
  /** Staff access-token lifetime, e.g. 15m, 8h, 1d. There are no refresh tokens: staff sign in again after it. */
  /** Signing secret set on the Cal.com webhook. Unset: the webhook answers 503. */
  CAL_WEBHOOK_SECRET: z.string().min(16).optional(),
  JWT_TTL: z.string().regex(/^\d+(ms|s|m|h|d)$/).default('8h'),
  /**
   * Shared with the website's server so its calls are not rate limited as one visitor (see ClientThrottlerGuard).
   * Required in production: openssl rand -base64 48
   */
  INTERNAL_API_KEY: z.string().min(32).optional(),

  /** Property photos. With the R2_* variables set they go to Cloudflare R2; otherwise to UPLOADS_DIR on disk (development). */
  R2_ACCOUNT_ID: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  /** Absolute base URL photos are served from: the R2 public domain / CDN, or the API itself for the local disk. */
  PHOTOS_PUBLIC_URL: z.url().default('http://localhost:4000/api/files/photos'),
  UPLOADS_DIR: z.string().default('var/uploads'),

  /** Email. Without RESEND_API_KEY mails are written to the log instead of being sent. */
  RESEND_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().min(1).optional(),
  /** 465 = implicit TLS (Hostinger). Development uses Mailpit on 1025 (see docker-compose.dev.yml). */
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.email().optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  MAIL_FROM: z.string().default('Dari <noreply@dari.test>'),
  /** Where "new request" and "new meeting" notifications go. Unset: no team emails. */
  TEAM_EMAIL: z.email().optional(),
})
  .superRefine((e, ctx) => {
    if (e.NODE_ENV === 'production' && !e.INTERNAL_API_KEY) {
      ctx.addIssue({ code: 'custom', message: 'Set INTERNAL_API_KEY: without it every page the website renders counts against one shared rate limit.' });
    }
    const smtp = [e.SMTP_HOST, e.SMTP_USER, e.SMTP_PASSWORD];
    if (smtp.some(Boolean) && !smtp.every(Boolean)) {
      ctx.addIssue({ code: 'custom', message: 'Set SMTP_HOST, SMTP_USER and SMTP_PASSWORD together.' });
    }
    const r2 = [e.R2_ACCOUNT_ID, e.R2_BUCKET, e.R2_ACCESS_KEY_ID, e.R2_SECRET_ACCESS_KEY];
    if (r2.some(Boolean) && !r2.every(Boolean)) {
      ctx.addIssue({ code: 'custom', message: 'Set all of R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY, or none.' });
    }
  });

export const env = schema.parse(process.env);
export type Env = z.infer<typeof schema>;
