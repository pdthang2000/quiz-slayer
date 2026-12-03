import { DomainError } from '@quizslayer/domain/social/errors';

/** Application-layer errors (they need a lookup). Mapped to HTTP in api/. */

/** SOC-04: changing a username before one was chosen. */
export class ProfileNotFound extends DomainError {
  readonly code = 'ProfileNotFound';
  constructor() {
    super('No username chosen yet');
  }
}
