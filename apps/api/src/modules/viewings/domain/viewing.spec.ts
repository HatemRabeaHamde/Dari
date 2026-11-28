import { DomainError } from '../../../shared/domain/domain-error.js';
import { ViewingRequestedEvent, ViewingStatusChangedEvent } from './events/viewing.events.js';
import { Viewing } from './viewing.js';

const online = { id: 'p1', online: true };
const request = () => Viewing.request({ clientId: 'c1', listing: online, advisorId: 'a1', contactPhone: '+31612345678', note: '  Evenings please ' });
const tomorrow = () => new Date(Date.now() + 86_400_000);

describe('Viewing', () => {
  it('is requested for an online home and raises ViewingRequestedEvent', () => {
    const v = request();
    expect(v.status).toBe('requested');
    expect(v.toSnapshot().note).toBe('Evenings please');
    expect(v.getUncommittedEvents()).toEqual([new ViewingRequestedEvent(v.id, 'c1', 'p1')]);
  });

  it('refuses a home that is not online', () => {
    expect(() => Viewing.request({ clientId: 'c1', listing: { id: 'p1', online: false }, advisorId: null, contactPhone: '+31612345678' })).toThrow(DomainError);
  });

  it('is confirmed with a future time, and can be moved to another time', () => {
    const v = request();
    v.uncommit();
    const first = tomorrow();
    v.confirm(first);
    expect(v.status).toBe('confirmed');
    expect(v.getUncommittedEvents()).toEqual([new ViewingStatusChangedEvent(v.id, 'requested', 'confirmed')]);
    v.uncommit();
    const later = new Date(first.getTime() + 3_600_000);
    v.confirm(later);
    expect(v.toSnapshot().scheduledAt).toEqual(later);
    expect(v.getUncommittedEvents()).toHaveLength(0); // still confirmed: only the time moved
  });

  it('refuses a time in the past', () => {
    expect(() => request().confirm(new Date(Date.now() - 1000))).toThrow(/future/);
  });

  it('is done only after it was confirmed', () => {
    const v = request();
    expect(() => v.complete()).toThrow(DomainError);
    v.confirm(tomorrow());
    v.complete();
    expect(v.status).toBe('done');
    expect(v.isOpen).toBe(false);
  });

  it('can be cancelled while open, never after', () => {
    const v = request();
    v.cancel(' Client changed plans ');
    expect(v.status).toBe('cancelled');
    expect(v.toSnapshot().cancelReason).toBe('Client changed plans');
    expect(() => v.confirm(tomorrow())).toThrow(/already cancelled/);
    expect(() => v.cancel()).toThrow(DomainError);
  });

  it('restores from storage without raising events', () => {
    const v = Viewing.restore({ ...request().toSnapshot(), status: 'done' });
    expect(v.getUncommittedEvents()).toHaveLength(0);
    expect(v.isOpen).toBe(false);
  });
});
