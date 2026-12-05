import type { UserId } from '@quizslayer/domain/daily-practice/ids';

/**
 * DP-79: QCoins need a real login. Port to Identity's public `HasAccount`; the demo user
 * (`AUTH_MODE=demo`) has no account, so it earns nothing.
 */
export interface AccountCheck {
  hasAccount(userId: UserId): Promise<boolean>;
}
