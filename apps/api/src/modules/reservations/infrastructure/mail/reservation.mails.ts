import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';

export interface ReservationMailData {
  id: string;
  project: string;
  unit: string;
  priceEur: number;
  depositEur: number;
  advisorName: string | null;
  clientName: string | null;
  clientEmail: string | null;
  contactPhone: string;
  freeCancellationUntil: string;
}

const eur = (n: number) => `€${n.toLocaleString('en-IE')}`;

/** To the Dari team: a unit was reserved. Values are escaped by the html tag. */
@Injectable()
export class NewReservationMail implements Mailable<ReservationMailData> {
  render(r: ReservationMailData) {
    return {
      subject: `Reservation: ${r.project} · ${r.unit}${r.clientName ? ` by ${r.clientName}` : ''}`,
      html: html`
        <h2>Unit reserved</h2>
        <p>
          <strong>Unit:</strong> ${r.project} · ${r.unit} (${eur(r.priceEur)})<br />
          <strong>Deposit due:</strong> ${eur(r.depositEur)}<br />
          <strong>Client:</strong> ${r.clientName ?? '—'} · ${r.clientEmail ?? '—'}<br />
          <strong>WhatsApp:</strong> ${r.contactPhone}<br />
          <strong>Advisor:</strong> ${r.advisorName ?? 'not assigned'}
        </p>
        <p>Contact the client on WhatsApp within 2 hours with the payment details. The unit stays reserved until the
        reservation is cancelled. Reservation ${r.id}.</p>
      `,
    };
  }
}

/** To the client: the unit is held, and what happens next (Figma 2.5). */
@Injectable()
export class UnitReservedMail implements Mailable<ReservationMailData> {
  render(r: ReservationMailData) {
    const who = r.advisorName ?? 'Your Dari advisor';
    return {
      subject: `Unit ${r.unit} is reserved for you`,
      html: html`
        <h2>Unit ${r.unit} is reserved for you.</h2>
        <p><strong>${r.project}</strong> · ${eur(r.priceEur)}</p>
        <p>${who} will contact you on WhatsApp (${r.contactPhone}) within 2 hours to confirm the details and send the payment
        instructions for your ${eur(r.depositEur)} deposit. We confirm your deposit within 72 hours of receiving it.</p>
        <p>Nothing to pay now. You can cancel for free until ${r.freeCancellationUntil}; your deposit is refunded in full.</p>
      `,
    };
  }
}
