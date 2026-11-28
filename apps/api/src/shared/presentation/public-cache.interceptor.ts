import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { tap } from 'rxjs';

/**
 * Public catalogue reads can be cached for a short time by browsers and any CDN in front of Caddy.
 * Staff changes show up within a minute at worst; the website's own Next cache is cleared at once by updateTag().
 */
@Injectable()
export class PublicCacheInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const res = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      tap(() => {
        if (context.switchToHttp().getRequest<{ method: string }>().method === 'GET') {
          res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
        }
      }),
    );
  }
}
