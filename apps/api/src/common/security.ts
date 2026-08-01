import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

export function configureApiSecurity(app: INestApplication): void {
  const expressApp = app.getHttpAdapter().getInstance();
  if (process.env.TRUST_PROXY === 'true') expressApp.set('trust proxy', true);
  if (process.env.TRUST_PROXY === 'false') expressApp.set('trust proxy', false);
  if (process.env.TRUST_PROXY && !['true', 'false'].includes(process.env.TRUST_PROXY)) {
    expressApp.set('trust proxy', Number(process.env.TRUST_PROXY));
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
        },
      },
    }),
  );
}
