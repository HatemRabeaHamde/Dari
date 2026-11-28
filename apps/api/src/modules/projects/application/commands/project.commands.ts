import { Command } from '@nestjs/cqrs';
import type { AddUnitInput, CreateProjectInput, PaymentPlanInput, RecordProgressInput, UpdateProjectInput, UpdateUnitInput } from '@dari/shared';

export class CreateProjectCommand extends Command<{ id: string; slug: string }> {
  constructor(readonly input: CreateProjectInput) { super(); }
}
export class UpdateProjectCommand extends Command<void> {
  constructor(readonly id: string, readonly changes: UpdateProjectInput) { super(); }
}
export class RecordProgressCommand extends Command<{ progressPct: number }> {
  constructor(readonly id: string, readonly input: RecordProgressInput) { super(); }
}
export class SetPaymentPlanCommand extends Command<void> {
  constructor(readonly id: string, readonly input: PaymentPlanInput) { super(); }
}
export class AddUnitCommand extends Command<void> {
  constructor(readonly id: string, readonly input: AddUnitInput) { super(); }
}
export class UpdateUnitCommand extends Command<{ projectStatus: string }> {
  constructor(readonly id: string, readonly code: string, readonly input: UpdateUnitInput) { super(); }
}
export class ChangeProjectStatusCommand extends Command<{ status: string }> {
  constructor(readonly id: string, readonly action: 'start_selling' | 'pause') { super(); }
}
