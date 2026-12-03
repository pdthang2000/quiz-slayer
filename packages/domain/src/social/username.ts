import { InvalidUsername } from './errors';

/**
 * SOC-04: a unique public name, Instagram-like.
 *   minh_hsk ✓ · Minh_HSK → minh_hsk · minh hsk ✗ · mình ✗ · ab ✗ · .minh ✗ · min..h ✗
 * Stored lower case, so @Minh and @minh are the same name. Uniqueness is checked against the
 * other profiles when it is saved (UsernameTaken).
 */
export class Username {
  static readonly MIN = 3;
  static readonly MAX = 30;

  private constructor(readonly value: string) {}

  static create(input: string): Username {
    const value = input.trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9._]*$/.test(value))
      throw new InvalidUsername(input, 'characters');
    if (value.length < Username.MIN || value.length > Username.MAX)
      throw new InvalidUsername(input, 'length');
    if (value.startsWith('.') || value.endsWith('.') || value.includes('..'))
      throw new InvalidUsername(input, 'dots');
    return new Username(value);
  }

  equals(other: Username): boolean {
    return this.value === other.value;
  }
}
