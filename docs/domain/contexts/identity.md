# Identity

Generic subdomain (`subdomains.md`): sign-up, sign-in and who the current user is. Built on Firebase Authentication (ADR-019). The other contexts only see our own `userId`.

## Rules
- **ID-01** `confirmed` — Sign-in is required: without an account the app shows only "Sign in" and "Sign up". There is no guest mode. (Q-44 (a), Jackkie, 2026-12-03)
```
Friend installs the app → Sign in / Sign up only → after sign-up: an empty app, with QCoins (DP-79)
```
- **ID-02** `confirmed` — When the Firebase feature is finished, all data that exists today (the demo user's cards, tags, tracks, sessions, notes) becomes Jackkie's account. Until then the demo user stays as it is. (Q-43 (a), Jackkie, 2026-12-03)
```
Today: user 00000000-…-0001 (demo) owns ~800 cards
After: Jackkie signs in with his email → the same userId → the same ~800 cards
```

- **ID-03** `confirmed` — Sign-up is by invitation: only an email on Jackkie's invite list gets in. Any other email can create a Firebase login, but the API refuses it and nothing is stored for it. Opening sign-up to anyone later only removes this check. (Q-45 (b), Jackkie, 2026-12-03)
```
friend@gmail.com on the list → account, empty app
random@mail.com not on the list → "This email is not invited."
```
Technical (decided by Claude, 2026-12-03): the invite list is a database table, not a constant, so friends' email addresses never go into git, and adding a friend needs no deploy.
- **ID-04** `confirmed` — The email must be verified before the app opens: after sign-up the user sees a "check your inbox" screen until the link in the email is clicked. The API refuses a token whose email is not verified. Without this, a stranger could take an invited friend's email first (ID-03). (Q-47 (a), Jackkie, 2026-12-03)
```
Sign up friend@gmail.com → "Check your inbox: we sent a link to friend@gmail.com" [Resend] [I've verified]
→ link clicked → the app opens
```

## Texts (Q-46, Jackkie, 2026-12-03: all accepted)
| # | Where | Text |
|---|---|---|
| W1 | Start screen buttons | "Sign in" · "Sign up" |
| W2 | Fields | "Email" · "Password" |
| W3 | Link | "Forgot password?" |
| W4 | Reset sent | "We sent a reset link to minh@gmail.com." |
| W5 | Wrong email or password | "Email or password is wrong." |
| W6 | Too many tries | "Too many tries. Try again in a few minutes." |
| W7 | Not invited (ID-03) | "This email is not invited." |
| W8 | Verify screen (ID-04) | "Check your inbox: we sent a link to minh@gmail.com" · "Resend" · "I've verified" |
| W9 | "I've verified" tapped too early | "Not verified yet. Open the link in the email first." |
| W10 | Settings | "Sign out" |

## Open
Q-45 and later in `open-questions.md`.
