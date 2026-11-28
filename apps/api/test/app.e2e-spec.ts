import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';

// Runs against the database in DATABASE_URL (the local dev database). Rows it creates are removed afterwards.
describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const created: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.lead.deleteMany({ where: { id: { in: created } } });
    await app.close();
  });

  it('GET /api/health', () => request(app.getHttpServer()).get('/api/health').expect(200));

  it('GET /api/properties returns a page', async () => {
    const res = await request(app.getHttpServer()).get('/api/properties?pageSize=2').expect(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 2 });
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  it('public catalogue reads may be cached briefly by browsers and CDNs', async () => {
    const res = await request(app.getHttpServer()).get('/api/properties?pageSize=1').expect(200);
    expect(res.headers['cache-control']).toBe('public, max-age=30, stale-while-revalidate=60');
  });

  it('GET /api/properties rejects an unknown type with 400 (not 500)', () =>
    request(app.getHttpServer()).get('/api/properties?type=castle').expect(400));

  it('GET /api/properties?bbox= keeps only homes inside the map area', async () => {
    const res = await request(app.getHttpServer()).get('/api/properties?pageSize=50&bbox=31.60,-8.00,31.64,-7.97').expect(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const p of res.body.items) {
      expect(p.lat).toBeGreaterThanOrEqual(31.6);
      expect(p.lat).toBeLessThanOrEqual(31.64);
      expect(p.lng).toBeGreaterThanOrEqual(-8);
      expect(p.lng).toBeLessThanOrEqual(-7.97);
    }
    await request(app.getHttpServer()).get('/api/properties?bbox=not-a-box').expect(400);
  });

  it('never gives the public more than an approximate location (3 decimals)', async () => {
    const res = await request(app.getHttpServer()).get('/api/properties?pageSize=50').expect(200);
    const located = res.body.items.filter((p: { lat: number | null }) => p.lat !== null);
    expect(located.length).toBeGreaterThan(0);
    for (const p of located) {
      expect(Math.round(p.lat * 1000) / 1000).toBe(p.lat);
      expect(Math.round(p.lng * 1000) / 1000).toBe(p.lng);
    }
  });

  it('GET /api/properties/:ref/similar returns real matches first, then other homes up to the limit', async () => {
    const { body: page } = await request(app.getHttpServer()).get('/api/properties?pageSize=1').expect(200);
    const ref: string = page.items[0].ref;
    const res = await request(app.getHttpServer()).get(`/api/properties/${ref}/similar?limit=4`).expect(200);
    const all = [...res.body.similar, ...res.body.others];
    expect(all.length).toBeLessThanOrEqual(4);
    expect(all.map((p: { ref: string }) => p.ref)).not.toContain(ref);
    expect(new Set(all.map((p: { ref: string }) => p.ref)).size).toBe(all.length);
    for (const p of all) expect(p.lat === null || Math.round(p.lat * 1000) / 1000 === p.lat).toBe(true);
  });

  it('GET /api/properties/:ref/similar: 404 for an unknown ref, 400 for a bad limit', async () => {
    await request(app.getHttpServer()).get('/api/properties/NOPE/similar').expect(404);
    await request(app.getHttpServer()).get('/api/properties/NOPE/similar?limit=99').expect(400);
  });

  it('GET /api/properties/:ref returns 404 for an unknown ref', () =>
    request(app.getHttpServer()).get('/api/properties/NOPE').expect(404));

  it('POST /api/leads stores a lead', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/leads')
      .send({ kind: 'contact', name: 'E2E test', phone: '+31 6 0000 0000', message: 'test' })
      .expect(201);
    created.push(res.body.id);
    expect(await prisma.lead.findUnique({ where: { id: res.body.id } })).not.toBeNull();
  });

  it('POST /api/leads without phone or email is a 422 business error', async () => {
    const res = await request(app.getHttpServer()).post('/api/leads').send({ kind: 'contact', name: 'No contact' }).expect(422);
    expect(res.body.code).toBe('lead.no_contact');
  });

  it('POST /api/leads with a bad body is a 400 validation error', () =>
    request(app.getHttpServer()).post('/api/leads').send({ kind: 'spam', email: 'not-an-email' }).expect(400));
});
