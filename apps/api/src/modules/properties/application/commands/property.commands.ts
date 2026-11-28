import { Command } from '@nestjs/cqrs';
import type { CreatePropertyInput, UpdatePropertyInput } from '@dari/shared';

export class CreatePropertyCommand extends Command<{ id: string; ref: string }> {
  constructor(readonly input: CreatePropertyInput) {
    super();
  }
}

export class UpdatePropertyCommand extends Command<void> {
  constructor(readonly id: string, readonly changes: UpdatePropertyInput) {
    super();
  }
}

export type StatusAction = 'publish' | 'pause' | 'mark_sold';

export class ChangePropertyStatusCommand extends Command<{ status: string }> {
  constructor(readonly id: string, readonly action: StatusAction) {
    super();
  }
}

export class DeletePropertyCommand extends Command<void> {
  constructor(readonly id: string) {
    super();
  }
}

/**
 * Adds a photo or video. Either `key` (an upload already stored; deleted again if the listing refuses it)
 * or `url` (a YouTube/Vimeo embed) is set.
 */
export class AddPropertyMediaCommand extends Command<{ id: string; kind: string; url: string }> {
  constructor(readonly propertyId: string, readonly media: { kind: 'image' | 'video'; key?: string; url?: string }) {
    super();
  }
}

export class RemovePropertyMediaCommand extends Command<void> {
  constructor(readonly propertyId: string, readonly mediaId: string) {
    super();
  }
}
