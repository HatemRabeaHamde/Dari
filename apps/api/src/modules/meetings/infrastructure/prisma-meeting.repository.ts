import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Meeting } from '../domain/meeting.js';
import { MeetingRepository } from '../domain/meeting.repository.js';

@Injectable()
export class PrismaMeetingRepository extends MeetingRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByCalUid(calUid: string) {
    const row = await this.prisma.meeting.findUnique({ where: { calUid } });
    if (!row) return null;
    return Meeting.restore({
      id: row.id,
      calUid: row.calUid,
      status: row.status,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      attendee: {
        name: row.attendeeName,
        email: row.attendeeEmail ?? undefined,
        phone: row.attendeePhone ?? undefined,
        timeZone: row.attendeeTimeZone ?? undefined,
      },
      topic: row.topic ?? undefined,
      propertyRef: row.propertyRef ?? undefined,
      cancelReason: row.cancelReason ?? undefined,
    });
  }

  async save(meeting: Meeting) {
    const { id, attendee, ...m } = meeting.toSnapshot();
    const data = {
      calUid: m.calUid,
      status: m.status,
      startsAt: m.startsAt,
      endsAt: m.endsAt,
      attendeeName: attendee.name,
      attendeeEmail: attendee.email ?? null,
      attendeePhone: attendee.phone ?? null,
      attendeeTimeZone: attendee.timeZone ?? null,
      topic: m.topic ?? null,
      propertyRef: m.propertyRef ?? null,
      cancelReason: m.cancelReason ?? null,
    };
    await this.prisma.meeting.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
}
