import { DomainError } from './domain-error.js';

/** A price in whole euros, shared by listings and off-plan units. Prices are set in EUR; MAD is only ever an estimate. */
export class Price {
  private constructor(readonly eur: number) {}

  static eur(amount: number): Price {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new DomainError('invalid_price', 'The price must be a whole number of euros above zero.');
    }
    return new Price(amount);
  }

  equals(other: Price) {
    return this.eur === other.eur;
  }
}
