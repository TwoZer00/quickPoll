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

### Polling
- 🗳️ Create polls with up to 20 options and optional images per option
- 💬 Word cloud polls — collect free-text responses, visualized as an animated word cloud
- ⏱️ Configurable duration — 15m, 30m, 1h or 24h — auto-closes and publishes results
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
- 📥 Export results as CSV (multiple choice) or word/count/percentage CSV (word cloud)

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

💰 = paid plan only

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | [React 18](https://react.dev/) (JavaScript) |
| Build Tool | [Vite](https://vitejs.dev/) |
| Backend | [Supabase](https://supabase.com/) — Postgres, Realtime, Anonymous Auth |
| UI | [Material UI 5](https://mui.com/material-ui/) |
| Routing | [React Router DOM](https://reactrouter.com/en/main) |
| Charts | [Recharts](https://recharts.org/) + custom SVG donut |
| Animations | [React Spring](https://www.react-spring.dev/) |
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

## Project Structure

```
src/
├── components/
│   ├── charts/         # BarChartView, PieChartView, WordCloudView
│   ├── poll/           # Option, OptionsList, ShareMenu, TimeRemain
│   ├── ErrorBoundary.jsx
│   ├── FadeScroll.jsx
│   ├── Menu.jsx
│   ├── PageWrapper.jsx
│   ├── PollMock.jsx    # Interactive demo on Home page
│   └── QuickPollLogo.jsx
├── const/              # POLL_DURATION_OPTIONS and error codes
├── error/              # CError class
├── hook/               # useColorMode, usePullToRefresh, useServiceStatus, useTitle
├── i18n/               # en.js, es.js
├── pages/
│   ├── CreatePoll.jsx  # Poll creation form
│   ├── EmbedLayout.jsx # Layout for /embed/:id (no navbar, theme param)
│   ├── EmbedPoll.jsx   # Embeddable poll widget
│   ├── Error.jsx       # Error page with context-aware messaging
│   ├── Home.jsx        # Landing page with interactive demo
│   ├── InitAuth.jsx    # Root layout — theme, auth, snackbar
│   ├── Poll.jsx        # Main poll page
│   ├── PresentLayout.jsx # Layout for /present/:id
│   ├── PresentPoll.jsx # Fullscreen presentation mode
│   ├── Privacy.jsx
│   └── Terms.jsx
├── supabase/
│   ├── init.js         # Supabase client
│   ├── schema.sql      # Table definitions and RLS policies
│   └── utils.js        # createPoll, getPoll, getOptions, setVote, getResults, setWordResponse, getWordResponses
├── utils/
│   ├── analytics.js    # Umami event tracking
│   ├── cloudinary.js   # Image upload
│   ├── color.js        # Dominant color extraction, option color assignment
│   ├── export.js       # CSV export (exportResultsCSV, exportWordCloudCSV)
│   ├── storage.js      # localStorage poll history (getLastPolls, saveLastPoll)
│   └── utils.js        # isPollClosed
└── main.jsx            # Router, pollLoader, app entry point
```

## Routes

| Path | Description |
|------|-------------|
| `/` | Redirects to `/:lang` or `/:lang/create` (PWA) |
| `/:lang` | Home page with interactive demo |
| `/:lang/create` | Poll creation form |
| `/:lang/poll/:id` | Poll voting and results page |
| `/:lang/privacy` | Privacy Policy |
| `/:lang/terms` | Terms of Service |
| `/embed/:id` | Embeddable poll widget (no navbar, supports `?theme=`) |
| `/present/:id` | Fullscreen presentation mode (supports `?theme=`) |

## Supabase Schema

```sql
-- Run in Supabase Dashboard → SQL Editor
ALTER TABLE polls
  ADD COLUMN duration_minutes int NOT NULL DEFAULT 30
  CHECK (duration_minutes IN (15, 30, 60, 1440));

ALTER TABLE polls
  ADD COLUMN poll_type text NOT NULL DEFAULT 'multiple_choice'
  CHECK (poll_type IN ('multiple_choice', 'word_cloud'));

ALTER TABLE polls
  ADD COLUMN blind boolean NOT NULL DEFAULT false;

ALTER TABLE polls
  ADD COLUMN delete_delay_minutes int NULL;

-- Allow anonymous polls (no author)
DROP POLICY "polls: auth insert" ON polls;
CREATE POLICY "polls: auth insert" ON polls FOR INSERT WITH CHECK (
  author_id IS NULL OR auth.uid() = author_id
);

-- Prevent blind + instant delete combination
ALTER TABLE polls ADD CONSTRAINT blind_requires_delay
  CHECK (NOT (blind = true AND delete_delay_minutes = 0));

CREATE TABLE word_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES polls(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  response text NOT NULL CHECK (char_length(response) BETWEEN 1 AND 50),
  created_at timestamptz DEFAULT now(),
  UNIQUE (poll_id, user_id)
);
```

RLS policies on `votes` and `word_responses` use `duration_minutes * 60` to enforce the poll duration server-side, preventing submissions after a poll closes.

### Self-destruct cron job

Requires `pg_cron` extension enabled in Supabase Dashboard → Database → Extensions.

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
- [ ] Optional user accounts (Google/GitHub OAuth) — poll history across devices
- [ ] Public REST API — separate repo, Hono + Cloudflare Workers
- [ ] Slack / Discord bot
- [ ] Organizations — private polls for teams

## Webhooks

QuickPoll can POST results to an external URL when a poll closes. Configured per poll at creation time — no account required.

See [docs/webhooks.md](docs/webhooks.md) for the full reference including payload format, request verification, and infrastructure details.

Works out of the box with [Zapier and Make](docs/zapier-make.md) — no extra configuration needed.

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
