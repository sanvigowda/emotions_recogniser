# Face Play

A playful learning platform for practising facial expressions with live webcam
feedback and sticker rewards. It is built for people who find expressions hard
to make or read: autistic people, people with Parkinson's, brain injury or
facial palsy, and general learners.

## Principles

- **Opt-in practice.** Users choose their own mode and goals.
- **Your face, your baseline.** Every score is change from the user's own
  resting face, never a comparison with a "normal" face.
- **Confidence, not verdicts.** Feedback says how clearly an expression is
  seen ("Seeing it fairly clearly"), not whether it is right or wrong.
- **Focus on the hard ones.** Sad, angry and scared are marked as focus
  expressions. Happy and surprised are warm-ups.
- **Privacy first.** Video is processed in the browser by MediaPipe and is
  never recorded or uploaded. The resting-face baseline stays in the browser.
  Only scores, goals and stickers are saved to the account.

## Getting started

Requires Node 20 or later.

```sh
npm install      # also copies the MediaPipe runtime and downloads the face model into public/mediapipe
npm run dev
```

Open http://localhost:5173 in Chrome or Edge on a laptop with a webcam.

With no `.env` file the app runs in **demo mode**: accounts and progress are
stored in this browser's localStorage. That is enough to try every feature,
including the caregiver view (create a learner and a caregiver account, and
link them with the learner's share code from Settings).

### Using Supabase

1. Create a Supabase project (or run `supabase start` locally).
2. Run the migration in `supabase/migrations/` (`supabase db push`, or paste it
   into the SQL editor).
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`.

If email confirmation is on in Supabase Auth settings, new users must confirm
their email before signing in.

## How it works

| Piece | Where |
| --- | --- |
| Expression definitions and scoring | `src/face/expressions.ts` |
| Webcam and MediaPipe loop | `src/face/useFaceTracker.ts`, `src/face/landmarker.ts` |
| Resting-face baseline (on device) | `src/face/baseline.ts`, `src/pages/Calibrate.tsx` |
| Modes (pace, thresholds, sensitivity) | `src/config/modes.ts` |
| Stickers and how they are earned | `src/config/stickers.ts` |
| Data layer (Supabase or demo) | `src/lib/backend.ts` |
| Database schema and access rules | `supabase/migrations/` |

**Scoring.** MediaPipe Face Landmarker reports 52 facial-movement scores per
frame. Each expression is a weighted mix of movements (for example, sad is
inner brows raised plus mouth corners down). For each movement we take the rise
above the user's resting value, scale it to a "clearly shown" level, and
average with the weights. The weights are heuristic starting points and should
be tuned with real users.

**Modes.**

| Mode | Designed with in mind | What changes |
| --- | --- | --- |
| Explore | General learners | Balanced defaults, all expressions suggested |
| Steady | Autistic learners | Written step-by-step cues before each try, no time pressure |
| Gentle | Parkinson's, facial palsy | Smaller movements count, the stronger side of the face leads, short sessions |
| Rebuild | Brain-injury recovery | Short, repeatable sessions, one expression at a time |

Modes are offered, never assigned.

**Caregivers.** A learner shares a 6-character code from Settings. A caregiver
enters it to see that learner's scores and stickers (never video). The learner
can stop sharing at any time. Row-level security in Postgres enforces this.

## Not built yet

- "Recognise" lessons (reading other people's expressions): later phase.
- Final visual theme: colours are tokens at the top of `src/styles.css`.
- Deployment to Vercel.
