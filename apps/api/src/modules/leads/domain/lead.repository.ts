import type { Lead } from './lead.js';

/**
 * Port owned by the domain. The abstract class doubles as the Nest injection token;
 * the Prisma adapter in infrastructure/ provides the implementation.
 */
export abstract class LeadRepository {
  abstract save(lead: Lead): Promise<void>;
  abstract findById(id: string): Promise<Lead | null>;
}
