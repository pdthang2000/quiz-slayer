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

- **ID-03** `confirmed` — **Changed 2026-12-05 (Jackkie): sign-up is open.** Anyone who has the app can sign up; once the email is verified (ID-04) they get their own empty account. There is no invite list any more. Built in slice 8f. (Was, from Q-45 (b), 2026-12-03: sign-up by invitation only.)
```
random@mail.com signs up → verifies the email → choose a username → an empty app
demonvng's account → the demo user's data (ID-02, linked once in slice 8e)
```
- **ID-04** `confirmed` — The email must be verified before the app opens: after sign-up the user sees a "check your inbox" screen until the link in the email is clicked. The API refuses a token whose email is not verified. Without this, a stranger could take an invited friend's email first (ID-03). (Q-47 (a), Jackkie, 2026-12-03)
```
Sign up friend@gmail.com → "Check your inbox: we sent a link to friend@gmail.com" [Resend] [I've verified]
→ link clicked → the app opens
```
- **ID-05** `confirmed` — A user who cannot go on can always sign out: the "Check your inbox" screen (W8) shows "Sign out" (W10) (so did the not-invited screen, W7, until slice 8f removed it); so does the start error screen ("Try again") when the API cannot be reached or refuses the sign-in (Claude, 2026-12-05, from this rule's first sentence), which goes back to Sign in / Sign up. Resend shows W8's text again, with no extra message. (Q-64, Jackkie, 2026-12-05)
```
Sign up minh@gmial.com (typo) → "Check your inbox: we sent a link to minh@gmial.com" [Resend] [I've verified] [Sign out]
→ Sign out → Sign up minh@gmail.com
```
- **ID-06** `confirmed` — Sign up asks for the password once, with a show/hide switch (W30, the words "Show" / "Hide", Q-66); there is no "Confirm password" field. A typo is fixed with "Forgot password?". (Q-65, Jackkie, 2026-12-05)
- **ID-07** `confirmed` — The Sign in screen remembers the emails that signed in on this phone: under the email field it lists them, newest first, at most 3. Tap one to fill it in; "×" removes it from the phone (W34). An email is saved only after a successful sign-in, and only on the phone, never on the server. Typing narrows the list to the emails that start with the typed text. (Q-68, Jackkie, 2026-12-05; the 3, the order and the narrowing are Claude's proposal Jackkie picked)
```
Signed in as demonvng@gmail.com, later as billjackkie1807@gmail.com, then signed out
Sign in → Email [        ]
            billjackkie1807@gmail.com  ×
            demonvng@gmail.com         ×
type "de" → only demonvng@gmail.com · tap it → the field holds it, the list hides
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
| W7 | Not invited (ID-03). **Removed in slice 8f**: sign-up is open | ~~"This email is not invited."~~ |
| W8 | Verify screen (ID-04) | "Check your inbox: we sent a link to minh@gmail.com" · "Resend" · "I've verified" |
| W9 | "I've verified" tapped too early | "Not verified yet. Open the link in the email first." |
| W10 | Settings | "Sign out" |
| W25 | Sign up: the email already has an account (Q-62) | "This email already has an account. Sign in instead." |
| W26 | Sign up: password under 6 characters, Firebase's minimum (Q-62) | "Use at least 6 characters." |
| W27 | Not an email (Q-62) | "Enter a valid email." |
| W28 | Forgot password screen title (Q-63) | "Reset password" |
| W29 | Forgot password button (Q-63) | "Send reset link" (then W4) |
| W30 | Password field, show / hide the password (Q-66, ID-06) | "Show" · "Hide" |
| W31 | Sign in screen, under the form (Q-66) | "No account? Sign up" ("Sign up" is the link) |
| W32 | Sign up screen, under the form (Q-66) | "Have an account? Sign in" ("Sign in" is the link) |
| W33 | Forgot password, after W4 (Jackkie, 2026-12-05, on the iPhone) | a "Sign in" button that goes back to the Sign in screen |
| W34 | Remembered email, the "×" (ID-07; read out by VoiceOver) | "Remove demonvng@gmail.com" |

## Open
Q-45 and later in `open-questions.md`.
