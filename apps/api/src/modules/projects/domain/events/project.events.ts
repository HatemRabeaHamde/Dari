export class ProjectCreatedEvent {
  constructor(readonly projectId: string, readonly slug: string) {}
}
export class ProjectOnSaleEvent {
  constructor(readonly projectId: string, readonly slug: string) {}
}
export class ProjectPausedEvent {
  constructor(readonly projectId: string, readonly slug: string) {}
}
export class ProjectSoldOutEvent {
  constructor(readonly projectId: string, readonly slug: string) {}
}
/** Buyers who reserved in this project get "New construction photos · …" in their updates. */
export class ProjectProgressRecordedEvent {
  constructor(readonly projectId: string, readonly slug: string, readonly pct: number, readonly note?: string) {}
}
