import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { TokenService } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import request from 'supertest';
import sharp from 'sharp';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { env } from '../src/config/env.js';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service.js';
import { EmailSignInCodeMail } from '../src/modules/identity/infrastructure/mail/email-sign-in-code.mail.js';
import { NewLeadMail } from '../src/modules/leads/infrastructure/mail/new-lead.mail.js';

// Photos go to an in-memory disk and mail to an in-memory mailbox; nothing leaves the machine.
describe('Photos and team emails (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  let propertyId: string;
  const disk = new InMemoryDisk({ publicUrl: 'https://photos.test' });
  const mailbox = new InMemoryMailTransport();
  const leadIds: string[] = [];
  const userIds: string[] = [];
  const previousTeamEmail = env.TEAM_EMAIL;
  const http = () => request(app.getHttpServer());
  const png = () => sharp({
    create: { width: 32, height: 32, channels: 3, background: '#062244' },
  }).png().toBuffer();

  /** Event handlers run after the response; give them a moment. */
  async function eventually(check: () => void) {
    for (let i = 0; ; i++) {
      try { return check(); } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 25)); }
    }
  }

  beforeAll(async () => {
    env.TEAM_EMAIL = 'team@dari.test';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORAGE_MODULE_OPTIONS).useValue({ default: 'photos', disks: { photos: disk } })
      .overrideProvider(MailTransport).useValue(mailbox)
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    const staff = await prisma.user.create({ data: { email: `e2e-photos-${Date.now()}@dari.test`, role: 'staff' } });
    userIds.push(staff.id);
    token = (await app.get(TokenService).issue(staff.id)).accessToken;
    const created = await http()
      .post('/api/admin/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'villa', citySlug: 'marrakech', title: { en: 'E2E photo villa' }, description: { en: 'x' }, priceEur: 1 })
      .expect(201);
    propertyId = created.body.id;
  });

  afterAll(async () => {
    env.TEAM_EMAIL = previousTeamEmail;
    await prisma.property.deleteMany({ where: { id: propertyId } });
    await prisma.lead.deleteMany({ where: { id: { in: leadIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('stores an uploaded photo and lists it on the property', async () => {
    const res = await http()
      .post(`/api/admin/properties/${propertyId}/photos`)
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', await png(), { filename: 'pool.png', contentType: 'image/png' })
      .expect(201);
    expect(res.body.url).toMatch(/^https:\/\/photos\.test\/.+\.webp$/);
    expect(disk.keys()).toHaveLength(1);
    const stored = await disk.get(disk.keys()[0]);
    const chunks: Buffer[] = [];
    for await (const chunk of stored.body) chunks.push(Buffer.from(chunk));
    expect(stored.contentType).toBe('image/webp');
    expect(stored.cacheControl).toContain('immutable');
    expect((await sharp(Buffer.concat(chunks)).metadata()).format).toBe('webp');

    const detail = await http().get(`/api/admin/properties/${propertyId}`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(detail.body.media).toEqual([expect.objectContaining({ url: res.body.url, position: 0 })]);

    await http().delete(`/api/admin/properties/${propertyId}/photos/${res.body.id}`).set('Authorization', `Bearer ${token}`).expect(204);
    expect(disk.keys()).toHaveLength(0);
  });

  it('refuses a file that is not an image, whatever it claims to be (415)', async () => {
    await http()
      .post(`/api/admin/properties/${propertyId}/photos`)
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', Buffer.from('not really a picture'), { filename: 'evil.png', contentType: 'image/png' })
      .expect(415);
    expect(disk.keys()).toHaveLength(0);
  });

  it('deletes the stored file when the photo is refused', async () => {
    await http()
      .post('/api/admin/properties/does-not-exist/photos')
      .set('Authorization', `Bearer ${token}`)
      .attach('photo', await png(), { filename: 'a.png', contentType: 'image/png' })
      .expect(404);
    expect(disk.keys()).toHaveLength(0);
  });

  it('accepts an MP4 video by its bytes, refuses a fake one, and lists it as a video', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    // An MP4 starts with an "ftyp" box at byte 4; that's what the upload checks, not the file name.
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(4096)]);
    const res = await http().post(`/api/admin/properties/${propertyId}/videos`).set(auth).attach('video', mp4, { filename: 'tour.mp4', contentType: 'video/mp4' }).expect(201);
    expect(res.body).toMatchObject({ kind: 'video' });
    expect(res.body.url).toMatch(/^https:\/\/photos\.test\/.+\.mp4$/);

    await http().post(`/api/admin/properties/${propertyId}/videos`).set(auth)
      .attach('video', Buffer.from('not a video at all'), { filename: 'tour.mp4', contentType: 'video/mp4' }).expect(415);

    const detail = await http().get(`/api/admin/properties/${propertyId}`).set(auth).expect(200);
    expect(detail.body.media.filter((m: { kind: string }) => m.kind === 'video')).toHaveLength(1);
    await http().delete(`/api/admin/properties/${propertyId}/media/${res.body.id}`).set(auth).expect(204);
    expect(disk.keys().filter((k) => k.endsWith('.mp4'))).toHaveLength(0);
  });

  it('turns a YouTube or Vimeo link into a privacy-friendly embed and refuses other sites', async () => {
    const auth = { Authorization: `Bearer ${token}` };
    const yt = await http().post(`/api/admin/properties/${propertyId}/videos/link`).set(auth).send({ url: 'https://youtu.be/dQw4w9WgXcQ' }).expect(201);
    expect(yt.body.url).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    const vimeo = await http().post(`/api/admin/properties/${propertyId}/videos/link`).set(auth).send({ url: 'https://vimeo.com/123456789' }).expect(201);
    expect(vimeo.body.url).toBe('https://player.vimeo.com/video/123456789');
    await http().post(`/api/admin/properties/${propertyId}/videos/link`).set(auth).send({ url: 'https://evil.example.com/video' }).expect(400);
    for (const id of [yt.body.id, vimeo.body.id]) await http().delete(`/api/admin/properties/${propertyId}/media/${id}`).set(auth).expect(204);
  });

  it('emails the team when a form comes in, with the visitor input escaped', async () => {
    mailbox.clear();
    const res = await http()
      .post('/api/leads')
      .send({ kind: 'sell_request', name: '<b>Karim</b>', phone: '+32 4 0000 0097', message: 'Riad in Mouassine' })
      .expect(201);
    leadIds.push(res.body.id);
    await eventually(() => {
      const mail = mailbox.assertSent({ to: 'team@dari.test', mail: NewLeadMail });
      expect(mail.subject).toBe('New property to sell from <b>Karim</b>');
      expect(mail.html).toContain('&lt;b&gt;Karim&lt;/b&gt;');
      expect(mail.html).toContain('Riad in Mouassine');
    });
  });

  it('delivers an email OTP, provisions a client once and rejects replay', async () => {
    const email = `e2e-email-otp-${Date.now()}@dari.test`;
    try {
      const sent = await http().post('/api/auth/email/request').send({ email: email.toUpperCase(), locale: 'fr' }).expect(200);
      expect(sent.body).toMatchObject({ expiresIn: 600 });
      expect(sent.body.code).toBeUndefined();
      await http().post('/api/auth/email/request').send({ email }).expect(429);
      const mail = mailbox.assertSent({ to: email, mail: EmailSignInCodeMail });
      expect(mail.subject).toBe('Votre code de connexion Dari');
      const code = mail.text?.match(/^\d{6}$/m)?.[0];
      expect(code).toBeDefined();
      const challengeId = sent.body.challengeId;
      const stored = await prisma.emailSignInChallenge.findUniqueOrThrow({ where: { id: challengeId } });
      expect(stored.codeDigest).not.toBe(code);

      await http().post('/api/auth/email/verify').send({ challengeId, code: code === '000000' ? '000001' : '000000' }).expect(401);
      const accepted = await http().post('/api/auth/email/verify').send({ challengeId, code, name: 'Dari Test Client' }).expect(200);
      const profile = await http().get('/api/auth/me').set('Authorization', `Bearer ${accepted.body.accessToken}`).expect(200);
      expect(profile.body).toMatchObject({ email, role: 'client', name: 'Dari Test Client' });
      await http().post('/api/auth/email/verify').send({ challengeId, code }).expect(401);
      expect(await prisma.user.count({ where: { email } })).toBe(1);
    } finally {
      await prisma.emailSignInChallenge.deleteMany({ where: { email } });
      await prisma.user.deleteMany({ where: { email } });
    }
  });

});
