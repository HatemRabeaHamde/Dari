import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

/** HTTP setup shared by main.ts and the e2e tests, so tests run the same stack as production. */
export function configureApp(app: NestExpressApplication) {
  // One proxy (Caddy) sits in front of the API: take the visitor's address from the X-Forwarded-For entry it adds.
  // The API port is not published, so nobody can reach it without going through Caddy (or being the web container).
  app.set('trust proxy', 1);
  app.use(helmet());
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  return app;
}
