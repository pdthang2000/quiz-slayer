import { UserId } from '@quizslayer/domain/identity/ids';
import type { UserRepository } from '@quizslayer/domain/identity/repositories';

/**
 * Identity's public question for other contexts: is this user id a real account?
 * DP-79: QCoins need a real login; the demo user (no account until ID-02) earns nothing.
 */
export class HasAccount {
  constructor(private readonly users: UserRepository) {}

  execute(input: { userId: string }): Promise<boolean> {
    return this.users.exists(UserId(input.userId));
  }
}
