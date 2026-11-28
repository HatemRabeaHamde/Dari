import { DomainError } from '../../../shared/domain/domain-error.js';
import { isValidCalSignature } from '../infrastructure/cal-signature.js';
import { MeetingCancelledEvent } from './events/meeting.events.js';
import { Meeting } from './meeting.js';
import { createHmac } from 'node:crypto';

const slot = { startsAt: new Date('2026-12-01T17:00:00Z'), endsAt: new Date('2026-12-01T17:20:00Z') };
const book = () => Meeting.schedule({ calUid: 'uid-1', ...slot, attendee: { name: 'Youssef' } });

describe('Meeting', () => {
  it('refuses a slot that ends before it starts', () => {
    expect(() => Meeting.schedule({ calUid: 'x', startsAt: slot.endsAt, endsAt: slot.startsAt, attendee: { name: 'A' } })).toThrow(DomainError);
  });

  it('cancels once, even when Cal.com sends the cancellation twice', () => {
    const m = book();
    m.cancel('Travel changed');
    m.cancel('Travel changed');
    expect(m.getUncommittedEvents().filter((e) => e instanceof MeetingCancelledEvent)).toHaveLength(1);
  });

  it('cannot reschedule a cancelled meeting', () => {
    const m = book();
    m.cancel();
    expect(() => m.reschedule('uid-2', slot.startsAt, slot.endsAt)).toThrow(DomainError);
  });

  it('takes the new Cal.com uid when rescheduled', () => {
    const m = book();
    m.reschedule('uid-2', new Date('2026-12-02T09:00:00Z'), new Date('2026-12-02T09:20:00Z'));
    expect(m.toSnapshot()).toMatchObject({ calUid: 'uid-2', status: 'scheduled' });
  });
});

describe('Cal.com signature', () => {
  const body = Buffer.from('{"triggerEvent":"PING"}');
  const secret = 'a-test-secret-of-some-length';
  const sign = (b: Buffer) => createHmac('sha256', secret).update(b).digest('hex');

  it('accepts the right signature and rejects a wrong or missing one', () => {
    expect(isValidCalSignature(body, sign(body), secret)).toBe(true);
    expect(isValidCalSignature(body, sign(Buffer.from('tampered')), secret)).toBe(false);
    expect(isValidCalSignature(body, 'not-hex', secret)).toBe(false);
    expect(isValidCalSignature(body, undefined, secret)).toBe(false);
  });
});
