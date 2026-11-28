import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { TokenService } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { NewViewingMail, ViewingRequestedMail } from '../src/modules/viewings/infrastructure/mail/viewing.mails.js';

// Runs against DATABASE_URL with the seeded catalogue (DR-2041, DR-2042 online). Users it creates are removed afterwards,
// and their viewings with them (ON DELETE CASCADE).
describe('Viewings (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const mailbox = new InMemoryMailTransport();
  const userIds: string[] = [];
  const stamp = Date.now();
  let client: string, other: string, staff: string;
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const book = (token: string, body: object) => http().post('/api/viewings').set(as(token)).send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(MailTransport).useValue(mailbox).compile();
    app = configureApp(moduleRef.createNestApplication<NestExpressApplication>());
    await app.init();
    prisma = app.get(PrismaService);
    const tokens = app.get(TokenService);
    const make = async (role: 'client' | 'staff', name: string) => {
      const user = await prisma.user.create({ data: { email: `e2e-viewings-${role}-${name}-${stamp}@dari.test`, role, name } });
      userIds.push(user.id);
      return (await tokens.issue(user.id)).accessToken;
    };
    staff = await make('staff', 'Samira');
    client = await make('client', 'Youssef');
    other = await make('client', 'Amal');
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('needs a signed-in client: anonymous is 401, staff is 403', async () => {
    await http().post('/api/viewings').send({ propertyRef: 'DR-2041', phone: '+31612345678' }).expect(401);
    await book(staff, { propertyRef: 'DR-2041', phone: '+31612345678' }).expect(403);
  });

  it('rejects a bad body (400) and an unknown home (404)', async () => {
    await book(client, { propertyRef: 'DR-2041', phone: 'call me' }).expect(400);
    await book(client, { propertyRef: 'DR-2041', phone: '+31612345678', role: 'staff' }).expect(400);
    await book(client, { propertyRef: 'DR-99999', phone: '+31612345678' }).expect(404);
  });

  it('books a viewing, assigns an advisor and emails the team and the client', async () => {
    mailbox.clear();
    const res = await book(client, { propertyRef: 'DR-2041', phone: '+31 6 1234 5678', note: 'Evenings' }).expect(201);
    expect(res.body.alreadyRequested).toBe(false);
    expect(res.body.viewing).toMatchObject({ status: 'requested', scheduledAt: null, property: { ref: 'DR-2041' } });
    expect(res.body.viewing.advisor?.name).toBeTruthy();
    const row = await prisma.viewing.findUniqueOrThrow({ where: { id: res.body.viewing.id } });
    expect(row.contactPhone).toBe('+31612345678');
    await vi.waitFor(() => {
      mailbox.assertSent({ to: 'team@dari.test', mail: NewViewingMail });
      mailbox.assertSent({ to: `e2e-viewings-client-Youssef-${stamp}@dari.test`, mail: ViewingRequestedMail });
    });
  });

  it('booking the same home again returns the open request, even when two arrive at once', async () => {
    const first = await book(client, { propertyRef: 'DR-2041', phone: '+31612345678' }).expect(201);
    expect(first.body.alreadyRequested).toBe(true);
    const [a, b] = await Promise.all([
      book(other, { propertyRef: 'DR-2042', phone: '+212600000000' }),
      book(other, { propertyRef: 'DR-2042', phone: '+212600000000' }),
    ]);
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(a.body.viewing.id).toBe(b.body.viewing.id);
    expect(await prisma.viewing.count({ where: { property: { ref: 'DR-2042' }, client: { name: 'Amal', email: { contains: String(stamp) } } } })).toBe(1);
  });

  it('lists only the client\'s own viewings; another client\'s id is a 404', async () => {
    const mine = await http().get('/api/me/viewings').set(as(client)).expect(200);
    expect(mine.body).toHaveLength(1);
    await http().get(`/api/me/viewings/${mine.body[0].id}`).set(as(client)).expect(200);
    await http().get(`/api/me/viewings/${mine.body[0].id}`).set(as(other)).expect(404);
  });

  it('staff confirm a future time, then mark it done; a finished viewing never changes (422)', async () => {
    const [viewing] = (await http().get('/api/me/viewings').set(as(client)).expect(200)).body;
    const patch = (body: object) => http().patch(`/api/admin/viewings/${viewing.id}`).set(as(staff)).send(body);
    await patch({ status: 'confirmed', scheduledAt: '2020-01-01T10:00:00Z' }).expect(422);
    await patch({ status: 'done' }).expect(422); // not confirmed yet
    const at = new Date(Date.now() + 2 * 86_400_000).toISOString();
    await patch({ status: 'confirmed', scheduledAt: at }).expect(204);
    await patch({ status: 'done' }).expect(204);
    await patch({ status: 'cancelled' }).expect(422);
    const after = await http().get(`/api/me/viewings/${viewing.id}`).set(as(client)).expect(200);
    expect(after.body.status).toBe('done');
    expect(new Date(after.body.scheduledAt).toISOString()).toBe(at);
    await http().patch(`/api/admin/viewings/${viewing.id}`).set(as(client)).send({ status: 'done' }).expect(403);
  });

  it('after a viewing is done, the client can book the same home again', async () => {
    const again = await book(client, { propertyRef: 'DR-2041', phone: '+31612345678' }).expect(201);
    expect(again.body.alreadyRequested).toBe(false);
  });
});
