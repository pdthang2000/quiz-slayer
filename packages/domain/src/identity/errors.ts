/** Base for every Identity rule violation. The api/ layer maps these to HTTP. */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Not an email address (the sign-in provider sent something else). */
export class InvalidEmail extends DomainError {
  readonly code = 'InvalidEmail';
  constructor(readonly input: string) {
    super(`"${input}" is not an email address`);
  }
}

/** ID-03: only an email on the invite list gets in. */
export class EmailNotInvited extends DomainError {
  readonly code = 'EmailNotInvited';
  constructor(readonly email: string) {
    super(`${email} is not invited`);
  }
}

/** ID-04: the email must be verified before the app opens. */
export class EmailNotVerified extends DomainError {
  readonly code = 'EmailNotVerified';
  constructor(readonly email: string) {
    super(`${email} is not verified yet`);
  }
}

/** Two first requests of one account at the same moment: the later insert finds the user there. */
export class UserExists extends DomainError {
  readonly code = 'UserExists';
  constructor() {
    super('The user was just created by another request');
  }
}
