export class LeadCreatedEvent {
  constructor(
    readonly leadId: string,
    readonly kind: string,
  ) {}
}

export class LeadStatusChangedEvent {
  constructor(
    readonly leadId: string,
    readonly from: string,
    readonly to: string,
  ) {}
}
