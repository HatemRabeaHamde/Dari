import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import request from 'supertest';
import sharp from 'sharp';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';

// Signs in through the real route and drives the team-space endpoints against the dev database.
// Every row it creates is removed in afterAll.
describe('Team space (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let staffToken: string;
  let clientToken: string;
  const email = `e2e-staff-${Date.now()}@dari.test`;
  const password = 'e2e-password-123456';
  const userIds: string[] = [];
  const propertyIds: string[] = [];
  const leadIds: string[] = [];
  const projectIds: string[] = [];
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    const hasher = app.get(PasswordHasher);
    const staff = await prisma.user.create({ data: { email, role: 'staff', passwordHash: await hasher.hash(password) } });
    const client = await prisma.user.create({ data: { email: `e2e-client-${Date.now()}@dari.test`, role: 'client' } });
    userIds.push(staff.id, client.id);

    const res = await http().post('/api/auth/sign-in').send({ email, password }).expect(200);
    staffToken = res.body.accessToken;
    clientToken = (await app.get(TokenService).issue(client.id)).accessToken;
  });

  afterAll(async () => {
    await prisma.property.deleteMany({ where: { id: { in: propertyIds } } });
    await prisma.project.deleteMany({ where: { id: { in: projectIds } } });
    await prisma.developer.deleteMany({ where: { name: 'E2E Developer' } });
    await prisma.lead.deleteMany({ where: { id: { in: leadIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('rejects a wrong password with the same 401 as an unknown email', async () => {
    const a = await http().post('/api/auth/sign-in').send({ email, password: 'nope-nope-nope' }).expect(401);
    const b = await http().post('/api/auth/sign-in').send({ email: 'nobody@dari.test', password: 'nope-nope-nope' }).expect(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('rejects client and partner accounts on the staff endpoint even with valid passwords', async () => {
    const passwordHash = await app.get(PasswordHasher).hash(password);
    for (const role of ['client', 'partner'] as const) {
      const account = await prisma.user.create({
        data: { email: `e2e-password-${role}-${Date.now()}@dari.test`, role, passwordHash },
      });
      userIds.push(account.id);
      await http().post('/api/auth/sign-in').send({ email: account.email, password }).expect(401);
    }
  });

  it('GET /api/auth/me returns the signed-in staff member', async () => {
    const res = await http().get('/api/auth/me').set('Authorization', `Bearer ${staffToken}`).expect(200);
    expect(res.body).toMatchObject({ email, role: 'staff' });
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('closes the team space to guests (401) and to clients (403)', async () => {
    await http().get('/api/admin/properties').expect(401);
    await http().get('/api/admin/properties').set('Authorization', `Bearer ${clientToken}`).expect(403);
  });

  it('creates, publishes, reprices, pauses and deletes a property', async () => {
    const auth = { Authorization: `Bearer ${staffToken}` };
    const created = await http()
      .post('/api/admin/properties')
      .set(auth)
      .send({ type: 'riad', citySlug: 'marrakech', title: { en: 'E2E riad' }, description: { en: 'Test listing.' }, priceEur: 300000 })
      .expect(201);
    propertyIds.push(created.body.id);
    expect(created.body.ref).toMatch(/^DR-\d+$/);

    await http().get(`/api/properties/${created.body.ref}`).expect(404); // draft: not public yet
    const noPhoto = await http().post(`/api/admin/properties/${created.body.id}/publish`).set(auth).expect(422);
    expect(noPhoto.body.code).toBe('property.no_photo');
    const photo = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#cc9325' } }).png().toBuffer();
    await http().post(`/api/admin/properties/${created.body.id}/photos`).set(auth).attach('photo', photo, 'cover.png').expect(201);
    await http().post(`/api/admin/properties/${created.body.id}/publish`).set(auth).expect(200, { status: 'online' });
    await http().get(`/api/properties/${created.body.ref}`).expect(200);

    await http().patch(`/api/admin/properties/${created.body.id}`).set(auth).send({ priceEur: 280000 }).expect(204);
    const after = await http().get(`/api/admin/properties/${created.body.id}`).set(auth).expect(200);
    expect(after.body.priceEur).toBe(280000);

    const blocked = await http().delete(`/api/admin/properties/${created.body.id}`).set(auth).expect(422);
    expect(blocked.body.code).toBe('property.online');
    await http().post(`/api/admin/properties/${created.body.id}/pause`).set(auth).expect(200, { status: 'paused' });
    await http().delete(`/api/admin/properties/${created.body.id}`).set(auth).expect(204);
  });

  it('rejects an unknown city as a 422 business error', async () => {
    const res = await http()
      .post('/api/admin/properties')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ type: 'villa', citySlug: 'atlantis', title: { en: 'x' }, description: { en: 'x' }, priceEur: 1 })
      .expect(422);
    expect(res.body.code).toBe('property.unknown_city');
  });

  it('lists leads and moves one to in progress', async () => {
    const lead = await http().post('/api/leads').send({ kind: 'contact', phone: '+31 6 0000 0099' }).expect(201);
    leadIds.push(lead.body.id);
    const auth = { Authorization: `Bearer ${staffToken}` };

    const list = await http().get('/api/admin/leads?status=new&pageSize=100').set(auth).expect(200);
    expect(list.body.items.some((l: { id: string }) => l.id === lead.body.id)).toBe(true);

    await http().patch(`/api/admin/leads/${lead.body.id}`).set(auth).send({ status: 'in_progress', staffNote: 'Called on WhatsApp' }).expect(204);
    const row = await prisma.lead.findUnique({ where: { id: lead.body.id } });
    expect(row).toMatchObject({ status: 'in_progress', staffNote: 'Called on WhatsApp' });
  });

  it('lists the public off-plan projects with unit stats', async () => {
    const res = await http().get('/api/projects').expect(200);
    const palm = res.body.find((p: { slug: string }) => p.slug === 'palm-residences');
    expect(palm?.stats).toMatchObject({ unitsTotal: 48, unitsLeft: 12, fromPriceEur: 145000 });
    await http().get('/api/projects/palm-residences').expect(200);
    await http().get('/api/projects?sort=cheapest').expect(400);
  });

  it('runs a project from draft to sold out', async () => {
    const auth = { Authorization: `Bearer ${staffToken}` };
    const created = await http()
      .post('/api/admin/projects')
      .set(auth)
      .send({ name: `E2E Gardens ${Date.now()}`, citySlug: 'agadir', developerName: 'E2E Developer', description: { en: 'Test project.' }, deliveryQuarter: 'Q1 2029' })
      .expect(201);
    const id = created.body.id;
    projectIds.push(id);

    await http().get(`/api/projects/${created.body.slug}`).expect(404); // draft is not public
    const noPlan = await http().post(`/api/admin/projects/${id}/start-selling`).set(auth).expect(422);
    expect(noPlan.body.code).toBe('project.no_plan');

    const badPlan = await http().put(`/api/admin/projects/${id}/payment-plan`).set(auth).send({ steps: [{ label: 'Reservation', pct: 10, due: 'now' }] }).expect(422);
    expect(badPlan.body.code).toBe('project.plan_total');
    await http()
      .put(`/api/admin/projects/${id}/payment-plan`)
      .set(auth)
      .send({ steps: [{ label: 'Reservation', pct: 10, due: 'On reservation' }, { label: 'Keys', pct: 90, due: 'Q1 2029' }] })
      .expect(204);
    await http().post(`/api/admin/projects/${id}/units`).set(auth).send({ code: 'A-1', bedrooms: 2, sizeM2: 90, floor: 1, priceEur: 120000 }).expect(204);
    await http().post(`/api/admin/projects/${id}/start-selling`).set(auth).expect(200, { status: 'selling' });
    await http().get(`/api/projects/${created.body.slug}`).expect(200);

    await http().post(`/api/admin/projects/${id}/progress`).set(auth).send({ pct: 30, note: 'Foundations done' }).expect(200, { progressPct: 30 });
    const back = await http().post(`/api/admin/projects/${id}/progress`).set(auth).send({ pct: 10 }).expect(422);
    expect(back.body.code).toBe('project.progress_backwards');

    await http().patch(`/api/admin/projects/${id}/units/A-1`).set(auth).send({ status: 'reserved' }).expect(200, { projectStatus: 'sold_out' });
    const detail = await http().get(`/api/admin/projects/${id}`).set(auth).expect(200);
    expect(detail.body).toMatchObject({ status: 'sold_out', progressPct: 30, stats: { unitsTotal: 1, unitsLeft: 0 } });
    expect(detail.body.progressUpdates[0]).toMatchObject({ pct: 30, note: 'Foundations done' });
  });
});
