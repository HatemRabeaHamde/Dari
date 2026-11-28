import type { BookableListing, Viewing } from './viewing.js';

/** save() hit the "one open viewing per client and home" index: someone else saved first (double click, retry). */
export class OpenViewingExistsError extends Error {
  constructor() {
    super('An open viewing already exists for this client and home');
  }
}

/** Port owned by the domain; the abstract class is also the Nest injection token. */
export abstract class ViewingRepository {
  /** Throws OpenViewingExistsError when a concurrent request already opened one. */
  abstract save(viewing: Viewing): Promise<void>;
  abstract findById(id: string): Promise<Viewing | null>;
  /** The client's requested or confirmed viewing of this home, if any. */
  abstract findOpen(clientId: string, propertyId: string): Promise<Viewing | null>;
}

/** Reads listings for booking without reaching into the properties module's repository. */
export abstract class ListingLookup {
  abstract findByRef(ref: string): Promise<BookableListing | null>;
}
