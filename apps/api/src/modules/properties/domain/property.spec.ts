import { DomainError } from '../../../shared/domain/domain-error.js';
import { PropertyPriceChangedEvent, PropertyPublishedEvent } from './events/property.events.js';
import { Price } from '../../../shared/domain/price.js';
import { MAX_PHOTOS, MAX_VIDEOS, Property, type PropertyDetails } from './property.js';

const details: PropertyDetails = {
  type: 'villa',
  cityId: 'city-1',
  title: { en: 'Villa with pool' },
  description: { en: 'A calm family villa.' },
  features: [],
};
const draft = () => {
  const p = Property.create('DR-3000', details, Price.eur(500_000));
  p.addMedia({ kind: 'image', url: '/cover.jpg' });
  return p;
};

describe('Price', () => {
  it('rejects zero, negatives and cents', () => {
    expect(() => Price.eur(0)).toThrow(DomainError);
    expect(() => Price.eur(-1)).toThrow(DomainError);
    expect(() => Price.eur(10.5)).toThrow(DomainError);
  });
});

describe('Property', () => {
  it('starts as a draft', () => {
    expect(draft().status).toBe('draft');
  });

  it('publishes, pauses and is marked sold', () => {
    const p = draft();
    p.putOnline();
    expect(p.getUncommittedEvents().some((e) => e instanceof PropertyPublishedEvent)).toBe(true);
    p.pause();
    p.markSold();
    expect(p.status).toBe('sold');
  });

  it('cannot be published without an English description', () => {
    const p = Property.create('DR-3001', { ...details, description: { en: ' ' } }, Price.eur(1));
    p.addMedia({ kind: 'image', url: '/cover.jpg' });
    expect(() => p.putOnline()).toThrow(DomainError);
  });

  it('only pauses an online listing', () => {
    expect(() => draft().pause()).toThrow(DomainError);
  });

  it('raises PropertyPriceChangedEvent only when the price really changes', () => {
    const p = draft();
    p.update({}, Price.eur(500_000));
    p.update({}, Price.eur(450_000));
    const changes = p.getUncommittedEvents().filter((e) => e instanceof PropertyPriceChangedEvent);
    expect(changes).toEqual([new PropertyPriceChangedEvent(p.id, 'DR-3000', 500_000, 450_000)]);
  });

  it('is frozen once sold', () => {
    const p = draft();
    p.putOnline();
    p.markSold();
    expect(() => p.update({ district: 'x' })).toThrow(DomainError);
    expect(() => p.assertDeletable()).toThrow(DomainError);
  });

  it('must be paused before it can be deleted', () => {
    const p = draft();
    p.putOnline();
    expect(() => p.assertDeletable()).toThrow(DomainError);
    p.pause();
    expect(() => p.assertDeletable()).not.toThrow();
  });

  it(`keeps at most ${MAX_PHOTOS} photos and ${MAX_VIDEOS} videos, counted separately`, () => {
    const p = Property.create('DR-3002', details, Price.eur(1));
    const first = p.addMedia({ kind: 'image', url: '/a.jpg', key: 'a.jpg' });
    for (let i = 1; i < MAX_PHOTOS; i++) p.addMedia({ kind: 'image', url: `/${i}.jpg` });
    expect(() => p.addMedia({ kind: 'image', url: '/one-too-many.jpg' })).toThrow(DomainError);
    for (let i = 0; i < MAX_VIDEOS; i++) p.addMedia({ kind: 'video', url: `/${i}.mp4` });
    expect(() => p.addMedia({ kind: 'video', url: '/too-many.mp4' })).toThrow(DomainError);
    expect(p.removeMedia(first.id)).toEqual(first);
    expect(() => p.removeMedia('nope')).toThrow(DomainError);
  });

  it('needs a photo before going online', () => {
    const p = Property.create('DR-3003', details, Price.eur(1));
    expect(() => p.putOnline()).toThrow(DomainError);
    p.addMedia({ kind: 'video', url: '/tour.mp4' });
    expect(() => p.putOnline()).toThrow(DomainError); // a video alone is not a cover
    p.addMedia({ kind: 'image', url: '/cover.jpg' });
    expect(() => p.putOnline()).not.toThrow();
  });
});
