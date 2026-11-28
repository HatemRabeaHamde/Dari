export class PropertyCreatedEvent {
  constructor(readonly propertyId: string, readonly ref: string) {}
}
export class PropertyPublishedEvent {
  constructor(readonly propertyId: string, readonly ref: string) {}
}
export class PropertyPausedEvent {
  constructor(readonly propertyId: string, readonly ref: string) {}
}
export class PropertySoldEvent {
  constructor(readonly propertyId: string, readonly ref: string) {}
}
/** Raised when the asking price changes. A price drop will feed the "Offers this month" section. */
export class PropertyPriceChangedEvent {
  constructor(readonly propertyId: string, readonly ref: string, readonly fromEur: number, readonly toEur: number) {}
}
