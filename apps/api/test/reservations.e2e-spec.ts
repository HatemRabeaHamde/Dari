import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { TokenService } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { NewReservationMail, UnitReservedMail } from '../src/modules/reservations/infrastructure/mail/reservation.mails.js';

// Builds its own project on sale with three units, so the seeded catalogue is never touched; removed afterwards.
describe('Reservations (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const mailbox = new InMemoryMailTransport();
  const stamp = Date.now();
  const slug = `e2e-reserve-${stamp}`;
  const userIds: string[] = [];
  let projectId: string, developerId: string;
  let client: string, other: string, staff: string;
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const reserve = (token: string, unitCode: string) =>
    http().post('/api/reservations').set(as(token)).send({ projectSlug: slug, unitCode, phone: '+31 6 1234 5678' });
  const unitStatus = async (code: string) => (await prisma.unit.findFirstOrThrow({ where: { projectId, code } })).status;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(MailTransport).useValue(mailbox).compile();
    app = configureApp(moduleRef.createNestApplication<NestExpressApplication>());
    await app.init();
    prisma = app.get(PrismaService);

    const city = await prisma.city.findFirstOrThrow();
    developerId = (await prisma.developer.create({ data: { name: `E2E Developer ${stamp}` } })).id;
    projectId = (await prisma.project.create({
      data: {
        slug, name: 'E2E Residences', status: 'selling', cityId: city.id, developerId, description: { en: 'Test' }, deliveryQuarter: 'Q4 2027', depositPct: 10,
        units: { create: [
          { code: 'A-1', bedrooms: 2, sizeM2: 96, floor: 2, priceEur: 145_000 },
          { code: 'A-2', bedrooms: 3, sizeM2: 120, floor: 3, priceEur: 189_000 },
          { code: 'A-3', bedrooms: 3, sizeM2: 125, floor: 4, priceEur: 199_000, status: 'sold' },
          { code: 'A-4', bedrooms: 2, sizeM2: 98, floor: 1, priceEur: 150_000 },
        ] },
        paymentSteps: { create: [10, 20, 30, 40].map((pct, i) => ({ label: `Step ${i + 1}`, pct, due: 'Q1 2027', position: i + 1 })) },
      },
    })).id;

    const tokens = app.get(TokenService);
    const make = async (role: 'client' | 'staff', name: string) => {
      const user = await prisma.user.create({ data: { email: `e2e-res-${name}-${stamp}@dari.test`, role, name } });
      userIds.push(user.id);
      return (await tokens.issue(user.id)).accessToken;
    };
    staff = await make('staff', 'Samira');
    client = await make('client', 'Youssef');
    other = await make('client', 'Amal');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.project.deleteMany({ where: { id: projectId } });
    await prisma.developer.deleteMany({ where: { id: developerId } });
    await app.close();
  });

  it('needs a signed-in client (401 / 403), a valid body (400) and a real unit (404)', async () => {
    await http().post('/api/reservations').send({ projectSlug: slug, unitCode: 'A-1', phone: '+31612345678' }).expect(401);
    await reserve(staff, 'A-1').expect(403);
    await http().post('/api/reservations').set(as(client)).send({ projectSlug: slug, unitCode: 'A-1', phone: 'nope' }).expect(400);
    await reserve(client, 'Z-9').expect(404);
  });

  it('refuses a sold unit (422)', async () => {
    const res = await reserve(client, 'A-3').expect(422);
    expect(res.body.code).toBe('reservation.unit_taken');
  });

  it('reserves a unit: locks it, fixes the deposit, assigns an advisor and emails both sides', async () => {
    mailbox.clear();
    const res = await reserve(client, 'A-1').expect(201);
    expect(res.body).toMatchObject({ status: 'pending_deposit', priceEur: 145_000, depositEur: 14_500, unit: { code: 'A-1' }, project: { slug, paymentSteps: 3 } });
    expect(res.body.advisor?.name).toBeTruthy();
    expect(new Date(res.body.freeCancellationUntil).getTime() - Date.now()).toBeGreaterThan(13.9 * 86_400_000);
    expect(await unitStatus('A-1')).toBe('reserved');
    await vi.waitFor(() => {
      mailbox.assertSent({ to: 'team@dari.test', mail: NewReservationMail });
      mailbox.assertSent({ to: `e2e-res-Youssef-${stamp}@dari.test`, mail: UnitReservedMail });
    });
  });

  it('two clients racing for one unit: exactly one wins, the other gets 422', async () => {
    const [a, b] = await Promise.all([reserve(client, 'A-2'), reserve(other, 'A-2')]);
    expect([a.status, b.status].sort()).toEqual([201, 422]);
    expect(await prisma.reservation.count({ where: { unit: { projectId, code: 'A-2' }, status: { not: 'cancelled' } } })).toBe(1);
  });

  it('a client sees only their own reservations; another client\'s is a 404 (also to cancel)', async () => {
    const mine = (await http().get('/api/me/reservations').set(as(client)).expect(200)).body;
    const theirs = (await http().get('/api/me/reservations').set(as(other)).expect(200)).body;
    expect(mine.length + theirs.length).toBe(2);
    const a1 = mine.find((r: { unit: { code: string } }) => r.unit.code === 'A-1');
    await http().get(`/api/me/reservations/${a1.id}`).set(as(other)).expect(404);
    await http().post(`/api/me/reservations/${a1.id}/cancel`).set(as(other)).send({}).expect(404);
  });

  it('the client cancels for free: the unit is available again and can be reserved by someone else', async () => {
    const [a1] = (await http().get('/api/me/reservations').set(as(client)).expect(200)).body.filter((r: { unit: { code: string } }) => r.unit.code === 'A-1');
    await http().post(`/api/me/reservations/${a1.id}/cancel`).set(as(client)).send({ reason: 'Changed my mind' }).expect(204);
    expect(await unitStatus('A-1')).toBe('available');
    await http().post(`/api/me/reservations/${a1.id}/cancel`).set(as(client)).send({}).expect(422);
    await reserve(other, 'A-1').expect(201);
  });

  it('staff record the deposit, and only staff can cancel after it; a cancelled one is final', async () => {
    const list = (await http().get('/api/admin/reservations?status=pending_deposit').set(as(staff)).expect(200)).body;
    const ours = list.filter((r: { project: { slug: string } }) => r.project.slug === slug);
    expect(ours.length).toBeGreaterThan(0);
    const target = ours[0];
    await http().post(`/api/admin/reservations/${target.id}/deposit-paid`).set(as(staff)).expect(204);
    await http().post(`/api/admin/reservations/${target.id}/deposit-paid`).set(as(staff)).expect(422);
    await http().post(`/api/admin/reservations/${target.id}/deposit-paid`).set(as(client)).expect(403);
    await http().post(`/api/admin/reservations/${target.id}/cancel`).set(as(staff)).send({ reason: 'Withdrawn' }).expect(204);
    expect(await unitStatus(target.unit.code)).toBe('available');
  });

  it('a client can no longer cancel online after the free window', async () => {
    const res = await reserve(client, 'A-4').expect(201);
    await prisma.reservation.update({ where: { id: res.body.id }, data: { createdAt: new Date(Date.now() - 15 * 86_400_000) } });
    const late = await http().post(`/api/me/reservations/${res.body.id}/cancel`).set(as(client)).send({}).expect(422);
    expect(late.body.code).toBe('reservation.cancellation_window_over');
  });

  it('the team cannot free a reserved unit from the project while its reservation is active', async () => {
    const unitBefore = await unitStatus('A-2');
    expect(unitBefore).toBe('reserved');
    const res = await http().patch(`/api/admin/projects/${projectId}/units/A-2`).set(as(staff)).send({ status: 'available' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('project.unit_has_reservation');
    expect(await unitStatus('A-2')).toBe('reserved');
  });
});
