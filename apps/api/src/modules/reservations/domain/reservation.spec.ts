import { DomainError } from '../../../shared/domain/domain-error.js';
import { DepositPaidEvent, ReservationCancelledEvent, UnitReservedEvent } from './events/reservation.events.js';
import { Reservation, type ReservableUnit } from './reservation.js';

const unit = (over: Partial<ReservableUnit> = {}): ReservableUnit => ({
  id: 'u1', projectId: 'p1', status: 'available', priceEur: 145_000, projectSelling: true, depositPct: 10, ...over,
});
const day = 86_400_000;
const reserve = (now = new Date('2026-12-01T10:00:00Z')) => Reservation.reserve({ clientId: 'c1', unit: unit(), advisorId: 'a1', contactPhone: '+31612345678', now });

describe('Reservation', () => {
  it('holds an available unit, fixes price and deposit, and raises UnitReservedEvent', () => {
    const r = reserve();
    expect(r.status).toBe('pending_deposit');
    expect(r.toSnapshot()).toMatchObject({ priceEur: 145_000, depositEur: 14_500 });
    expect(r.getUncommittedEvents()).toEqual([new UnitReservedEvent(r.id, 'u1')]);
  });

  it('refuses a unit that is not available, or a project that is not selling', () => {
    expect(() => Reservation.reserve({ clientId: 'c1', unit: unit({ status: 'reserved' }), advisorId: null, contactPhone: '+31612345678' })).toThrow(/just reserved/);
    expect(() => Reservation.reserve({ clientId: 'c1', unit: unit({ status: 'sold' }), advisorId: null, contactPhone: '+31612345678' })).toThrow(DomainError);
    expect(() => Reservation.reserve({ clientId: 'c1', unit: unit({ projectSelling: false }), advisorId: null, contactPhone: '+31612345678' })).toThrow(/not taking/);
  });

  it('rounds the deposit to whole euros', () => {
    const r = Reservation.reserve({ clientId: 'c1', unit: unit({ priceEur: 212_345, depositPct: 10 }), advisorId: null, contactPhone: '+31612345678' });
    expect(r.toSnapshot().depositEur).toBe(21_235);
  });

  it('records the deposit once', () => {
    const r = reserve();
    r.uncommit();
    r.confirmDeposit();
    expect(r.status).toBe('deposit_paid');
    expect(r.getUncommittedEvents()).toEqual([new DepositPaidEvent(r.id)]);
    expect(() => r.confirmDeposit()).toThrow(DomainError);
  });

  it('lets the client cancel for free within 14 days, not after', () => {
    const at = new Date('2026-12-01T10:00:00Z');
    const early = reserve(at);
    early.cancel('client', ' Changed my mind ', new Date(at.getTime() + 13 * day));
    expect(early.status).toBe('cancelled');
    expect(early.toSnapshot().cancelReason).toBe('Changed my mind');
    expect(early.getUncommittedEvents().at(-1)).toEqual(new ReservationCancelledEvent(early.id, 'u1', 'client'));

    const late = reserve(at);
    expect(() => late.cancel('client', undefined, new Date(at.getTime() + 15 * day))).toThrow(/14 days/);
  });

  it('lets the team cancel at any time, even after the deposit; a cancelled reservation is final', () => {
    const at = new Date('2026-12-01T10:00:00Z');
    const r = reserve(at);
    r.confirmDeposit();
    r.cancel('staff', 'Client withdrew', new Date(at.getTime() + 60 * day));
    expect(r.isActive).toBe(false);
    expect(() => r.cancel('staff')).toThrow(DomainError);
    expect(() => r.confirmDeposit()).toThrow(DomainError);
  });
});
