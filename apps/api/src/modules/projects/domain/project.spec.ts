import { DomainError } from '../../../shared/domain/domain-error.js';
import { Price } from '../../../shared/domain/price.js';
import { ProjectProgressRecordedEvent, ProjectSoldOutEvent } from './events/project.events.js';
import { Project, slugify, type ProjectDetails } from './project.js';

const details: ProjectDetails = {
  name: 'Palm Résidences',
  cityId: 'city-1',
  district: 'Targa',
  description: { en: 'Apartments around a pool.' },
  deliveryQuarter: 'Q4 2027',
  depositPct: 10,
  videoUrl: null,
  coverUrl: null,
};
const plan = [
  { label: 'Reservation', pct: 10, due: 'On reservation' },
  { label: 'Structure', pct: 60, due: 'Apr 2027' },
  { label: 'Keys', pct: 30, due: 'Q4 2027' },
];
const unit = (code: string, price = 145_000) => ({ code, bedrooms: 2, sizeM2: 96, floor: 2, view: 'Pool', price: Price.eur(price) });

function sellingProject() {
  const p = Project.create(details, 'dev-1');
  p.setPaymentPlan(plan);
  p.addUnit(unit('B-204'));
  p.startSelling();
  return p;
}

describe('Project', () => {
  it('derives an ascii slug from the name', () => {
    expect(slugify('Palm Résidences')).toBe('palm-residences');
    expect(Project.create(details, 'dev-1').slug).toBe('palm-residences');
  });

  it('needs a plan of 100% that opens with the deposit', () => {
    const p = Project.create(details, 'dev-1');
    expect(() => p.setPaymentPlan([{ label: 'Reservation', pct: 10, due: 'now' }])).toThrow(DomainError);
    expect(() => p.setPaymentPlan([{ label: 'Big first', pct: 40, due: 'now' }, { label: 'Rest', pct: 60, due: 'later' }])).toThrow(DomainError);
    expect(() => p.setPaymentPlan(plan)).not.toThrow();
  });

  it('cannot go on sale without a plan and an available unit', () => {
    const p = Project.create(details, 'dev-1');
    expect(() => p.startSelling()).toThrow(DomainError);
    p.setPaymentPlan(plan);
    expect(() => p.startSelling()).toThrow(DomainError);
    p.addUnit(unit('B-204'));
    p.startSelling();
    expect(p.status).toBe('selling');
  });

  it('refuses a duplicate unit code', () => {
    const p = sellingProject();
    expect(() => p.addUnit(unit('B-204'))).toThrow(DomainError);
  });

  it('records progress forward only', () => {
    const p = sellingProject();
    p.recordProgress(62, 'Floor 4 of 5');
    expect(p.getUncommittedEvents().some((e) => e instanceof ProjectProgressRecordedEvent)).toBe(true);
    expect(() => p.recordProgress(40)).toThrow(DomainError);
    expect(p.takeRecordedProgress()).toEqual([{ pct: 62, note: 'Floor 4 of 5' }]);
  });

  it('locks the price of a reserved unit and never un-sells a unit', () => {
    const p = sellingProject();
    p.addUnit(unit('B-305', 152_000));
    p.updateUnit('B-305', { status: 'reserved' });
    expect(() => p.updateUnit('B-305', { price: Price.eur(140_000) })).toThrow(DomainError);
    p.updateUnit('B-305', { status: 'sold' });
    expect(() => p.updateUnit('B-305', { status: 'available' })).toThrow(DomainError);
  });

  it('flips to sold out with the last unit and back when one frees up', () => {
    const p = sellingProject();
    p.updateUnit('B-204', { status: 'reserved' });
    expect(p.status).toBe('sold_out');
    expect(p.getUncommittedEvents().some((e) => e instanceof ProjectSoldOutEvent)).toBe(true);
    p.updateUnit('B-204', { status: 'available' });
    expect(p.status).toBe('selling');
  });
});
