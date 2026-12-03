# ADR-019: Sign-in with Firebase Authentication

- Date: 2026-12-03
- Status: accepted (Jackkie chose Firebase on 2026-12-03, after comparing it with Google-only sign-in, Supabase Auth and building login ourselves). The behaviour around accounts (sign-up, what happens to the demo user's data, and so on) is decided in the accounts interview and recorded in open-questions.md.

## Context
Until now v1 had one demo user (Q-09): `CurrentUser` in `apps/api/src/shared/api/current-user.decorator.ts` always returns `DEMO_USER_ID`. Every use case already takes a `userId`, so real users only have to change how that id is found.

QCoins (DP-72..DP-79) need a real login: "no login = no QCoins" (DP-79). Jackkie wants email and password, and he named three risks that a plain email/password form without email would leave open:
- people signing up with addresses that are not theirs (spam accounts),
- password guessing (brute force),
- no way back in after a forgotten password.

Handling these ourselves needs an email sender (Resend's free plan needs our own domain, about $10 a year), code for verification and reset links, password hashing and rate limits: security-critical code that we would have to get right.

Identity is a generic subdomain (`subdomains.md`): it gives no advantage to build it ourselves.

## Decision
- Use **Firebase Authentication** with **email and password**. Firebase stores the passwords, sends the verification and password-reset emails from its own domain, and slows down repeated wrong passwords.
- The apps sign in with the Firebase JavaScript SDK, which runs in Expo Go (ADR-012). The app sends the Firebase ID token with every API request (`Authorization: Bearer <token>`).
- The API checks the token with `firebase-admin` (signature, expiry, project) in a Nest guard in `apps/api`. Nothing about Firebase reaches `packages/`: the domain and the use cases still only see our own `userId`.
- Our user id is ours, not Firebase's: the API keeps a mapping from the Firebase user id to our `userId`. Changing provider later then means changing the mapping, not every table.
- We only use the Authentication part of Firebase. Cards, practice data and QCoins stay in our PostgreSQL.
- "Sign in with Google" can be added later as a second sign-in method in the same Firebase project. It needs a development build, which Expo Go cannot do.

## Options considered
- **Firebase Authentication (chosen).** Free for our size, needs no domain, and covers verification, password reset and brute-force protection. It runs in Expo Go. Cons: the accounts live in Google's service; moving away later means every user resets their password once.
- **Google sign-in only.** Free, with no passwords and no emails at all. Cons: native Google sign-in needs a development build. On an iPhone without a paid Apple account, that build must be reinstalled from Xcode every 7 days. Users without a Google account are left out.
- **Supabase Auth.** Free, with email and password. Cons: its built-in email sender allows only a few emails per hour, so real use needs our own SMTP (Resend and a domain) anyway.
- **Build it ourselves** (bcrypt or argon2, verification codes, reset links, rate limits, Resend). Full control and no vendor. Cons: about $10 a year for a domain, the most code, and the code is security-critical.

## Consequences
- `CurrentUser` changes from "always the demo user" to "the user of the checked token". Every use case and controller stays as it is.
- A new Nest module in `apps/api` for identity: the token guard, the Firebase-to-`userId` mapping, and the Firebase Admin credentials (a service-account key kept out of git).
- `apps/mobile` gets sign-up, sign-in, verify-email and forgot-password screens built on the Firebase SDK, and sends the token on every call. Older app builds without a token stop working once the API requires one; how and when that switch happens is part of the plan.
- `firebase-admin` is pinned to v13: v14 needs Node 22, and the API runs on Node 20 (2026-12-03). Moving to Node 22 later allows v14.
- Until slice 8e the API runs with `AUTH_MODE=demo` (every request is the demo user); `AUTH_MODE=firebase` turns sign-in on. Routes marked `@Public()` (the health check) need no sign-in.
- The Firebase free-plan limits (active users, emails per day) must be checked when the project is set up; ours is a handful of users.
- The offline app (`apps/offline`) has no server and no sign-in, so by DP-79 it has no QCoins. This ADR does not change it.
- If the app is ever published on the App Store with Google sign-in, Apple's rules also require Sign in with Apple, which needs a paid Apple developer account. Email and password alone do not trigger that rule.
