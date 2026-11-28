export class MeetingScheduledEvent {
  constructor(readonly meetingId: string, readonly startsAt: Date, readonly propertyRef?: string) {}
}
export class MeetingRescheduledEvent {
  constructor(readonly meetingId: string, readonly from: Date, readonly to: Date) {}
}
export class MeetingCancelledEvent {
  constructor(readonly meetingId: string, readonly reason?: string) {}
}
