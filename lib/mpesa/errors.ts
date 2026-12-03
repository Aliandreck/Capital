/**
 * Thrown when a required M-Pesa environment variable is missing. A typed
 * error (instead of a bare string) lets callers distinguish configuration
 * mistakes from provider failures.
 */
export class MpesaConfigurationError extends Error {
  readonly variable: string;

  constructor(variable: string) {
    super(`Missing required M-Pesa environment variable: ${variable}`);
    this.name = "MpesaConfigurationError";
    this.variable = variable;
  }
}
