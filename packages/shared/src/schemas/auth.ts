import { z } from 'zod';

export const signInSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const authUserSchema = z.object({
  id: z.string().min(1),
  email: z.email().nullable(),
  name: z.string().nullable(),
  role: z.enum(['client', 'partner', 'staff']),
});
export type AuthUserDto = z.infer<typeof authUserSchema>;

export const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  expiresIn: z.number().int().positive(), // seconds
});
export type AuthSessionDto = z.infer<typeof authSessionSchema>;

// Contracts for the next identity phase. Transport and persistence are added with the routes.
export const requestWhatsAppCodeSchema = z.strictObject({
  phone: z.e164(),
});
export type RequestWhatsAppCodeDto = z.infer<typeof requestWhatsAppCodeSchema>;

export const whatsappChallengeSchema = z.strictObject({
  challengeId: z.uuid(),
  expiresIn: z.number().int().positive(),
});
export type WhatsAppChallengeDto = z.infer<typeof whatsappChallengeSchema>;

export const verifyWhatsAppCodeSchema = z.strictObject({
  challengeId: z.uuid(),
  code: z.string().regex(/^\d{6}$/),
});
export type VerifyWhatsAppCodeDto = z.infer<typeof verifyWhatsAppCodeSchema>;

export const socialProviderSchema = z.enum(['google', 'apple']);
export type SocialProviderDto = z.infer<typeof socialProviderSchema>;

export const acceptPartnerInviteSchema = z.strictObject({
  invitationToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/), // 32 random bytes encoded as base64url
});
export type AcceptPartnerInviteDto = z.infer<typeof acceptPartnerInviteSchema>;

export const requestEmailCodeSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email().max(200)),
  locale: z.enum(['en', 'fr', 'nl', 'de', 'ar', 'ary']).optional(),
});
export type RequestEmailCodeDto = z.infer<typeof requestEmailCodeSchema>;
export const emailChallengeSchema = whatsappChallengeSchema;
export const verifyEmailCodeSchema = verifyWhatsAppCodeSchema.extend({
  name: z.string().trim().min(2).max(100).optional(),
});
export type VerifyEmailCodeDto = z.infer<typeof verifyEmailCodeSchema>;
