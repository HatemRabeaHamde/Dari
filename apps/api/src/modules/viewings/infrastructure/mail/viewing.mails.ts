import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';

export interface ViewingMailData {
  id: string;
  ref: string;
  title: string;
  advisorName: string | null;
  clientName: string | null;
  clientEmail: string | null;
  contactPhone: string;
  note: string | null;
}

/** To the Dari team: a client booked a viewing. Values are escaped by the html tag. */
@Injectable()
export class NewViewingMail implements Mailable<ViewingMailData> {
  render(v: ViewingMailData) {
    return {
      subject: `Viewing requested: ${v.ref}${v.clientName ? ` by ${v.clientName}` : ''}`,
      html: html`
        <h2>Video viewing requested</h2>
        <p>
          <strong>Home:</strong> ${v.title} (${v.ref})<br />
          <strong>Client:</strong> ${v.clientName ?? '—'} · ${v.clientEmail ?? '—'}<br />
          <strong>WhatsApp:</strong> ${v.contactPhone}<br />
          <strong>Advisor:</strong> ${v.advisorName ?? 'not assigned'}
        </p>
        ${v.note ? html`<p><strong>Note:</strong><br />${v.note}</p>` : ''}
        <p>Message the client on WhatsApp within 2 hours to set the time. Viewing ${v.id}.</p>
      `,
    };
  }
}

/** To the client: their request arrived, and what happens next (Figma 1.7). */
@Injectable()
export class ViewingRequestedMail implements Mailable<ViewingMailData> {
  render(v: ViewingMailData) {
    const who = v.advisorName ?? 'Your Dari advisor';
    return {
      subject: `Viewing booked: ${v.title}`,
      html: html`
        <h2>Viewing booked.</h2>
        <p>${who} will message you on WhatsApp (${v.contactPhone}) to set the time.</p>
        <p><strong>${v.title}</strong> · Ref. ${v.ref}</p>
        <ol>
          <li><strong>Today</strong>: ${who} confirms a time with you.</li>
          <li><strong>On the day</strong>: our team walks you through the home on video.</li>
          <li><strong>After the visit</strong>: ask anything. No pressure to decide.</li>
        </ol>
      `,
    };
  }
}
