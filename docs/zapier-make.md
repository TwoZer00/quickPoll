# Zapier & Make Integration

QuickPoll webhooks work out of the box with Zapier and Make (formerly Integromat). No extra configuration needed on the QuickPoll side.

## Zapier

1. Go to [zapier.com](https://zapier.com) and create a new Zap
2. Set the trigger to **Webhooks by Zapier → Catch Hook**
3. Copy the webhook URL Zapier provides (e.g. `https://hooks.zapier.com/hooks/catch/xxx/yyy`)
4. Create a poll on QuickPoll, expand **Advanced options**, paste the URL in the **Webhook URL** field
5. Save the secret Zapier shows you — paste it somewhere safe
6. Configure your action (see examples below)
7. Test by closing the poll — Zapier will receive the payload and show the fields

### Example Zaps

| Trigger | Action | Use case |
|---------|--------|----------|
| Poll closes | Gmail → Send email | Email results to your team |
| Poll closes | Google Sheets → Create row | Log results to a spreadsheet |
| Poll closes | Slack → Send message | Post results to a channel |
| Poll closes | Notion → Create page | Archive results in Notion |
| Poll closes | Airtable → Create record | Store results in a database |

## Make (formerly Integromat)

1. Go to [make.com](https://make.com) and create a new Scenario
2. Add a **Webhooks → Custom webhook** module as the trigger
3. Copy the webhook URL Make provides
4. Create a poll on QuickPoll, expand **Advanced options**, paste the URL in the **Webhook URL** field
5. Save the secret shown — paste it somewhere safe
6. Add your action modules (Gmail, Sheets, Slack, etc.)
7. Test by closing the poll — Make will receive the payload and map the fields automatically

## Payload fields available in Zapier / Make

| Field | Type | Description |
|-------|------|-------------|
| `poll_id` | string | Unique poll identifier |
| `title` | string | Poll question |
| `poll_type` | string | `multiple_choice` or `word_cloud` |
| `closed_at` | string | ISO 8601 timestamp |
| `results` | array | See below |

**Multiple choice** — each item in `results`:

| Field | Description |
|-------|-------------|
| `option` | Option text |
| `votes` | Vote count |
| `image` | Image URL or null |

**Word cloud** — each item in `results`:

| Field | Description |
|-------|-------------|
| `word` | Response word |
| `count` | How many times it appeared |

## Verifying the request in Zapier / Make

Both platforms let you add a filter step to check the `x-quickpoll-secret` header matches the secret you saved at poll creation. This prevents other sources from triggering your automation.

In Zapier: add a **Filter** step after the trigger → `x-quickpoll-secret` equals `<your-secret>`.

In Make: add a **Filter** condition on the webhook module → Header `x-quickpoll-secret` equals `<your-secret>`.
