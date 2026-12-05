# Daily Practice

Core subdomain. Rules are `confirmed` unless marked otherwise. Events, Commands and Aggregates follow ADR-013 (accepted 2026-11-04).

## Purpose
- `confirmed` Each day the user does a set of quizzes (X per day, 10 by default) loaded from stored questions of a test.
- `confirmed` Quiz types include question/answer and listening; the full list is open (Q-04).

## Events (ADR-013)
`DailySessionStarted` → `QuizAnswered` → ... → `DailySessionFinished` (DP-23)
`QuizAnswered` → `QuizProgress` applies DP-33 (through the outbox, B-10)
`TrackAdded` / `TrackRemoved` / `TrackSettingsChanged`
(Dropped: `MistakeRecorded`, `StreakExtended`, `StreakBroken`: Save as card is a user action and streaks are computed.)

## Commands (ADR-013)
- `addTrack(user, tagName)`, `removeTrack(track)`, `changeTrackSettings(track, kinds, dailySize)`
- `startDailySession(user, track)` (today in the phone's timezone; resumes today's, DP-22)
- `answerQuiz(session, quiz, choices)` (a whole quiz at once: one choice per question)
- `saveQuestionAsCard(session, question, edited front/back/tags?)` (DP-10, DP-40, DP-64 → Card Library `createCard`)
- `writeQuestionNote(session, question, text, version)` (DP-41..DP-51; built in 6f)

## Rules
- **DP-01** `confirmed` — One daily session per user, per track, per day (DP-05, DP-09).
- ~~DP-02~~ replaced by DP-17 (count quizzes; a group is never split).
- **DP-03** `confirmed` — A question is answered once; the answer can't change after it is submitted. (D-5)
- ~~DP-04~~ replaced by DP-08.

