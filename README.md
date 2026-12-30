# ⚡ QuickPoll

> The free Slido — instant polls, real-time results, no sign-up required.

Create and share polls in seconds. No account, no credit card, no watermark. Everything competitors charge for, free.

![QuickPoll Screenshot](public/screenshots/screenshot.png)

## Vision

QuickPoll targets the gap that Slido, Mentimeter and Poll Everywhere leave open: **casual and semi-professional polling without paywalls or friction**.

Those tools charge $12–15/month for features like QR codes, embeds, CSV export, images in options, and pie charts. QuickPoll offers all of that for free, anonymously, with no sign-up.

**Core principle**: voting must always be anonymous and require zero friction. Creating a poll should take under 30 seconds.

**Target users**:
- Teachers running quick class polls
- Teams doing async decisions
- Event organizers collecting live audience feedback
- Anyone who needs a fast poll without creating an account

## Features

### Poll types
- 🗳️ **Multiple choice** — up to 20 options with optional images per option
- 💬 **Word cloud** — collect free-text responses, visualized as an animated word cloud
- ⭐ **Rating** — 1–5 stars or 1–10 NPS scale, shows average and distribution
- 🔢 **Ranking** — drag-to-reorder, results scored with Borda count
- 🧠 **Quiz** — single question with one correct answer, instant feedback
- 🎯 **Quiz session** — multi-question quiz with presenter mode, leaderboard, and per-question timer

### Polling
- ⏱️ Configurable duration — 15m, 30m, 1h, or custom date/time — auto-closes and publishes results
- 🔒 Anonymous authentication — no personal data collected or required
- ✏️ Change your vote while the poll is open
- 👤 Anonymous polls — no owner, cannot be closed early by anyone
- 🙈 Blind polls — results hidden from all participants until the poll closes
- 💣 Self-destruct — poll and all data permanently deleted after closing, with configurable delay (on close, 1h, 6h, 12h, 24h)

### Results
- 📊 Live results with bar and pie chart views, updated in real time
- ☁️ Word cloud view with animated entry/exit, switchable to list view
- 👁️ See results without voting (peek mode)
- 🏆 Vote count displayed prominently
- 📥 Export results as CSV (multiple choice, word cloud, rating, ranking, quiz session)

### Sharing
- 🔗 Share via link, X or WhatsApp
- 📷 QR code with PNG download
- 🖼️ Embeddable widget — no watermark, supports `?theme=light|dark|auto`
- 🖥️ Presentation mode — fullscreen view for live events (`/present/:id`)
- 🌐 Dynamic OG tags for rich link previews
- 🔔 Webhooks — POST notification with results when a poll closes

### UX
- 📱 Responsive Material UI design
- 🌙 Dark mode (respects system preference)
- 📲 Installable PWA — opens directly to create a poll
- 🌐 English & Spanish
- 📜 Persistent poll history (localStorage, survives browser restarts)
- 🔔 Real-time notification when a poll closes

## Competitive Positioning

| Feature | Slido | Mentimeter | Poll Everywhere | QuickPoll |
|---------|-------|------------|-----------------|-----------|
| Anonymous polls | ❌ | ❌ | ❌ | ✅ |
| Blind results | ❌ | ❌ | ❌ | ✅ |
| Self-destruct | ❌ | ❌ | ❌ | ✅ |
| No sign-up required | ❌ | ❌ | ❌ | ✅ |
| Images in options | 💰 | 💰 | 💰 | ✅ |
| Configurable duration | ❌ | ❌ | ❌ | ✅ |
| Pie chart | 💰 | 💰 | 💰 | ✅ |
| See results without voting | ❌ | ❌ | ❌ | ✅ |
| CSV export | 💰 | 💰 | 💰 | ✅ |
| QR code | 💰 | 💰 | 💰 | ✅ |
| Embed without watermark | 💰 | 💰 | 💰 | ✅ |
| Embed theme control | ❌ | ❌ | ❌ | ✅ |
| Dark mode | ❌ | ❌ | ❌ | ✅ |
| PWA | ❌ | ❌ | ❌ | ✅ |
| i18n | 💰 | 💰 | ❌ | ✅ |
| Change vote | ✅ | ❌ | ✅ | ✅ |
| Presentation mode | ✅ | ✅ | ✅ | ✅ |
| Word cloud polls | ❌ | 💰 | 💰 | ✅ |
| Rating polls | ❌ | 💰 | 💰 | ✅ |
| Ranking polls | ❌ | 💰 | 💰 | ✅ |
| Quiz sessions | ❌ | 💰 | 💰 | ✅ |
| Quiz presenter mode | ✅ | ✅ | ✅ | ✅ |
| Public REST API | 💰 | 💰 | 💰 | ✅ |
| Webhooks | ❌ | ❌ | ❌ | ✅ |

