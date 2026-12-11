/** Abstraction for reading the current time so time-dependent business rules stay deterministic in tests. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
