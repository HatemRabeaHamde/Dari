import { createHmac, timingSafeEqual } from 'node:crypto';

/** Cal.com signs the raw request body with HMAC-SHA256 (hex) in the X-Cal-Signature-256 header. */
export function isValidCalSignature(rawBody: Buffer, signature: string | undefined, secret: string): boolean {
  if (!signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const given = Buffer.from(signature, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
