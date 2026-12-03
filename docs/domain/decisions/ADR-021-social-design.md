# ADR-021: Social design: profiles, follows, activity, and reading streaks

- Date: 2026-12-03
- Status: accepted (technical design by Claude Code; accepted by Jackkie 2026-12-03). The rules are SOC-01..SOC-12 in `contexts/social.md`, all confirmed.

## Context
Users get a unique username, follow each other one way, and see each other's streaks in a feed and on profiles (SOC-01..SOC-11). The streaks belong to Daily Practice (DP-19, DP-69, DP-73); Social must show them without owning or changing them. Sign-in comes from Identity (ADR-019), which gives our own `userId`.

## Decision

### A new context: Social
`packages/domain/src/social/`, `packages/application/src/social/`, `apps/api/src/social/`. It depends on Identity only through the `userId`, and on Daily Practice only through a public query (below).

### Aggregates
| Aggregate | Identity | Holds | Rules |
|---|---|---|---|
| `Profile` | `userId` | `Username`, `activitySeenAt`, version | SOC-03, SOC-04 (`changeUsername`), SOC-07 (the 🔔 dot) |
| `Follow` | (follower, followed) | `followedAt` | SOC-01, SOC-02 (`follow` at once, no approval), SOC-09 (`unfollow`), SOC-02 (`removeFollower` = the followed user ends it) |
| `ActivityItem` | id | the receiver, "followed you", the follower, the time | SOC-07 |

- `Username` is a value object (SOC-04): it checks the characters, the length and the dots, and stores lower case. **Uniqueness** is checked before saving and guarded by a unique index on `profiles.username`; a lost race maps to `UsernameTaken` (W13).
- You cannot follow yourself or a user without a profile. Following twice changes nothing.
- `follow` raises `UserFollowed`; an outbox handler creates the `ActivityItem` (one command, one aggregate). Unfollow and remove raise nothing visible (SOC-09).
- The dot: there is an item newer than `profile.activitySeenAt`. Opening Activity calls `markActivitySeen`.

### Reading streaks: a public Daily Practice query
Social never reads Daily Practice tables. Daily Practice offers a public query in `packages/application/src/daily-practice/`:
```
streakSummaries(userIds) → for each user: overall { current, best, frozen }, tracks [{ name, current, frozen }] (active tracks only, SOC-11)
```
It uses the same counted days as Today (ADR-020: finished ∪ unfrozen), so the feed, the profile and the user's own Today never disagree.
- **Feed** (SOC-05, SOC-06): the users I follow → `streakSummaries` → username + current overall streak, 🧊 when frozen, sorted by length, highest first.
- **Profile** (SOC-10, SOC-11): one user → overall current + Best on top, then active tracks with their current streak.
- **My lists** (SOC-08): followers and following with counts, only for the owner (the API checks that the requester is the owner).
- **Search** (SOC-03): username prefix, at most 20 results.

### Whose "today"?
A streak depends on the day (DP-05). For another user's streak we use **that user's** last known timezone (the timezone of their latest session), so Minh's streak looks the same to everyone and matches his own Today screen. If he has no session yet, his streak is 0 anyway. Confirmed by Jackkie: SOC-12 (Q-59).

## Options considered
- **Social reads Daily Practice tables directly.** Fewer lines, but it breaks the context rule ("never through each other's tables") and duplicates the streak logic.
- **A streak copy inside Social, updated by events.** Fast feeds, but a second source of truth, and frozen or unfrozen days would need more events. Not worth it for a handful of users. A cache can come later without changing the model.
- **The follow list inside `Profile`.** One aggregate fewer, but every follow would lock the followed user's profile, and the list grows without bound.
- **The viewer's timezone for others' streaks.** Simpler, but Minh's streak could show 0 to Jackkie while Minh's own screen shows 🔥45 (late evening, different timezones).

## Consequences
- New tables: `profiles` (unique `username`), `follows` (primary key follower + followed, index on followed), `activity_items`. The migration only adds tables.
- Identity's `GET /me` tells the app whether a username is still needed (SOC-04: picked before the app opens).
- `streakSummaries` costs one query of finished and unfrozen days for N users. That is fine for a handful of users; past that, a cache.
- Usernames are personal data shown to others; emails never leave Identity (SOC-03).
