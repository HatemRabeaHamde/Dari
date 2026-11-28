import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';

export const INTERNAL_KEY_HEADER = 'x-dari-internal-key';
export const CLIENT_IP_HEADER = 'x-dari-client-ip';

/**
 * Rate limits per visitor, not per hop.
 *
 * - Browsers reach the API through Caddy: `trust proxy` (see configureApp) makes `req.ip` the visitor's address.
 * - The website's own server (page rendering, server actions) calls the API directly, so every one of those
 *   requests shares the web container's address. It proves itself with INTERNAL_API_KEY:
 *   - with the visitor's address in `x-dari-client-ip` (sign-in, forms), that visitor is limited as usual;
 *   - without it (reading listings to render a page), the request is not limited: pages are cached by Next
 *     and would otherwise use up one shared allowance for the whole site.
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  protected override async shouldSkip(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string | string[] | undefined> }>();
    return isInternal(req.headers) && !header(req.headers, CLIENT_IP_HEADER);
  }

  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const forwarded = isInternal(req.headers) ? header(req.headers, CLIENT_IP_HEADER) : undefined;
    return forwarded ?? req.ip ?? 'unknown';
  }
}

function header(headers: Record<string, string | string[] | undefined>, name: string): string | undefined {
  const value = headers[name];
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

function isInternal(headers: Record<string, string | string[] | undefined>): boolean {
  const given = header(headers, INTERNAL_KEY_HEADER);
  if (!env.INTERNAL_API_KEY || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(env.INTERNAL_API_KEY);
  return a.length === b.length && timingSafeEqual(a, b);
}
