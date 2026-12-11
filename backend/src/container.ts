import { SystemClock } from './domain/clock';

export interface Container {
  clock: SystemClock;
}

export function createContainer(): Container {
  const clock = new SystemClock();

  return {
    clock,
  };
}
