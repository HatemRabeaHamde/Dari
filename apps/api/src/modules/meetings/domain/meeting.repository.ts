import type { Meeting } from './meeting.js';

export abstract class MeetingRepository {
  abstract findByCalUid(calUid: string): Promise<Meeting | null>;
  abstract save(meeting: Meeting): Promise<void>;
}
