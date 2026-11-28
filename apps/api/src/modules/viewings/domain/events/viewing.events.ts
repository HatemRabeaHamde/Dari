import type { ViewingStatus } from '@dari/shared';

/** A client asked to see a home. Triggers the team email and the client's confirmation. */
export class ViewingRequestedEvent {
  constructor(
    readonly viewingId: string,
    readonly clientId: string,
    readonly propertyId: string,
  ) {}
}

/** Staff moved a viewing along (confirmed a time, marked it done, cancelled it). */
export class ViewingStatusChangedEvent {
  constructor(
    readonly viewingId: string,
    readonly from: ViewingStatus,
    readonly to: ViewingStatus,
  ) {}
}
