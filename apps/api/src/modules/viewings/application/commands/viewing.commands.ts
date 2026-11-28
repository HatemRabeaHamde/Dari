import { Command } from '@nestjs/cqrs';
import type { RequestViewingInput, UpdateViewingInput } from '@dari/shared';

/** A signed-in client books a video viewing. Returns the viewing id, and whether it already existed. */
export class RequestViewingCommand extends Command<{ id: string; alreadyRequested: boolean }> {
  constructor(
    readonly clientId: string,
    readonly input: RequestViewingInput,
  ) {
    super();
  }
}

/** Staff confirm a time, mark the viewing done, or cancel it. */
export class ChangeViewingStatusCommand extends Command<void> {
  constructor(
    readonly id: string,
    readonly change: UpdateViewingInput,
  ) {
    super();
  }
}
