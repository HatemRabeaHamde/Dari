import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';
import type { Lead } from '../../../../generated/prisma/client.js';

const LABEL: Record<string, string> = {
  contact: 'Contact message',
  sell_request: 'Property to sell',
  quote_request: 'Quote request',
  partner_application: 'Partner application',
  alert: 'New-homes alert signup',
};

/** To the Dari team: someone filled in a form on the site. Values are escaped by the html tag. */
@Injectable()
export class NewLeadMail implements Mailable<Lead> {
  render(lead: Lead) {
    const payload = lead.payload && typeof lead.payload === 'object' ? Object.entries(lead.payload as Record<string, unknown>) : [];
    return {
      subject: `New ${(LABEL[lead.kind] ?? lead.kind).toLowerCase()}${lead.name ? ` from ${lead.name}` : ''}`,
      html: html`
        <h2>${LABEL[lead.kind] ?? lead.kind}</h2>
        <p>
          <strong>Name:</strong> ${lead.name ?? '—'}<br />
          <strong>WhatsApp:</strong> ${lead.phone ?? '—'}<br />
          <strong>Email:</strong> ${lead.email ?? '—'}<br />
          <strong>From:</strong> ${lead.source ?? 'site'}
        </p>
        ${lead.message ? html`<p><strong>Message:</strong><br />${lead.message}</p>` : ''}
        ${payload.length
          ? html`<p><strong>Details:</strong></p><ul>${payload.map(([k, v]) => html`<li>${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}</li>`)}</ul>`
          : ''}
        <p>Reply on WhatsApp within 2 hours. Lead ${lead.id}.</p>
      `,
    };
  }
}
