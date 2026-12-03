import { AggregateRoot } from './aggregate-root';
import { ProfileChanged } from './errors';
import type { ProfileEvent } from './events';
import type { UserId } from './ids';
import type { Username } from './username';

export type ProfileSnapshot = {
  userId: UserId;
  username: Username;
  activitySeenAt: Date | null;
  version: number;
};

/**
 * A user's public side (SOC-03, SOC-10): their username, and since when they have seen their
 * Activity (SOC-07). One per user, created when the username is chosen.
 */
export class Profile extends AggregateRoot<ProfileEvent> {
  private constructor(
    readonly userId: UserId,
    private _username: Username,
    private _activitySeenAt: Date | null,
    readonly version: number,
  ) {
    super();
  }

  /** SOC-03, SOC-04: picked after the email is verified, before the app opens. */
  static choose(userId: UserId, username: Username): Profile {
    const profile = new Profile(userId, username, null, 0);
    profile.record({
      type: 'UsernameChosen',
      userId,
      username: username.value,
    });
    return profile;
  }

  /** Rebuilds a stored profile. Infrastructure mappers only. */
  static reconstitute(s: ProfileSnapshot): Profile {
    return new Profile(s.userId, s.username, s.activitySeenAt, s.version);
  }

  get username(): Username {
    return this._username;
  }

  get activitySeenAt(): Date | null {
    return this._activitySeenAt;
  }

  assertVersion(version: number): void {
    if (version !== this.version) throw new ProfileChanged();
  }

  /** SOC-04: any time; the old name is free again. The same name again changes nothing. */
  changeUsername(username: Username): void {
    if (username.equals(this._username)) return;
    const from = this._username.value;
    this._username = username;
    this.record({
      type: 'UsernameChanged',
      userId: this.userId,
      from,
      to: username.value,
    });
  }
}
