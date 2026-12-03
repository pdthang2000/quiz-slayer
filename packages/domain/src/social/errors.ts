/** Base for every Social rule violation. The api/ layer maps these to HTTP. */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export type InvalidUsernameReason = 'characters' | 'length' | 'dots';

/** SOC-04: W14 picks its text from `reason`. */
export class InvalidUsername extends DomainError {
  readonly code = 'InvalidUsername';
  constructor(
    readonly input: string,
    readonly reason: InvalidUsernameReason,
  ) {
    super(`"${input}" is not a valid username (${reason})`);
  }
}

/** SOC-03, SOC-04: another user has this username (W13). */
export class UsernameTaken extends DomainError {
  readonly code = 'UsernameTaken';
  constructor(readonly username: string) {
    super(`@${username} is taken`);
  }
}

/** SOC-04: the username is chosen once; after that it is changed. */
export class ProfileExists extends DomainError {
  readonly code = 'ProfileExists';
  constructor() {
    super('A username was already chosen');
  }
}

/** CONFLICT-01 style: the profile changed since the screen loaded it. */
export class ProfileChanged extends DomainError {
  readonly code = 'ProfileChanged';
  constructor() {
    super('The profile changed. Refresh.');
  }
}
