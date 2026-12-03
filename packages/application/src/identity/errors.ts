import { DomainError } from '@quizslayer/domain/identity/errors';

/** ID-01: no token, or one the provider does not accept. The app shows the sign-in screen. */
export class NotSignedIn extends DomainError {
  readonly code = 'NotSignedIn';
  constructor() {
    super('Not signed in');
  }
}