💰 = paid plan only

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | [React 18](https://react.dev/) (JavaScript) |
| Build Tool | [Vite](https://vitejs.dev/) |
| Backend | [Supabase](https://supabase.com/) — Postgres, Realtime, Anonymous Auth |
| UI | [Material UI 5](https://mui.com/material-ui/) |
| Routing | [React Router DOM v7](https://reactrouter.com/en/main) |
| Charts | Custom SVG donut + animated bars (react-spring) |
| Animations | [React Spring](https://www.react-spring.dev/) |
| Drag & Drop | [@dnd-kit](https://dndkit.com/) (ranking poll) |
| Word Cloud | [d3-force](https://d3js.org/d3-force) + [d3-shape](https://d3js.org/d3-shape) |
| Images | [Cloudinary](https://cloudinary.com/) |
| Dates | [dayjs](https://day.js.org/) |
| i18n | [i18next](https://www.i18next.com/) + [react-i18next](https://react.i18next.com/) |
| QR | [qrcode.react](https://github.com/zpao/qrcode.react) |
| Secrets | [Infisical](https://infisical.com/) (self-hosted behind Cloudflare Access) |
| Hosting | [Netlify](https://www.netlify.com/) |

## Getting Started

Requires **Node.js >= 22**.

```bash
git clone https://github.com/TwoZer00/quickPoll.git
cd quickPoll
npm install
npm run dev
```

This project uses [Infisical](https://infisical.com/) for secret management. Create a `.env` file with your Infisical credentials:

```env
INFISICAL_CLIENT_ID=<your-machine-identity-client-id>
INFISICAL_CLIENT_SECRET=<your-machine-identity-client-secret>
INFISICAL_CLOUDFLARE_ACCESS_CLIENT_ID=<your-cf-access-client-id>
INFISICAL_CLOUDFLARE_ACCESS_CLIENT_SECRET=<your-cf-access-client-secret>
INFISICAL_PROJECT_ID=<your-infisical-project-id>
INFISICAL_DOMAIN=<your-infisical-domain>/api
INFISICAL_ENV=dev
```

The following secrets must be set in Infisical under the `dev` / `prod` environments:

```env
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
VITE_CLOUDINARY_CLOUD_NAME=<your-cloud-name>
VITE_CLOUDINARY_UPLOAD_PRESET=<your-upload-preset>
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (via Infisical) |
| `npm run build` | Production build (via Infisical) |
| `npm run preview` | Preview production build (via Infisical) |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests in watch mode (vitest) |
| `npm run test:run` | Run tests once (CI) |
| `npm run screenshot` | Generate screenshots |

## Project Structure

```
src/
├── components/
│   ├── charts/         # BarChartView, PieChartView, WordCloudView
│   ├── poll/
│   │   ├── embed/      # EmbedMultipleChoice, EmbedWordCloud, EmbedRating, EmbedRanking
│   │   ├── present/    # PresentMultipleChoice, PresentWordCloud, PresentRating, PresentRanking,
│   │   │               # PresentQuizActive, PresentQuizResults, QuizPresenterWidgets, DraggableQr
│   │   ├── AdvancedOptions.jsx
│   │   ├── CloseVoteIcon.jsx
│   │   ├── DurationPicker.jsx
│   │   ├── Option.jsx
│   │   ├── OptionsEditor.jsx
│   │   ├── OptionsList.jsx
│   │   ├── PollControlDialogs.jsx
│   │   ├── QuestionModal.jsx
│   │   ├── RankingPoll.jsx
│   │   ├── RatingPoll.jsx
│   │   ├── ShareMenu.jsx
│   │   ├── TimeRemain.jsx
│   │   ├── VersusView.jsx
│   │   └── WordCloudPoll.jsx
│   ├── CollapsibleDescription.jsx
│   ├── ErrorBoundary.jsx
│   ├── FadeScroll.jsx
│   ├── GoogleAd.jsx
│   ├── ImageLightbox.jsx
│   ├── Menu.jsx
│   ├── PageWrapper.jsx
│   ├── PollMock.jsx    # Interactive demo on Home page
│   ├── QuickPollLogo.jsx
│   └── SkipLink.jsx
├── const/              # POLL_DURATION_OPTIONS, ERROR_CODES, REQUEST_STATE, SUPPORTED_LANGS,
│                       # QUIZ_SESSION_ALLOWED_DURATIONS, DELETE_DELAY_OPTIONS
├── error/              # CError class
├── hook/               # useColorMode, useCurrentUserId, useFullscreen, useInitAuth,
│                       # useInstallBanner, useInstallPrompt, useIsolatedAuth,
│                       # useLiveQuizVotes, useMessageSnackbar, usePollClosed,
│                       # usePollControls, usePollLifecycle, usePullToRefresh,
│                       # useQuizPresenterSync, useServiceStatus, useTableChannel,
│                       # useTimeRemaining, useTitle, useVoteCounts
├── i18n/               # en.js, es.js
├── pages/
│   ├── CreatePoll.jsx  # Poll creation form (all poll types)
│   ├── EmbedLayout.jsx # Layout for /embed/:id (no navbar, theme param)
│   ├── EmbedPoll.jsx   # Embeddable poll widget
│   ├── Error.jsx       # Error page with context-aware messaging
│   ├── Home.jsx        # Landing page with interactive demo
│   ├── InitAuth.jsx    # Root layout — theme, auth, snackbar
│   ├── Poll.jsx        # Main poll page (multiple choice, word cloud, rating, ranking)
│   ├── PresentLayout.jsx # Layout for /present/:id and /present-quiz/:id
│   ├── PresentPoll.jsx # Fullscreen presentation mode for polls
│   ├── PresentQuizSession.jsx # Fullscreen presenter mode for quiz sessions
│   ├── Privacy.jsx
│   ├── QuizSession.jsx # Multi-question quiz participant view
│   └── Terms.jsx
├── supabase/
│   ├── init.js         # Supabase client
│   ├── schema.sql      # Table definitions and RLS policies
│   └── utils.js        # createPoll, getPoll, getOptions, setVote, getResults,
│                       # setWordResponse, getWordResponses, getRatingResponses, setRatingResponse,
│                       # getRankingResponses, setRankingResponse, getRankingOptions,
│                       # closePoll, extendPoll, createQuizSession, getQuizSession,
│                       # getQuizSessionStats, getQuizPresenterState, setQuizPresenterState,
│                       # closeQuizSession, getVotesByPollIds, registerWebhook
├── utils/
│   ├── analytics.js    # Umami event tracking
│   ├── cloudinary.js   # Image upload
│   ├── color.js        # Dominant color extraction, option color assignment
│   ├── export.js       # CSV export (multiple choice, word cloud, rating, ranking, quiz session)
│   ├── markdown.jsx    # Markdown renderer
│   ├── storage.js      # localStorage poll history (getLastPolls, saveLastPoll)
│   ├── theme.js        # buildTheme
│   ├── time.js         # timeAgo, formatTimeRemaining
│   ├── utils.js        # isPollClosed, computeBordaScores
│   └── webhook.js      # isValidWebhookUrl
└── main.jsx            # Router, pollLoader, quizSessionLoader, app entry point
```

## Routes

| Path | Description |
|------|-------------|
| `/` | Redirects to `/:lang` or `/:lang/create` (PWA) |
| `/:lang` | Home page with interactive demo |
| `/:lang/create` | Poll creation form |
| `/:lang/poll/:id` | Poll voting and results page |
| `/:lang/quiz/:sessionId` | Quiz session participant view |
| `/:lang/privacy` | Privacy Policy |
| `/:lang/terms` | Terms of Service |
| `/embed/:id` | Embeddable poll widget (no navbar, supports `?theme=`) |
| `/present/:id` | Fullscreen presentation mode for polls (supports `?theme=`) |
| `/present-quiz/:sessionId` | Fullscreen presenter mode for quiz sessions |

## Supabase Schema

Run migrations in order via **Supabase Dashboard → SQL Editor**. Migration files are in `supabase/migrations/`.

| File | Description |
|------|-------------|
| `schema.sql` | Base tables: `polls`, `options`, `votes`, `word_responses` |
| `add_closed_at.sql` | `closed_at` column on `polls`; author close policy |
| `add_webhooks.sql` | `webhooks` table, `notify_poll_webhooks` trigger, `close-expired-polls` cron |
| `add_api_votes.sql` | `api_votes` table, `all_votes` view (aggregates frontend + API votes) |
| `add_api_keys.sql` | `api_keys` table (service role only) |
| `fix_word_responses_api.sql` | Adds `external_user_id` column to `word_responses` for API votes |
| `fix_api_keys_hash.sql` | Renames `key` → `key_hash` (SHA-256 hex, raw key never stored) |
| `add_quiz.sql` | `is_correct` column on `options`; quiz poll type constraint |
| `add_rating.sql` | `rating_responses` table; `rating_scale` column on `polls` |
| `add_ranking.sql` | `ranking_responses` table; ranking poll type constraint |
| `add_quiz_sessions.sql` | `quiz_sessions` table; `session_id`, `image_url`, `explanation` columns on `polls` |
| `add_quiz_presenter.sql` | `quiz_presenter_state` table with Realtime |
| `add_quiz_session_close.sql` | `closed_at` column on `quiz_sessions`; update policy |
| `fix_quiz_presenter_modes.sql` | Expands `mode` constraint to include `free`, `guided`, `timed`, `finished` |
| `fix_quiz_session_close_polls.sql` | RLS policy allowing presenter to close quiz session polls |
| `fix_rls_security.sql` | Restricts vote read to own rows; adds `closed_at` check to insert/update policies; `vote_counts` view |
| `fix_custom_duration.sql` | Replaces fixed-values `CHECK` on `duration_minutes` with `>= 1` to allow custom durations |
| `fix_polls_replica_identity.sql` | Sets `REPLICA IDENTITY FULL` on `polls` so Realtime payloads include all columns (needed for live duration sync) |
| `add_poll_tallies.sql` | `poll_tallies` table with trigger on `votes`; enables Realtime vote count subscriptions without exposing individual vote rows |
| `fix_vote_counts_view.sql` | Rebuilds `vote_counts` view with `security_invoker=false` so it counts all votes (not just the current user's); includes `api_votes` |

RLS policies on `votes` and `word_responses` use `duration_minutes * 60` to enforce the poll duration server-side, preventing submissions after a poll closes.

### Netlify Edge Functions

| File | Description |
|------|-------------|
| `netlify/edge-functions/og-tags.js` | Injects dynamic OG/Twitter meta tags for crawlers on poll and quiz session URLs |
| `netlify/edge-functions/csp-nonce.js` | Injects a per-request CSP nonce into all HTML responses; sets `Content-Security-Policy` header |

### Supabase Edge Functions

| File | Description |
|------|-------------|
| `supabase/functions/cleanup-images/` | Deletes orphaned Cloudinary images for options older than 7 days |

### Prerequisites

Requires `pg_net` and `pg_cron` extensions enabled in Supabase Dashboard → Database → Extensions.

### Self-destruct cron job

```sql
SELECT cron.schedule(
  'delete-expired-polls',
  '*/5 * * * *',
  $$
    DELETE FROM polls
    WHERE delete_delay_minutes IS NOT NULL
    AND (
      (closed_at IS NOT NULL AND closed_at + (delete_delay_minutes * interval '1 minute') <= now())
      OR
      (closed_at IS NULL AND created_at + ((duration_minutes + delete_delay_minutes) * interval '1 minute') <= now())
    );
  $$
);
```

## Roadmap

- [x] Create polls with auto-close timer
- [x] Real-time results (bar & pie charts)
- [x] Share polls (link, X, WhatsApp)
- [x] Dark mode
- [x] Export results as CSV
- [x] PWA support
- [x] Internationalization (English & Spanish)
- [x] Privacy Policy & Terms of Service
- [x] Configurable poll duration (15m, 30m, 1h, 24h)
- [x] Infisical secret management
- [x] Embeddable widget (no watermark, theme control)
- [x] QR code sharing with PNG download
- [x] See results without voting
- [x] Persistent poll history (localStorage)
- [x] Presentation mode (/present/:id)
- [x] Dynamic OG tags via Netlify Edge Function
- [x] Change vote with hint
- [x] Real-time poll closed notification
- [x] Word cloud poll type — animated cloud + list view, CSV export, embed & presentation support
- [x] Anonymous polls — no owner, cannot be closed early
- [x] Blind polls — results hidden until poll closes
- [x] Self-destruct — automatic data deletion with configurable delay
- [x] Webhooks — POST notification with results when a poll closes (see [docs/webhooks.md](docs/webhooks.md))
- [x] Public REST API — separate repo, Hono + Cloudflare Workers (see [quickpoll-api](https://github.com/TwoZer00/quickpoll-api))
- [x] Rating polls — 1–5 stars or 1–10 NPS, average + distribution
- [x] Ranking polls — drag-to-reorder, Borda count scoring, CSV export
- [x] Quiz sessions — multi-question quiz with leaderboard, per-question timer, presenter mode
- [x] Custom poll duration — date/time picker in addition to preset options
- [ ] Twitch / YouTube live bot
- [ ] Slack / Discord bot
- [ ] Optional user accounts (Google/GitHub OAuth) — poll history across devices
- [ ] Organizations — private polls for teams

## Webhooks

QuickPoll can POST results to an external URL when a poll closes. Configured per poll at creation time — no account required.

See [docs/webhooks.md](docs/webhooks.md) for the full reference including payload format, request verification, and infrastructure details.

Works out of the box with [Zapier and Make](docs/zapier-make.md) — no extra configuration needed.

## RLS & Realtime

See [docs/rls-realtime.md](docs/rls-realtime.md) for a detailed explanation of the RLS + Realtime interaction that led to `poll_tallies` — including the three bugs introduced by restricting vote reads and how each was fixed.

## Public API

The QuickPoll public API lives in a separate repository built with [Hono](https://hono.dev/) on [Cloudflare Workers](https://workers.cloudflare.com/), backed by the same Supabase instance.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/v1/polls` | Create a poll |
| `GET` | `/v1/polls/:id` | Get poll details |
| `POST` | `/v1/polls/:id/vote` | Cast a vote |
| `GET` | `/v1/polls/:id/results` | Get poll results |

All requests require an `x-api-key` header. Authentication of the end user is delegated to the consuming app — QuickPoll only validates the API key and enforces voter uniqueness via `external_user_id`.

See the [quickpoll-api repository](https://github.com/TwoZer00/quickpoll-api) for the full reference.

## License

© [TwoZer00](https://twozer00.dev)
