/**
 * Thrown by aggregates when a business rule is broken (e.g. a lead with no way to contact the person).
 * The domain layer knows nothing about HTTP; DomainErrorFilter turns this into a 422.
 */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