### Confirmed (2026-10-31)
- **DP-05** `confirmed` — A day is a calendar day in the phone's timezone. A session belongs to the day it was **started**, even if it is finished after midnight. (Q-01)
```
Start 23:55 Sat, finish 00:05 Sun → counts for Saturday
```
- **DP-06** `confirmed` — A missed day is gone: no making it up later, and the streak resets. (Q-03; a "streak freeze" is backlog B-14) **Changed 2026-12-02:** a gap of at most 2 missed days freezes the streak and can be unfrozen with QCoins (DP-72, DP-73); a longer gap still resets the streak.
```
Mon ✓  Tue —  Wed ✓  → streak 1 (restarted Wed); Tue can't be done on Wed
```
- **DP-07** `confirmed` — v1 answer type: multiple choice only. The question may be text, an image or audio. Fill in the blank, writing and speaking come later (backlog B-15). (Q-04)
- **DP-08** `confirmed` — Questions are picked from ones the user has not seen yet; questions answered wrong come back after 1, 3 and 7 days. (Q-05)
- **DP-09** `confirmed` — A user can follow several tracks at once (e.g. TOEIC and HSK). Each track has its own daily set and its own streak. Daily size per track and adding/removing tracks: open (Q-07a, Q-07b). (Q-07)
```
Home:  TOEIC 3/10 🔥5   ·   HSK 0/10 🔥2
```
- **DP-10** `confirmed` — A wrong answer shows a "Save as card" button; tapping it creates a Card (front = question, back = correct answer, tagged with the track's name). Nothing is saved automatically. For audio questions: open (Q-06a). (Q-06)
- **DP-11** `confirmed` — A track is one question tag (e.g. `#HSK3`): its pool is every question with that tag (QB-10). Narrowing ("must also have #grammar") and excluding ("must not have #mock") come later (backlog B-16). Studying two exams = two tracks (DP-09). (T-b)

- **DP-12** `confirmed` — Each track has its own settings: which kinds it includes (QB-06) and its daily size (default 10, allowed 1–50). (Q-02a, Q-07a)
```
Track #HSK3   Daily: [10]   Kinds: [✓] single [✓] single audio [✓] reading group [ ] audio group
```
- **DP-13** `confirmed` — Changing a track's settings applies from the next daily set; a set already started today stays as it is. (Q-02c)
- **DP-14** `confirmed` — If the settings leave fewer questions than the daily size, the set has what is there, with "Only 4 questions match your settings." (Q-02d)
- **DP-15** `confirmed` — Tracks can be added and removed anytime. Removing keeps the history; adding the same tag again continues it (the streak stays broken for the missed days, DP-06). (Q-07b)
- **DP-16** `confirmed` — "Save as card" (DP-10) is hidden for audio kinds until cards support audio (B-02). (Q-06a)

- **DP-17** `confirmed` — A daily set counts **quizzes**, not questions: a quiz is a single question or a whole group (one passage or audio + its questions). The daily size (DP-12) is always met exactly when enough quizzes match; a group is never split. (Q-02b)
```
Daily size 10 → Q1 Q2 G1(3 q) Q3 G2(4 q) Q4 Q5 Q6 Q7 Q8 = 10 quizzes, 15 questions
```
- **DP-18** `confirmed` — Progress counts quizzes ("4 / 10"); the result counts questions ("23 / 28 correct"). (Q-02b)

- **DP-19** `confirmed` — Two kinds of streak: each track has its own (DP-09), and there is one overall study streak: a day counts if at least one track's daily set was finished. (2026-11-02)
```
        Mon Tue Wed Thu
HSK3     ✓   ✓   —   ✓     → HSK3 🔥1
TOEIC    ✓   —   ✓   ✓     → TOEIC 🔥2
Overall  ✓   ✓   ✓   ✓     → 🔥4
```

### A day of practice (2026-11-03)
```
Home: HSK4 0/10 🔥5 → Start → quiz 1 → answer → ✓/✗ + correct answer + explanation → Next … → Done 23/28 · 🔥6
```
- **DP-20** `confirmed` — Right or wrong is shown right after each quiz, with the correct answer and the explanation if there is one. (D-1)
- **DP-21** `confirmed` — Quizzes are answered in order; no skipping. (D-2)
- **DP-22** `confirmed` — Leaving in the middle keeps the progress; the user continues where they stopped, the same day. (D-3)
- **DP-23** `confirmed` — A day's set is finished when every quiz is answered, whatever the score; only finished sets count for streaks (DP-19). (D-4)
- **DP-24** `confirmed` — No timer. (D-6)
- **DP-25** `confirmed` — Audio can be replayed any number of times. (D-7)
- **DP-26** `confirmed` — History: past days per track with their result; tapping a day shows the questions and the user's answers. (D-8)

### Picking and mistakes (2026-11-03)
- **DP-27** `confirmed` — A question counts as seen only when it was answered; shown but not answered doesn't count. (P-1)
- **DP-28** `confirmed` — When every quiz in the pool has been answered and no mistake is due, the pool starts over, oldest-answered first. (P-2)
- **DP-29** `confirmed` — A group counts as one quiz for mistakes too: if any of its questions is wrong, the whole group comes back. (P-4)
- **DP-30** `confirmed` — Today's set: mistakes that are due come first, at most half of the daily size; the rest are quizzes not seen yet (then DP-28). (P-5)
```
Daily size 10, 7 mistakes due → 5 mistakes (oldest due first) + 5 new
```
- **DP-31** `confirmed` — Today's set is chosen when the user taps Start, not at midnight. (P-6)
- **DP-32** `confirmed` — After a "Save as card" tap the button shows "Saved ✓"; it can't create a second card for that question in that session. (P-8)
- **DP-33** `confirmed` — Mistake schedule, counted from the day of each answer: wrong → comes back the next day; right on its comeback → in 3 days; right again → in 7 days; right again → retired. Wrong at any comeback → back to the next day. (P-3)
```
Mon 3 wrong → Tue 4 · right → Fri 7 · wrong → Sat 8 · right → Tue 11 · right → Tue 18 · right → retired
```
- **DP-34** `confirmed` — A mistake that is not due yet never fills a short day; it waits for its day. (2026-11-03)
- **DP-35** `confirmed` — When never-answered quizzes run out, extra due mistakes are used before already-seen quizzes (the half limit of DP-30 only keeps room for new ones while there are new ones). (2026-11-03)
- **DP-36** `confirmed` — "Half" rounds down: daily size 5 → at most 2 mistakes. (2026-11-03)
- **DP-37** `confirmed` — Progress is kept per user and quiz, not per track: a quiz in two tracks (e.g. tagged #HSK4 and #grammar) has one schedule. (2026-11-03)
- **DP-38** `confirmed` — A quiz that leaves every pool (tag removed, deleted, or its kind switched off in the track) keeps its progress, unused; it counts again if it comes back. (2026-11-03)
- **DP-39** `confirmed` — A quiz appears at most once per day across all tracks: a set skips quizzes already in today's other sets. If that leaves it short, it stays short (DP-14 message); quizzes are never reused the same day. (X-2, X-3)
```
Q7 tagged #HSK4 #grammar · 07:00 Track #HSK4 has Q7 · 07:10 Track #grammar skips Q7
```
- **DP-40** `confirmed` — "Save as card" (DP-10) appears only on single questions that make sense on their own: kind single, text only (no image, no audio, not part of a group). The card: front = the question and its choices, back = the correct answer and the explanation, tag = the track's tag. If the card would not fit (CARD-02: front over 500 or back over 3,000 characters), Save as card opens the card editor instead of saving at once (DP-64). (G-3, G-4, R-3) The note is added to the back too (DP-49).
```
Front: 我___学生。  A 是  B 在  C 有  D 去
Back:  是 — 是 = to be
Tag:   #HSK4
```

How a day's set is built (DP-30, DP-35, DP-28, DP-14):
```
0. Today's set exists → resume (DP-22)
1. Pool: the track's tag, allowed kinds, system + own, minus quizzes in today's other sets (DP-39)
2. Due mistakes, oldest due first, up to half (rounded down)
3. Never answered, random, up to the daily size
4. More due mistakes, if still short
5. Already seen and not waiting as a mistake, oldest answered first
6. Still short → what's there + "Only N quizzes match your settings"
7. Save the chosen quiz ids as today's set
```

### Settled at Checkpoint 6 (2026-11-04)
- **DP-53** `confirmed` — Changing a track's settings or removing it follows CONFLICT-01: the app sends the track's version; outdated → `TrackChanged`, nothing is written, the app shows the latest. Tracks show on Today in the order they were added. History lists every day with a set, today included, newest first. (G-13)
```
Phone A: size 10 → 20 ✓ · Phone B (shows 10) turns off "reading group" → "This track changed." shows size 20
```
- **DP-54** `confirmed` — A group is answered as one quiz: pick an answer for each of its questions, then Check; feedback shows for all of them (DP-20, DP-29). (G-7)
- **DP-55** `confirmed` — A track has at least one kind switched on; a new track has every kind on. (G-8)
- **DP-56** `confirmed` — If nothing matches a track at all, Start creates no set: "No quizzes match your settings." No set means no streak day. (G-9)
- **DP-57** `confirmed` — Adding a tag that is already an Active track does nothing; the existing track stays. (G-10)
- **DP-58** `confirmed` — Quizzes in a set keep the build order: due mistakes, new, more mistakes, seen. Not shuffled. (G-11)
- **DP-59** `confirmed` — A track is added by picking a question tag that has quizzes, shown with its quiz count ("#HSK4 · 41 quizzes"). (G-2)
- **DP-60** `confirmed` — Streaks show on Today: the overall streak at the top, each track's next to it. (G-5)
- **DP-61** `confirmed` — Quiz flow: tap a choice (one per question in a group), then Check; feedback stays until Next ("See result" after the last quiz); the result screen shows the score, then every quiz with the answers (the same screen for a History day, DP-26). Save as card is in the feedback and on the result list. Track settings: a −/+ stepper and kind checkboxes, one Save button; Remove asks first. (G-15)
- **DP-62** `confirmed` — Today is the first item of the drawer and the app opens on it (UI-09). (G-1)

### Streak while yesterday can still be finished (2026-11-06)
- **DP-65** `confirmed` — The streak shows the truth: while yesterday's set is not finished, the streak is 0. Finishing yesterday's set in time (DP-52) counts for yesterday, so the streak comes back. (R-6)
```
Tue 08:00  Sun and before ✓ (5 days), Mon 3/10 → 🔥0
Tue 20:00  finish Monday's set → 🔥6 (Mon counts)    · then Tuesday's set → 🔥7
```
- **DP-69** `confirmed` — **Best streak**: the longest run of consecutive finished days ever, the current run included; one per track and one overall; computed from finished days like the streak (nothing stored); a removed and re-added track keeps it (DP-15). Shown in each track's History header ("Best: 12 days") and as a small line under the overall streak on Today ("Best 21"). Hidden while it is 0; from 1 on it shows ("Best: 1 day", "Best 1"). (R-16, R-18)
```
#HSK4: ✓×12 · — · ✓×3 · today — → 🔥0 · Best: 12 days
```

### Notes (2026-11-04)
- **DP-41** `confirmed` — The user can write a **Note** on any question they answered, right or wrong: free text, e.g. why an answer is right or wrong. It is the user's own text; the **Explanation** is the author's. (N-11)
- **DP-42** `confirmed` — A note is private: only the user who wrote it sees it, also on System or public quizzes. (N-1)
- **DP-43** `confirmed` — One note per user and question, kept across days and tracks. When the question comes back, the same note shows and can be edited. (N-2)
```
Mon  我___学生。 wrong → note "是 joins two nouns, 在 is for places"
Thu  same question (mistake comeback) → answered → the same note shows, editable
```
- **DP-44** `confirmed` — In a group (reading or audio), each question has its own note. (N-3)
- **DP-45** `confirmed` — A note is shown and can be written only after the question is answered in that session: on the feedback screen, the result screen and a History day. Never before answering, so a note can't give the answer away on a comeback. (N-4, N-6)
- **DP-46** `confirmed` — A note is up to 1,000 characters (counted like CARD-02: code points after NFC), spaces trimmed at both ends. Saving an empty note removes it. (N-5)
- **DP-47** `confirmed` — A note is saved with a **Save** button; no autosave. (N-6)
- **DP-48** `confirmed` — History shows the latest note, not the note as it was that day. (N-7)
- **DP-49** `confirmed` — "Save as card" (DP-40) copies the note onto the card's back, below the explanation, if a note exists when Save as card is tapped. It is a copy: editing the note later doesn't change the card. If the back would be longer than 3,000 characters (CARD-02), the card editor opens instead (DP-64). (N-8, R-2)
```
Back:  是 — 是 = to be
       📝 是 joins two nouns, 在 is for places
```
- **DP-50** `confirmed` — Notes follow CONFLICT-01: saving a note sends what the screen showed; if the server has a newer note, nothing is written and the app shows the latest. (N-9)
```
Phone A saves "X" · Phone B, still showing the old note, saves "Y" → "This note changed." and shows "X"
```
- **DP-51** `confirmed` — A note stays when its question's content is fixed (e.g. a corrected answer key, QB-04). Deleting the question deletes its notes. (N-10)
- **DP-66** `confirmed` — No note yet: a link "📝 Add note" opens a text box with Save and Cancel. A note exists: its text with "Edit". While typing, a counter "120 / 1,000" is always shown; over the limit it turns red and Save is off. (R-8, R-10)
- **DP-67** `confirmed` — Leaving with a typed note not saved (Next, Close, Back) asks "Discard your note?" with Discard and Keep editing. (R-9)
- **DP-68** `confirmed` — Notes can still be edited on a closed set (DP-52) from History, and "Save as card" still works there; only its answers are locked. (R-11, R-20)

App texts for 6e.1 and 6f (R-15): "📝 Add note" · "Edit" · "Save" · "Cancel" · "Discard your note?" · "Discard" · "Keep editing" · "This note changed." · "A note is at most 1,000 characters" · "Finish yesterday's set · 3 / 10" · "Continue" · "This day is over." · editor title "Save as card" · "Best: 12 days" (History) · "Best 21" (Today).

### Finishing a set late (2026-11-04)
- **DP-52** `confirmed` — A started set can be finished until the end of the next day (phone's timezone, DP-05); it still counts for the day it was started. After that it can only be viewed: answered quizzes and their results, no more answers. Refines DP-05, DP-06, DP-22. Quizzes not answered yet in that set are not seen (DP-27), so the next day's set may pick one of them too. (G-17)
```
Mon 21:00 Start, answer 3 · Tue 20:00 answer the other 7 → Monday finished ✓, counts for Monday
Mon 21:00 Start, answer 3 · Wed 08:00 open Monday in History → view only, Monday stays unfinished
```
- **DP-63** `confirmed` — While yesterday's set can still be finished (DP-52), Today shows it under its track: "Finish yesterday's set · 3 / 10" with Continue. At most one such row per track; the day before yesterday never shows (it is closed); a day never started has no set, so nothing shows. A removed track's set is not shown (removed tracks are not on Today). (R-1, R-7)
```
Today (Tue)
  #HSK4  🔥0   Not started   [Start]
  ↳ Finish yesterday's set · 3 / 10   [Continue]
```
- **DP-64** `confirmed` — "Save as card" when the card fits: one tap saves it (DP-10). When it doesn't fit (front over 500 or back over 3,000, CARD-02): the card editor opens, filled in with the front, the back and the track's tag; all three can be changed; a counter turns red over the limit and Save stays off until the card fits. Save → the card is created and the button shows "Saved ✓" (DP-32). Cancel → nothing is saved, the button still reads "Save as card". After Save the app goes back to the quiz or result screen, where the button shows "Saved ✓"; no extra pop-up. The editor follows the same rules as any new card, so the tag may be removed. (R-2, R-3, R-4, R-5, R-13, R-14)
- **DP-70** `confirmed` — Under a question that can be saved as a card (DP-40) there are two buttons: **"Save as card"** saves at once (DP-64: when the card doesn't fit, it opens the card editor instead), and **"Edit, then save"** always opens the card editor (DP-64), filled in with the same front, back and tag, to change before saving. Both buttons turn into "Saved ✓" after a save (DP-32). (Jackkie, 2026-12-01; button words Q-30)
- **DP-71** `confirmed` — Answer feedback never relies on color alone (Jackkie is red-green color blind): the correct choice is marked "✓ Correct answer" and a wrong pick "✗ Your answer" (a right pick: "✓ Your answer"), besides the colors. Colors: light green for right, deep red for wrong, also differing in lightness. (Jackkie, 2026-12-01; row words Q-31)
```
Back   是 — (long explanation) …   🔴 3,400 / 3,000   [Save] off
```

### QCoins, Freeze and Unfreeze (2026-12-02..03)
QCoins are earned (a check-in gives X, the first finished set of the day gives Y, each further finished set gives I) and spent to unfreeze a frozen streak (price: DP-77).
X and Y are constants in `packages/domain`, the same in every app (Jackkie, 2026-12-02); changing one is a code change with its DP rule and test. So is U (DP-77).
Texts for QCoins (Q-46, Jackkie, 2026-12-03: all accepted): W15 frozen banner "Your streak is frozen. Unfreeze for 600 🪙" · "Unfreeze"; W16 "You need 600 🪙, you have 120"; W17 confirm "Spend 600 of your 720 🪙 to keep 🔥40?" · "Unfreeze" · "Cancel"; W18 price changed meanwhile (409) "The price changed. Check it again."
- **DP-72** `confirmed` — Only a gap of **at most 2 missed days in a row** freezes the streak and can be unfrozen. A gap of 3 or more days can't: the streak resets as in DP-06. (Jackkie, 2026-12-02)
```
Sun ✓  Mon —  Tue ✓            → gap of 1: frozen, can be unfrozen
Sun ✓  Mon —  Tue —  Wed ✓     → gap of 2: frozen, can be unfrozen
Sun ✓  Mon —  Tue —  Wed —     → gap of 3: can't; streak resets
```
- **DP-73** `confirmed` — A streak cut off by 1 or 2 missed days is **frozen** (DP-72). **Unfreeze** = pay QCoins (DP-77) and the streak continues; no quizzes are answered for the missed days, and they are still not finished days (DP-23). (Q-32, Jackkie, 2026-12-02; words Freeze / Unfreeze, Jackkie, same day)
```
Sun ✓ 🔥12 · Mon — → streak frozen · Tue: Unfreeze (pay) → Tue ✓ → 🔥13
```
- ~~DP-74~~ withdrawn (draft, never confirmed): "Z = 7 × (X + Y)" is replaced by DP-77.
- **DP-75** `confirmed` — X (check-in) and Y (finished set) are earned once a day: Y only for the **first** finished set of the day. More finished sets that day earn a smaller amount I (DP-76). (Jackkie, 2026-12-02; replaces "several tracks earn several Y", recorded earlier the same day)
```
Mon: HSK4 ✓ (first), TOEIC ✓ → X + Y + I
```
- **DP-81** `confirmed` — X = 5, Y = 10 "for now" (constants, may change later). With U = 150 (DP-77), one track: a normal day earns 15, so a 1-month streak's Unfreeze is 10 days of earnings. (Q-34, Jackkie, 2026-12-03)
- **DP-76** `confirmed` — I = 2: each finished set of the day **after the first** earns I. There is no streak bonus. (Jackkie, 2026-12-02: "still give I = 2 QCoins per additional streak per day"; replaces "I is earned both ways", recorded earlier the same day)
```
Mon: HSK4 ✓ (first), TOEIC ✓, IELTS ✓ → X + Y + 2 × I = 5 + 10 + 4 = 19
```
- **DP-77** `confirmed` — The price to unfreeze is **U × the length in months of the streak it saves, for each missed day** (DP-84), U = 150. A month is 30 days, **rounded up**: days 1–30 = 1 month, 31–60 = 2, so an Unfreeze is never free. Which streak counts: DP-78. (Jackkie, 2026-12-02: "the cost to make up will be equal to U x amount of months of that streak"; U = 150 and rounding up: Q-41)
```
20-day streak  → 1 month  → 150
45-day streak  → 2 months → 300
120-day streak → 4 months → 600
```
U = 150 was chosen so that one Unfreeze takes about a third of the QCoins the streak earned (one track: a month of streak earns ~450), "hurtful, but the user still has QCoins left".
- **DP-79** `confirmed` — QCoins need a real login (an account with email and password). **No login = no QCoins**: only the streak, and a missed day can't be recovered (DP-06 as before, no Freeze / Unfreeze). (Jackkie, 2026-12-02: "No login = no QCoins, only streak and no recover") With sign-in required (ID-01), this applies until accounts exist: the demo user has no QCoins.
- **DP-80** `confirmed` — The **check-in** (X) is the **first time the app is opened that day while signed in** (phone's timezone, DP-05), whether or not the user studies. Once per user per day. (Q-34 (a), Jackkie, 2026-12-03)
```
Signed in since Nov 1 · Dec 3: open 07:00 → +X · open 21:00 → nothing · finish HSK4 21:10 → +Y
```
- **DP-82** `confirmed` — A frozen streak can be unfrozen only until the **end of the day the user comes back** (the first day after the gap). After that day it is too late: the streak restarts from the day of return. (Q-33 (a), Jackkie, 2026-12-03)
```
HSK4 🔥40 · Mon — · Tue: back, finish set, don't pay → Thu: too late; streak = Tue, Wed, Thu = 3
Sun ✓ · Mon — · Tue — · Wed: open → "Unfreeze 🔥40 for 600?" (2 days × 300) only on Wed · Wed missed too → gap of 3 → gone (DP-72)
```
- **DP-83** `confirmed` — Finishing beats paying: a day whose set was started can still be finished the next day (DP-52, DP-65), so it only counts as **missed** once that next day ends unfinished. Only then does the streak freeze and DP-82's day of return start. A day never started is missed at its own end. (Q-48 (a), Jackkie, 2026-12-03)
```
Mon started 3/10 · Tue: 🔥0 + "Finish yesterday's set" (no Unfreeze) · Tue ends unfinished
→ Wed open: Mon missed → streak frozen → Unfreeze offered, only on Wed
```
- **DP-84** `confirmed` — A frozen streak on the user's own screens (Q-42, Jackkie, 2026-12-03: all recommended):
  - Today shows it as 🧊 with its length (like SOC-06), with a banner "Your streak is frozen. Unfreeze for 300 🪙 [Unfreeze]".
  - Not enough QCoins: the button is greyed out with "You need 300 🪙, you have 120".
  - Unfreeze asks first: "Spend 300 of your 420 🪙 to keep 🔥40?" [Unfreeze] [Cancel]. A payment can't be undone.
  - After an Unfreeze, History shows the missed days as 🧊, with no answers.
  - A gap of 2 days costs **two** prices: the price is per missed day (DP-77). Changed the same day from "one price for the gap": with one price, a second missed day would be free. (Jackkie, 2026-12-03)
  - The QCoin balance shows in the Today header (`🪙 420`).
  - If the day of return ends unpaid, the banner goes away and the streak quietly restarts from that day (DP-82); no message.
```
Wed (Mon, Tue missed; 40 days = 2 months → 300 per day × 2 = 600)
Today                         🪙 720
  🧊40   Best 40
  Your streak is frozen. Unfreeze for 600 🪙   [Unfreeze]
  HSK4 🧊40   [Start]
```
- **DP-85** `confirmed` — A set finished late (DP-52) earns its QCoins (Y or I, DP-75, DP-76) for **the day it belongs to** (the day it was started, DP-05), like its streak. So the next day's own set still earns its own Y. (Q-58 (a), Jackkie, 2026-12-03)
```
Fri 22:30 start TOEIC 4/10 · Sat 09:15 finish it → +10 for Friday · Sat 20:00 Saturday's set → +10 for Saturday
```
- **DP-78** `confirmed` — **One Unfreeze saves every frozen streak** of the user at once (each track's and the overall), for one price: U × the months of the **longest** frozen streak (DP-77). (Q-36 (a), Jackkie, 2026-12-02)
```
HSK4 🔥40 · TOEIC 🔥100 · Overall 🔥100; Mon missed on every track
  → one Unfreeze: 150 × 4 = 600; all three continue
Mon HSK4 ✓, only TOEIC missed (overall safe, DP-19)
  → TOEIC frozen; Unfreeze: 150 × 4 = 600
```
  The missed days paid for (DP-84) are the **distinct days missed by any frozen streak**. (Q-61 (a), Jackkie, 2026-12-05)
```
Overall 🔥100 missed Mon (HSK4 done Tue) · TOEIC 🔥100 missed Mon + Tue
  → missed days Mon, Tue = 2 → 2 × 600 = 1200
```

## Aggregates (ADR-013)
- **Track** (unique per user and tag name): kinds, daily size, Active/Removed. DP-11, DP-12, DP-15.
- **DailySession** (unique per user, track, day): snapshot of the quizzes, answers, saved-as-card questions. DP-01, DP-03, DP-05, DP-17, DP-18, DP-20..DP-23, DP-32, DP-40. `answerQuiz` touches only the session; progress reacts to `QuizAnswered`.
- **QuizProgress** (per user and quiz): last answered, mistake stage and due day. DP-27, DP-29, DP-33, DP-37, DP-38.
- **QuestionNote** (per user and question): the note's text and a version. Removing keeps the row with empty text, so its version keeps counting (DP-50). DP-41..DP-51.
- `buildDailySet` (domain service) and `streakLength` (computed, nothing stored) are pure functions.

## API (built in 6d)
Every call that depends on the day sends the phone's timezone in `X-Time-Zone` (DP-05, ADR-013). Reading a session or history and answering need it for DP-33 and DP-52; a request without it (an older app) uses the timezone the session was started in.
```
GET    /practice/today                              tracks, today's progress, streaks (G-5)
POST   /practice/tracks/:id/start                   Start (DP-31) or resume (DP-22)
GET    /practice/sessions/:id                       quizzes; the key only for answered ones (DP-20); each answered question's latest note (DP-45, DP-48), `cardDraft` when its card doesn't fit (DP-64), and `draft` (the card's front, back and tag) whenever it can be saved as a card (DP-70)
POST   /practice/sessions/:id/quizzes/:quizId/answer  { choices: [i, …] } one per question (G-7)
POST   /practice/sessions/:id/questions/:qid/save-as-card  DP-10, DP-32, DP-40; optional { front, back, tagNames } from the card editor (DP-64)
PUT    /practice/sessions/:id/questions/:qid/note   { text } with If-Match; empty text removes it (DP-41..DP-51). No note yet = version 0
GET    /practice/tracks/:id/history                 DP-26, newest day first
GET    /practice/tracks/:id/best-streak             DP-69, History header
GET    /practice/tracks · POST /practice/tracks { tagName } · PATCH /practice/tracks/:id { kinds, dailySize } · DELETE /practice/tracks/:id
       PATCH and DELETE send If-Match (DP-53): missing 428, malformed 400, outdated 409 TrackChanged
GET    /practice/track-options                      question tags with quiz counts (G-2)
```

## Error handling (G-14)
| Error | Rule | When | Kind | HTTP | Message to the user |
|---|---|---|---|---|---|
| `InvalidTimeZone` | DP-05 | No or unknown `X-Time-Zone` | Bug | 400 | generic "Something went wrong" |
| `InvalidDailySize` | DP-12 | Not 1–50 | User input | 400 | "Daily size is 1 to 50" |
| `InvalidTrackKinds` | DP-12 | No kind on, or an unknown kind | User input | 400 | "Pick at least one kind" |
| `NoQuizzesMatch` | DP-14 | Nothing matches the track at all (G-9) | Info | 422 | "No quizzes match your settings." |
| `TrackIsRemoved` | DP-15 | Start on a removed track | Stale screen | 409 | "This track was removed. Refresh." |
| `QuizAlreadyAnswered` | DP-03 | Answered on another device meanwhile | Stale screen | 409 | "Already answered. Refresh." |
| `QuizOutOfOrder` | DP-21 | Not the next quiz | Stale screen | 409 | "Already answered. Refresh." |
| `CannotSaveAsCard` | DP-10, DP-32, DP-40 | Button not allowed (e.g. already saved) | Stale screen | 409 | "Already saved." |
| `InvalidNoteText` | DP-46 | Note longer than 1,000 characters | User input | 400 | "A note is at most 1,000 characters" |
| `CannotWriteNote` | DP-45 | Question not answered in that session | Stale screen | 409 | "Answer the question first. Refresh." |
| `NoteChanged` | DP-50 | The note changed on another device | Stale screen | 409 | "This note changed." |
| `DailySessionClosed` | DP-52 | Answer after the end of the next day | Stale screen | 409 | "This day is over." |
| `TrackChanged` | DP-53 | Track settings or removal from an outdated screen | Stale screen | 409 | "This track changed." |
| `PracticeChanged` | — | Two devices at the same moment | Race | 409 | "Changed on another device. Refresh." |
| `InvalidAnswer` | — | Wrong number of choices or an unknown choice | Bug | 400 | generic |
| `DailySessionNotFound` / `TrackNotFound` / `QuestionTagNotFound` | — | No such item for this user | Stale screen | 404 | "Not found. Refresh." |

## Integrations
- Reads pools and quiz content from Question Bank's public application service and keeps a snapshot of what it served (QB-04).
- "Save as card" calls Card Library's `createCard` (context map). No event.
- Question Bank's `QuestionsDeleted` deletes the notes of those questions (DP-51), through the outbox.
