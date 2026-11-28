import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import {
  ProjectCreatedEvent,
  ProjectOnSaleEvent,
  ProjectPausedEvent,
  ProjectProgressRecordedEvent,
  ProjectSoldOutEvent,
} from '../../domain/events/project.events.js';

type ProjectEvent = ProjectCreatedEvent | ProjectOnSaleEvent | ProjectPausedEvent | ProjectSoldOutEvent | ProjectProgressRecordedEvent;

/** Logs project changes. Buyer notifications ("New construction photos") subscribe to the same events later. */
@EventsHandler(ProjectCreatedEvent, ProjectOnSaleEvent, ProjectPausedEvent, ProjectSoldOutEvent, ProjectProgressRecordedEvent)
export class ProjectAuditHandler implements IEventHandler<ProjectEvent> {
  private readonly logger = new Logger('Projects');

  handle(event: ProjectEvent) {
    this.logger.log(`${event.constructor.name} ${event.slug}${event instanceof ProjectProgressRecordedEvent ? ` ${event.pct}%` : ''}`);
  }
}
