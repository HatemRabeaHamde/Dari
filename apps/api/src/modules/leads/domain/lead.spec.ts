import { DomainError } from '../../../shared/domain/domain-error.js';
import { LeadCreatedEvent } from './events/lead-created.event.js';
import { Lead } from './lead.js';

describe('Lead', () => {
  it('is created with a phone and raises LeadCreatedEvent', () => {
    const lead = Lead.create({ kind: 'contact', phone: '+31 6 1234 5678' });
    expect(lead.id).toBeTruthy();
    expect(lead.getUncommittedEvents()).toEqual([new LeadCreatedEvent(lead.id, 'contact')]);
  });

  it('accepts an email instead of a phone', () => {
    expect(() => Lead.create({ kind: 'sell_request', email: 'a@b.co' })).not.toThrow();
  });

  it('refuses a lead nobody can reply to', () => {
    expect(() => Lead.create({ kind: 'contact', name: 'Youssef' })).toThrow(DomainError);
  });

  it('restores from storage without raising events', () => {
    const lead = Lead.restore({ id: 'x', kind: 'alert', phone: '+212600000000', status: 'new', createdAt: new Date() });
    expect(lead.getUncommittedEvents()).toHaveLength(0);
  });

  it('moves through statuses and raises an event per change', () => {
    const lead = Lead.restore({ id: 'x', kind: 'contact', phone: '+212600000000', status: 'new', createdAt: new Date() });
    lead.changeStatus('in_progress');
    lead.changeStatus('in_progress'); // no-op
    lead.changeStatus('done');
    expect(lead.status).toBe('done');
    expect(lead.getUncommittedEvents()).toHaveLength(2);
  });

  it('can reopen a done lead as in progress but not as new', () => {
    const lead = Lead.restore({ id: 'x', kind: 'contact', phone: '+212600000000', status: 'done', createdAt: new Date() });
    expect(() => lead.changeStatus('new')).toThrow(DomainError);
    lead.changeStatus('in_progress');
    expect(lead.status).toBe('in_progress');
  });
});
