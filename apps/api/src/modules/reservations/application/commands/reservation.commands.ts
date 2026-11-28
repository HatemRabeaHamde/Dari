import { Command } from '@nestjs/cqrs';
import type { ReserveUnitInput } from '@dari/shared';

/** A signed-in client reserves a unit (Figma 2.4 "Confirm reservation"). */
export class ReserveUnitCommand extends Command<{ id: string }> {
  constructor(
    readonly clientId: string,
    readonly input: ReserveUnitInput,
  ) {
    super();
  }
}

/** The client (own reservation, within the free window) or the team cancels. */
export class CancelReservationCommand extends Command<void> {
  constructor(
    readonly id: string,
    readonly by: { client: string } | 'staff',
    readonly reason?: string,
  ) {
    super();
  }
}

/** The team received the deposit. */
export class ConfirmDepositCommand extends Command<void> {
  constructor(readonly id: string) {
    super();
  }
}
