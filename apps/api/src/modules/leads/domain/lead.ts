import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import type { CreateLeadInput } from '@dari/shared';
import { DomainError } from '../../../shared/domain/domain-error.js';
import { LeadCreatedEvent, LeadStatusChangedEvent } from './events/lead-created.event.js';

export type LeadKind = CreateLeadInput['kind'];
export type LeadStatus = 'new' | 'in_progress' | 'done';

export interface LeadProps {
  id: string;
  kind: LeadKind;
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  payload?: Record<string, unknown>;
  source?: string;
  status: LeadStatus;
  staffNote?: string;
  createdAt: Date;
}

/**
 * Someone who reached out through a public form.
 * Invariant: Dari must be able to reply, so a lead always carries a phone or an email.
 */
export class Lead extends AggregateRoot {
  private constructor(private readonly props: LeadProps) {
    super();
  }

  static create(input: CreateLeadInput): Lead {
    if (!input.phone && !input.email) {
      throw new DomainError('lead.no_contact', 'A WhatsApp number or an email is required so we can reply.');
    }
    const lead = new Lead({ ...input, id: randomUUID(), status: 'new', createdAt: new Date() });
    lead.apply(new LeadCreatedEvent(lead.id, lead.kind));
    return lead;
  }

  /** Rebuilds a lead loaded from storage. No rules run and no events are raised. */
  static restore(props: LeadProps): Lead {
    return new Lead(props);
  }

  get id() { return this.props.id; }
  get kind() { return this.props.kind; }
  get status() { return this.props.status; }

  /** Staff move a request along: new → in progress → done. Reopening a done request goes back to in progress. */
  changeStatus(next: LeadStatus) {
    if (next === this.props.status) return;
    if (this.props.status === 'done' && next === 'new') {
      throw new DomainError('lead.reopen_as_new', 'A handled request can be reopened as "in progress", not as "new".');
    }
    const from = this.props.status;
    this.props.status = next;
    this.apply(new LeadStatusChangedEvent(this.id, from, next));
  }

  addStaffNote(note: string) {
    this.props.staffNote = note;
  }

  toSnapshot(): Readonly<LeadProps> {
    return { ...this.props };
  }
}
