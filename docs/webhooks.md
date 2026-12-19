# Webhooks

QuickPoll can notify an external URL when a poll closes, sending a POST request with the final results.

## How it works

1. When creating a poll, expand **Advanced options** and enter a webhook URL (must be `https://`)
2. After the poll is created, a **secret** is shown once — save it to verify incoming requests
3. When the poll closes (manually or by timer expiry), QuickPoll sends a POST to your URL

The webhook is fired by a Postgres trigger (`notify_poll_webhooks`) using `pg_net`, so it runs server-side regardless of whether any browser is open.

## Payload

```json
{
  "poll_id": "058bf41b-a873-48bf-8382-0028a99d699b",
  "title": "Best framework?",
  "poll_type": "multiple_choice",
  "closed_at": "2026-12-19T23:31:46.105+00:00",
  "results": [
    { "option": "React", "votes": 12, "image": null },
    { "option": "Vue",   "votes": 5,  "image": null }
  ]
}
```

For `word_cloud` polls the `results` field contains:

```json
"results": [
  { "word": "fast",   "count": 8 },
  { "word": "simple", "count": 5 }
]
```

## Request headers

| Header | Value |
|--------|-------|
| `Content-Type` | `application/json` |
| `x-quickpoll-secret` | The secret shown at poll creation |

## Verifying the request

Use the `x-quickpoll-secret` header to confirm the request comes from QuickPoll:

```js
// Express example
app.post('/my-webhook', (req, res) => {
  if (req.headers['x-quickpoll-secret'] !== process.env.QUICKPOLL_SECRET) {
    return res.status(401).end()
  }
  const { poll_id, title, results } = req.body
  // process results...
  res.status(200).end()
})
```

```python
# Flask example
@app.route('/my-webhook', methods=['POST'])
def webhook():
    if request.headers.get('x-quickpoll-secret') != os.environ['QUICKPOLL_SECRET']:
        return '', 401
    data = request.get_json()
    # process data...
    return '', 200
```

## Constraints

- Only non-anonymous polls can register a webhook (anonymous polls have no owner)
- One webhook URL per poll
- The secret is shown **only once** at poll creation — it cannot be retrieved afterwards
- No automatic retries on failure — if your endpoint is down, the delivery is lost

## Infrastructure

The webhook system is implemented entirely in Postgres — no separate service required.

| Component | Description |
|-----------|-------------|
| `webhooks` table | Stores `poll_id`, `url`, `secret` with RLS |
| `notify_poll_webhooks` trigger | Fires on `UPDATE OF closed_at` on `polls`, calls `net.http_post` |
| `close-expired-polls` cron | Runs every minute via `pg_cron`, writes `closed_at` on expired polls so the trigger fires for timer-based closures |

### Prerequisites (self-hosted Supabase)

```sql
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

Then run `supabase/migrations/add_webhooks.sql`.

### Debugging

Check recent webhook deliveries:

```sql
SELECT id, status_code, error_msg, created
FROM net._http_response
ORDER BY created DESC
LIMIT 10;
```

Check registered webhooks:

```sql
SELECT w.url, w.created_at, p.title
FROM webhooks w
JOIN polls p ON p.id = w.poll_id;
```

Check cron job status:

```sql
SELECT jobname, schedule, active FROM cron.job;
```

## Integrations

See [zapier-make.md](zapier-make.md) for step-by-step guides on connecting QuickPoll webhooks to Zapier and Make.
