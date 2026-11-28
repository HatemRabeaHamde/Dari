import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/shared/presentation/client-throttler.guard.js';

// POST /api/leads allows 5 requests a minute per visitor. An empty body is a 400, so nothing is stored;
// the rate limit runs before validation, so the 6th request from one visitor is a 429.
describe('Rate limits per visitor (e2e)', () => {
  let app: NestExpressApplication;
  const key = process.env.INTERNAL_API_KEY!;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication<NestExpressApplication>());
    await app.init();
  });

  afterAll(() => app.close());

  const postLead = (headers: Record<string, string>) => {
    const req = request(app.getHttpServer()).post('/api/leads');
    for (const [k, v] of Object.entries(headers)) req.set(k, v);
    return req.send({});
  };
  const statuses = async (n: number, headers: () => Record<string, string>) => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) out.push((await postLead(headers())).status);
    return out;
  };

  it('limits one visitor behind the proxy', async () => {
    const codes = await statuses(6, () => ({ 'x-forwarded-for': '203.0.113.10' }));
    expect(codes.slice(0, 5).every((c) => c === 400)).toBe(true);
    expect(codes[5]).toBe(429);
  });

  it('does not let one busy visitor block everyone else behind the same proxy', async () => {
    await statuses(6, () => ({ 'x-forwarded-for': '203.0.113.20' }));
    let n = 0;
    const others = await statuses(6, () => ({ 'x-forwarded-for': `198.51.100.${++n}` }));
    expect(others.every((c) => c === 400)).toBe(true);
  });

  it('cannot be dodged by sending a fake X-Forwarded-For: the address the proxy adds last wins', async () => {
    let n = 0;
    const codes = await statuses(6, () => ({ 'x-forwarded-for': `10.0.0.${++n}, 203.0.113.30` }));
    expect(codes[5]).toBe(429);
  });

  it('never limits the website server rendering pages (internal key, no visitor)', async () => {
    const codes = await statuses(8, () => ({ [INTERNAL_KEY_HEADER]: key }));
    expect(codes.every((c) => c === 400)).toBe(true);
  });

  it('limits the visitor the website server acts for (sign-in, forms)', async () => {
    const codes = await statuses(6, () => ({ [INTERNAL_KEY_HEADER]: key, [CLIENT_IP_HEADER]: '203.0.113.40' }));
    expect(codes[5]).toBe(429);
  });

  it('ignores the visitor header without the right key', async () => {
    let n = 0;
    const codes = await statuses(6, () => ({ [INTERNAL_KEY_HEADER]: 'wrong-key', [CLIENT_IP_HEADER]: `192.0.2.${++n}`, 'x-forwarded-for': '203.0.113.50' }));
    expect(codes[5]).toBe(429);
  });
});
