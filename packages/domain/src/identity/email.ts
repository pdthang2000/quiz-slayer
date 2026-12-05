import { InvalidEmail } from './errors';

/**
 * An email address as the sign-in provider gives it: trimmed and lower case, so
 * "Minh@Gmail.com " and "minh@gmail.com" are stored the same way.
 */
export class Email {
  private constructor(readonly value: string) {}

  static create(input: string): Email {
    const value = input.normalize('NFC').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+$/.test(value)) throw new InvalidEmail(input);
    return new Email(value);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }
}
