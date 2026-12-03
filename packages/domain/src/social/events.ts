import type { UserId } from './ids';

/** SOC-03: a user picked their first username. */
export type UsernameChosen = {
  readonly type: 'UsernameChosen';
  readonly userId: UserId;
  readonly username: string;
};

/** SOC-04: a username changed; the old one is free again. */
export type UsernameChanged = {
  readonly type: 'UsernameChanged';
  readonly userId: UserId;
  readonly from: string;
  readonly to: string;
};

export type ProfileEvent = UsernameChosen | UsernameChanged;
