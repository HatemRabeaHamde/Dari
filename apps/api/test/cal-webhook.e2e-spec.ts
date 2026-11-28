import { createHmac } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';

// Needs CAL_WEBHOOK_SECRET in apps/api/.env. Meetings it creates are removed afterwards.
describe('Cal.com webhook (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now();
  const uid = `e2e-${run}-a`;
  const newUid = `e2e-${run}-b`;

  const post = (body: object, sign = true) => {
    const raw = JSON.stringify(body);
    const req = request(app.getHttpServer()).post('/api/webhooks/cal').set('Content-Type', 'application/json');
    if (sign) req.set('X-Cal-Signature-256', createHmac('sha256', env.CAL_WEBHOOK_SECRET!).update(raw).digest('hex'));
    return req.send(raw);
  };
  const booking = (over: object = {}) => ({
    uid,
    title: 'Video call with Dari',
    startTime: '2026-12-01T17:00:00Z',
    endTime: '2026-12-01T17:20:00Z',
    attendees: [{ name: 'E2E Booker', email: 'e2e@dari.test', timeZone: 'Europe/Amsterdam' }],
    responses: { attendeePhoneNumber: { value: '+31 6 0000 0098' } },
    metadata: { ref: 'DR-2041' },
    ...over,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.meeting.deleteMany({ where: { calUid: { startsWith: `e2e-${run}` } } });
    await app.close();
  });

  it('rejects an unsigned or wrongly signed call', async () => {
    await post({ triggerEvent: 'PING' }, false).expect(401);
    await request(app.getHttpServer()).post('/api/webhooks/cal').set('X-Cal-Signature-256', 'ab'.repeat(32)).send({ triggerEvent: 'PING' }).expect(401);
  });

  it('acknowledges a PING', () => post({ triggerEvent: 'PING' }).expect(200, { outcome: 'ignored' }));

  it('stores a booking once, even when delivered twice', async () => {
    await post({ triggerEvent: 'BOOKING_CREATED', payload: booking() }).expect(200, { outcome: 'scheduled' });
    await post({ triggerEvent: 'BOOKING_CREATED', payload: booking() }).expect(200, { outcome: 'ignored' });
    const row = await prisma.meeting.findUnique({ where: { calUid: uid } });
    expect(row).toMatchObject({ attendeeName: 'E2E Booker', attendeePhone: '+31 6 0000 0098', propertyRef: 'DR-2041', status: 'scheduled' });
  });

  it('follows a reschedule to the new uid, then a cancellation', async () => {
    await post({
      triggerEvent: 'BOOKING_RESCHEDULED',
      payload: booking({ uid: newUid, rescheduleUid: uid, startTime: '2026-12-02T09:00:00Z', endTime: '2026-12-02T09:20:00Z' }),
    }).expect(200, { outcome: 'rescheduled' });
    expect(await prisma.meeting.count({ where: { calUid: { startsWith: `e2e-${run}` } } })).toBe(1);

    await post({ triggerEvent: 'BOOKING_CANCELLED', payload: booking({ uid: newUid, cancellationReason: 'Plans changed' }) }).expect(200, { outcome: 'cancelled' });
    const row = await prisma.meeting.findUnique({ where: { calUid: newUid } });
    expect(row).toMatchObject({ status: 'cancelled', cancelReason: 'Plans changed' });
    expect(row?.startsAt.toISOString()).toBe('2026-12-02T09:00:00.000Z');
  });
});
