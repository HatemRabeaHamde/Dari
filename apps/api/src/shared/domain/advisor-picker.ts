/**
 * Port: which Dari advisor follows a new client request (a viewing or a reservation).
 * Shared kernel, because both modules assign from the same team and the same workload.
 */
export abstract class AdvisorPicker {
  /** A named staff member with the least open work, or null when there is none. */
  abstract pick(): Promise<string | null>;
}
