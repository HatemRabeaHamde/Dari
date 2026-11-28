import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { Viewing } from '../../domain/viewing.js';
import { AdvisorPicker } from '../../../../shared/domain/advisor-picker.js';
import { ListingLookup, OpenViewingExistsError, ViewingRepository } from '../../domain/viewing.repository.js';
import { ChangeViewingStatusCommand, RequestViewingCommand } from './viewing.commands.js';

@CommandHandler(RequestViewingCommand)
export class RequestViewingHandler implements ICommandHandler<RequestViewingCommand> {
  constructor(
    private readonly viewings: ViewingRepository,
    private readonly listings: ListingLookup,
    private readonly advisors: AdvisorPicker,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ clientId, input }: RequestViewingCommand) {
    const listing = await this.listings.findByRef(input.propertyRef);
    if (!listing) throw new NotFoundException('Property not found');

    // Booking the same home twice returns the open request instead of making a second one.
    const open = await this.viewings.findOpen(clientId, listing.id);
    if (open) return { id: open.id, alreadyRequested: true };

    const viewing = this.publisher.mergeObjectContext(
      Viewing.request({ clientId, listing, advisorId: await this.advisors.pick(), contactPhone: input.phone, note: input.note }),
    );
    try {
      await this.viewings.save(viewing);
    } catch (e) {
      if (!(e instanceof OpenViewingExistsError)) throw e;
      const winner = await this.viewings.findOpen(clientId, listing.id);
      if (!winner) throw e;
      return { id: winner.id, alreadyRequested: true };
    }
    viewing.commit(); // events go out only after the viewing is stored
    return { id: viewing.id, alreadyRequested: false };
  }
}

@CommandHandler(ChangeViewingStatusCommand)
export class ChangeViewingStatusHandler implements ICommandHandler<ChangeViewingStatusCommand> {
  constructor(
    private readonly viewings: ViewingRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id, change }: ChangeViewingStatusCommand) {
    const found = await this.viewings.findById(id);
    if (!found) throw new NotFoundException('Viewing not found');
    const viewing = this.publisher.mergeObjectContext(found);
    if (change.status === 'confirmed') viewing.confirm(new Date(change.scheduledAt));
    else if (change.status === 'done') viewing.complete();
    else viewing.cancel(change.reason);
    await this.viewings.save(viewing);
    viewing.commit();
  }
}
