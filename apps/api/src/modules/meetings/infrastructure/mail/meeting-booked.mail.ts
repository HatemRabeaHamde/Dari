import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';
import type { Meeting } from '../../../../generated/prisma/client.js';

/** Shows the time in Morocco (where the team is) and in the client's own zone. */
const at = (d: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d);

@Injectable()
export class MeetingBookedMail implements Mailable<Meeting> {
  render(m: Meeting) {
    const clientZone = m.attendeeTimeZone ?? 'UTC';
    return {
      subject: `Video call booked: ${m.attendeeName}, ${at(m.startsAt, 'Africa/Casablanca')} (Morocco)`,
      html: html`
        <h2>New video call</h2>
        <p>
          <strong>When:</strong> ${at(m.startsAt, 'Africa/Casablanca')} Morocco time
          (${at(m.startsAt, clientZone)} for the client, ${clientZone})<br />
          <strong>Who:</strong> ${m.attendeeName}<br />
          <strong>WhatsApp:</strong> ${m.attendeePhone ?? '—'}<br />
          <strong>Email:</strong> ${m.attendeeEmail ?? '—'}<br />
          <strong>About:</strong> ${m.propertyRef ? `property ${m.propertyRef}` : m.topic ?? '—'}
        </p>
      `,
    };
  }
}
