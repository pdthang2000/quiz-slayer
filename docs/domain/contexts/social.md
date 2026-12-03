# Social

Each user is a simple social account. Users follow each other and see the streaks of the people they follow in a feed. This context reads streaks from Daily Practice (DP-19, DP-69) and never changes them. Context name "Social": draft.

## Events (ADR-021)
`UsernameChosen` (SOC-03), `UsernameChanged` (SOC-04). No listener yet.

## Rules
- **SOC-01** `confirmed` — Users **follow** each other, one way (not mutual friends): following someone shows their streak in your **feed**; they do not see yours unless they follow you back. (Q-49, Jackkie, 2026-12-03: "treat each user as a simple social account, we have follow feature, which display each other streak on each other feed")
```
Jackkie follows Minh  → Jackkie's feed: Minh 🔥12
Minh does not follow Jackkie → Minh's feed: (no Jackkie)
```
- **SOC-02** `confirmed` — A follow needs no approval: it starts at once. The followed user is told and can **remove** a follower. A private-account switch can come later. (Q-50 (a), Jackkie, 2026-12-03)
```
Lan taps Follow on Jackkie → Lan's feed: Jackkie 🔥33 at once · Jackkie: "Lan followed you"
Jackkie removes Lan → Jackkie leaves Lan's feed
```
- **SOC-03** `confirmed` — Each user has a **unique username**, like Instagram. Users find each other by username; emails are never shown to other users. The feed shows the username. Username rules: Q-52. (Q-51 (a), Jackkie, 2026-12-03)
```
Search "minh" → @minh_hsk [Follow] · feed: @minh_hsk 🔥12
```
- **SOC-04** `confirmed` — Username rules (Instagram-like): only `a–z`, `0–9`, `.` and `_`; stored in lowercase (`Minh_HSK` → `minh_hsk`, so `@Minh` and `@minh` are the same name); 3–30 characters; no `.` at the start or end and no `..`; unique. Picked after the email is verified (ID-04), before the app opens. It can be changed at any time; the old name is freed. No display name: the username is the only name shown. (Q-52, Jackkie, 2026-12-03)
```
minh_hsk ✓ · Minh_HSK → minh_hsk · minh hsk ✗ · mình ✗ · ab ✗ · .minh ✗ · min..h ✗
```
- **SOC-05** `confirmed` — The feed shows, for each user you follow, their username and their **current overall streak** (DP-19) only: no Best streak, no tracks. More is on the user's profile (SOC-10). (Q-53 (a), Jackkie, 2026-12-03: "a, only the current streak")
```
@minh_hsk 🔥45
@lan.toeic 🔥3
```
- **SOC-06** `confirmed` — Feed details: no "done today" mark; rows sorted by streak, highest first; a frozen streak (DP-73) shows as 🧊 with its length (sorted by that length), a broken one as 🔥0. (Q-54, Jackkie, 2026-12-03: all recommended)
```
@minh_hsk   🔥45
@tuan.ielts 🧊20
@lan.toeic  🔥3
```
- **SOC-07** `confirmed` — "@lan.toeic followed you" shows in an in-app **Activity** list (a 🔔 with a dot while something is unread). No push notification for now (backlog B-29). (Q-55, Jackkie, 2026-12-03)
- **SOC-08** `confirmed` — Your profile shows "2 followers · 1 following"; each opens a list: followers with [Remove] (SOC-02), following with [Unfollow]. **Only you** see your own lists; other users see only your username and streak (SOC-05). (Q-55, Jackkie, 2026-12-03)
```
Profile @jackkie 🔥33 · 2 followers → @lan.toeic [Remove] · @tuan.ielts [Remove] · 1 following → @minh_hsk [Unfollow]
```
- **SOC-09** `confirmed` — Unfollow at any time; the other user is not told. (Q-55 item 4 (a), Jackkie, 2026-12-03)
- **SOC-10** `confirmed` — Tapping a user opens their **profile**: at the top their overall streak and their Best streak (DP-19, DP-69), below it each of their tracks by name with its current streak. Track names (their tags) are visible here, unlike the feed (SOC-05). Who may open a profile, removed tracks, per-track Best: Q-57. (Q-56 (c), Jackkie, 2026-12-03)
```
@minh_hsk
  🔥45  ·  Best 60
  HSK4   🔥45
  TOEIC  🔥10
```
- **SOC-11** `confirmed` — Profile details: anyone who finds the username can open a profile (follows are public anyway, SOC-02); removed tracks (DP-15) are hidden; only the overall Best is shown, not a Best per track; a frozen track shows 🧊 with its length (as SOC-06). (Q-57, Jackkie, 2026-12-03: all recommended)
```
Lan (not a follower) opens @jackkie:
  🔥40  ·  Best 40
  HSK4   🔥40
  TOEIC  🧊12        (HSK3, removed, not shown)
```
- **SOC-12** `confirmed` — Another user's streak (feed, profile) is counted with **their** last known timezone (the one of their latest session), so everyone sees the same number as their own Today screen. (Q-59 (a), Jackkie, 2026-12-03)
```
Minh in Hanoi finishes Mon 23:30 → his Today 🔥45 → Jackkie's feed: @minh_hsk 🔥45
```

## Texts (Q-46, Jackkie, 2026-12-03: all accepted)
| # | Where | Text |
|---|---|---|
| W11 | Username screen title | "Choose a username" |
| W12 | Hint under the field | "a–z, 0–9, . and _ · 3 to 30 characters" |
| W13 | Taken | "This username is taken." |
| W14 | Bad characters / length / dots | "Use only a–z, 0–9, . and _" · "3 to 30 characters" · "No dot at the start or end, and no two dots in a row" |
| W19 | Drawer items | "Feed" · "Search" · "Activity" · "Profile" |
| W20 | Buttons | "Follow" · "Following" (already followed) · "Unfollow" · "Remove" |
| W21 | Activity row | "@lan.toeic followed you · 2h" |
| W22 | Profile counts | "2 followers · 1 following" |
| W23 | Empty feed | "No one here yet. Search for a username to follow." |
| W24 | Search, nothing found | "No user called @minh_hs" |

## Open
None for now.
