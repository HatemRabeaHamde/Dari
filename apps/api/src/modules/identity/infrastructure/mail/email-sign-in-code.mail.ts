import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';

const copy = {
  en: {
    subject: 'Your Dari sign-in code',
    title: 'Sign in to Dari',
    intro: 'Enter this code on the Dari website to sign in.',
    expiry: 'This code expires in 10 minutes. Keep it private.',
    ignore: 'If you didn’t request this code, you can ignore this email.',
  },
  fr: {
    subject: 'Votre code de connexion Dari',
    title: 'Connectez-vous à Dari',
    intro: 'Saisissez ce code sur le site Dari pour vous connecter.',
    expiry: 'Ce code expire dans 10 minutes. Gardez-le confidentiel.',
    ignore: 'Si vous n’avez pas demandé ce code, ignorez cet e-mail.',
  },
};

@Injectable()
export class EmailSignInCodeMail implements Mailable<{ code: string; locale?: string }> {
  render({ code, locale }: { code: string; locale?: string }) {
    const t = locale === 'fr' ? copy.fr : copy.en;
    return {
      subject: t.subject,
      text: `${t.title}\n\n${t.intro}\n\n${code}\n\n${t.expiry}\n${t.ignore}`,
      html: html`
        <div style="margin:0;background:#faf7f1;padding:28px 12px;color:#062244;font-family:Arial,sans-serif">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;margin:0 auto;background:#fff;border:1px solid #dbd4c7;border-radius:20px">
            <tr><td align="center" bgcolor="#062244" style="border-radius:19px 19px 0 0;padding:16px;color:#edcc8c;font:700 30px Georgia,serif;letter-spacing:5px">
              <img src="https://dariestate.com/home/logo-light.png" width="122" height="75" alt="DARI" style="display:block;margin:0 auto;border:0;color:#edcc8c">
            </td></tr>
            <tr><td align="center" style="padding:32px 22px">
              <h1 style="margin:0;color:#062244;font:32px Georgia,serif">${t.title}</h1>
              <p style="margin:14px 0 22px;line-height:1.5;color:#6b6458">${t.intro}</p>
              <div dir="ltr" style="display:inline-block;padding:15px 16px;background:#faf7f1;border:1px solid #edcc8c;border-radius:12px;color:#062244;font:bold 30px 'Courier New',monospace;letter-spacing:5px">${code}</div>
              <p style="margin:20px 0 0;line-height:1.5;color:#6b6458">${t.expiry}</p>
              <p style="margin:14px 0 0;font-size:13px;line-height:1.5;color:#6b6458">${t.ignore}</p>
            </td></tr>
          </table>
        </div>`,
    };
  }
}
