import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import { DomainError } from '../../../shared/domain/domain-error.js';
import { Price } from '../../../shared/domain/price.js';
import {
  ProjectCreatedEvent,
  ProjectOnSaleEvent,
  ProjectPausedEvent,
  ProjectProgressRecordedEvent,
  ProjectSoldOutEvent,
} from './events/project.events.js';

export type ProjectStatus = 'draft' | 'selling' | 'paused' | 'sold_out';
export type UnitStatus = 'available' | 'reserved' | 'sold';
export type Localized = { en: string } & Record<string, string>;

export interface Unit {
  code: string;
  bedrooms: number;
  sizeM2: number;
  floor: number;
  view: string | null;
  price: Price;
  status: UnitStatus;
}

export interface PaymentStep {
  label: string;
  pct: number;
  due: string;
}

export interface ProjectDetails {
  name: string;
  cityId: string;
  district: string | null;
  description: Localized;
  deliveryQuarter: string;
  depositPct: number;
  videoUrl: string | null;
  coverUrl: string | null;
}

export interface ProjectProps extends ProjectDetails {
  id: string;
  slug: string;
  status: ProjectStatus;
  developerId: string;
  progressPct: number;
  units: Unit[];
  paymentSteps: PaymentStep[];
  createdAt: Date;
}

export const slugify = (name: string) =>
  name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * An off-plan development: its units and its payment plan are only ever changed through it.
 * Rules: the plan adds up to 100% and opens with the reservation deposit; construction progress
 * never goes backwards; a unit's price changes only while it is available; a sold unit stays sold;
 * the project flips to sold out when its last unit goes, and back to selling if one frees up.
 */
export class Project extends AggregateRoot {
  /** Progress entries recorded since loading; the repository appends them to the history. */
  private recordedProgress: { pct: number; note?: string }[] = [];
  /**
   * Unit status changes made since loading. The repository writes only these, and only if the unit is still
   * in its `from` state, so saving a project never undoes a reservation made in the meantime.
   */
  private statusChanges: { code: string; from: UnitStatus; to: UnitStatus }[] = [];

  private constructor(private props: ProjectProps) {
    super();
  }

  static create(details: ProjectDetails, developerId: string): Project {
    const slug = slugify(details.name);
    if (!slug) throw new DomainError('project.invalid_name', 'The project name needs letters or digits.');
    const project = new Project({
      ...details,
      id: randomUUID(),
      slug,
      developerId,
      status: 'draft',
      progressPct: 0,
      units: [],
      paymentSteps: [],
      createdAt: new Date(),
    });
    project.apply(new ProjectCreatedEvent(project.id, slug));
    return project;
  }

  static restore(props: ProjectProps): Project {
    return new Project(props);
  }

  get id() { return this.props.id; }
  get slug() { return this.props.slug; }
  get status() { return this.props.status; }
  get progressPct() { return this.props.progressPct; }
  get units(): readonly Unit[] { return this.props.units; }

  update(changes: Partial<ProjectDetails>) {
    this.props = { ...this.props, ...changes };
    if (changes.depositPct !== undefined && this.props.paymentSteps.length) this.assertPlanFitsDeposit(this.props.paymentSteps);
  }

  recordProgress(pct: number, note?: string) {
    if (pct < this.props.progressPct) {
      throw new DomainError('project.progress_backwards', `Progress is already ${this.props.progressPct}%; it can't go down to ${pct}%.`);
    }
    this.props.progressPct = pct;
    this.recordedProgress.push({ pct, note });
    this.apply(new ProjectProgressRecordedEvent(this.id, this.slug, pct, note));
  }

  setPaymentPlan(steps: PaymentStep[]) {
    const total = steps.reduce((sum, s) => sum + s.pct, 0);
    if (total !== 100) throw new DomainError('project.plan_total', `The payment plan adds up to ${total}%, not 100%.`);
    this.assertPlanFitsDeposit(steps);
    this.props.paymentSteps = steps.map((s) => ({ ...s }));
  }

  addUnit(unit: Omit<Unit, 'status'>) {
    if (this.props.units.some((u) => u.code === unit.code)) {
      throw new DomainError('project.duplicate_unit', `Unit ${unit.code} already exists in this project.`);
    }
    this.props.units.push({ ...unit, status: 'available' });
    this.refreshSoldOut();
  }

  updateUnit(code: string, changes: { price?: Price; status?: UnitStatus; view?: string }) {
    const unit = this.unit(code);
    if (unit.status === 'sold' && changes.status && changes.status !== 'sold') {
      throw new DomainError('project.unit_sold', `Unit ${code} is sold and can't be made ${changes.status} again.`);
    }
    if (changes.price && !changes.price.equals(unit.price)) {
      if (unit.status !== 'available') {
        throw new DomainError('project.unit_price_locked', `Unit ${code} is ${unit.status}; its price is fixed.`);
      }
      unit.price = changes.price;
    }
    if (changes.view !== undefined) unit.view = changes.view;
    if (changes.status && changes.status !== unit.status) {
      this.statusChanges.push({ code, from: unit.status, to: changes.status });
      unit.status = changes.status;
    }
    this.refreshSoldOut();
  }

  startSelling() {
    if (this.props.status === 'selling') return;
    if (!this.props.paymentSteps.length) throw new DomainError('project.no_plan', 'Set the payment plan before selling.');
    if (!this.props.units.some((u) => u.status === 'available')) {
      throw new DomainError('project.no_units', 'Add at least one available unit before selling.');
    }
    this.props.status = 'selling';
    this.apply(new ProjectOnSaleEvent(this.id, this.slug));
  }

  pause() {
    if (this.props.status !== 'selling') throw new DomainError('project.not_selling', 'Only a project on sale can be paused.');
    this.props.status = 'paused';
    this.apply(new ProjectPausedEvent(this.id, this.slug));
  }

  toSnapshot(): Readonly<ProjectProps> {
    return { ...this.props, units: this.props.units.map((u) => ({ ...u })), paymentSteps: [...this.props.paymentSteps] };
  }

  takeStatusChanges() {
    const out = this.statusChanges;
    this.statusChanges = [];
    return out;
  }

  takeRecordedProgress() {
    const out = this.recordedProgress;
    this.recordedProgress = [];
    return out;
  }

  private unit(code: string) {
    const unit = this.props.units.find((u) => u.code === code);
    if (!unit) throw new DomainError('project.unknown_unit', `There is no unit ${code} in this project.`);
    return unit;
  }

  private assertPlanFitsDeposit(steps: PaymentStep[]) {
    if (steps[0]?.pct !== this.props.depositPct) {
      throw new DomainError('project.plan_deposit', `The first payment must be the ${this.props.depositPct}% reservation deposit.`);
    }
  }

  private refreshSoldOut() {
    const anyLeft = this.props.units.some((u) => u.status === 'available');
    if (this.props.status === 'selling' && !anyLeft) {
      this.props.status = 'sold_out';
      this.apply(new ProjectSoldOutEvent(this.id, this.slug));
    } else if (this.props.status === 'sold_out' && anyLeft) {
      this.props.status = 'selling';
      this.apply(new ProjectOnSaleEvent(this.id, this.slug));
    }
  }
}
