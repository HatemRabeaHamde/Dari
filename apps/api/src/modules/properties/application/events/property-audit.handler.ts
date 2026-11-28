import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import {
  PropertyCreatedEvent,
  PropertyPausedEvent,
  PropertyPriceChangedEvent,
  PropertyPublishedEvent,
  PropertySoldEvent,
} from '../../domain/events/property.events.js';

type PropertyEvent = PropertyCreatedEvent | PropertyPublishedEvent | PropertyPausedEvent | PropertySoldEvent | PropertyPriceChangedEvent;

/** Writes listing changes to the log. A price-history table and the "price drops" feed hang off the same events later. */
@EventsHandler(PropertyCreatedEvent, PropertyPublishedEvent, PropertyPausedEvent, PropertySoldEvent, PropertyPriceChangedEvent)
export class PropertyAuditHandler implements IEventHandler<PropertyEvent> {
  private readonly logger = new Logger('Properties');

  handle(event: PropertyEvent) {
    this.logger.log(`${event.constructor.name} ${event.ref}${event instanceof PropertyPriceChangedEvent ? ` €${event.fromEur} → €${event.toEur}` : ''}`);
  }
}
