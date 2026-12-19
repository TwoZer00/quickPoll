-- Requiere pg_net habilitado: CREATE EXTENSION IF NOT EXISTS pg_net;
-- Requiere pg_cron habilitado: CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE TABLE webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  url text NOT NULL CHECK (char_length(url) <= 500),
  secret text NOT NULL DEFAULT gen_random_uuid()::text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;

-- Solo el autor del poll puede registrar webhooks (anónimos no pueden)
CREATE POLICY "webhooks: author insert" ON webhooks FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM polls WHERE id = poll_id AND author_id = auth.uid() AND author_id IS NOT NULL)
  );

CREATE POLICY "webhooks: author read" ON webhooks FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM polls WHERE id = poll_id AND author_id = auth.uid())
  );

-- Función que dispara el webhook cuando closed_at pasa de NULL a un valor
CREATE OR REPLACE FUNCTION notify_poll_webhooks()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  hook RECORD;
  payload jsonb;
  results jsonb;
BEGIN
  -- Solo cuando closed_at pasa de NULL a un valor
  IF OLD.closed_at IS NOT NULL OR NEW.closed_at IS NULL THEN
    RETURN NEW;
  END IF;

  -- Construir resultados según tipo
  IF NEW.poll_type = 'multiple_choice' THEN
    SELECT jsonb_agg(
      jsonb_build_object(
        'option', o.title,
        'image', o.image,
        'votes', COALESCE(v.cnt, 0)
      )
    ) INTO results
    FROM options o
    LEFT JOIN (
      SELECT option_id, COUNT(*) AS cnt FROM votes WHERE poll_id = NEW.id GROUP BY option_id
    ) v ON v.option_id = o.id
    WHERE o.poll_id = NEW.id;
  ELSIF NEW.poll_type = 'word_cloud' THEN
    SELECT jsonb_agg(
      jsonb_build_object('word', response, 'count', cnt)
    ) INTO results
    FROM (
      SELECT response, COUNT(*) AS cnt FROM word_responses WHERE poll_id = NEW.id GROUP BY response
    ) sub;
  END IF;

  payload := jsonb_build_object(
    'poll_id',   NEW.id,
    'title',     NEW.title,
    'poll_type', NEW.poll_type,
    'closed_at', NEW.closed_at,
    'results',   COALESCE(results, '[]'::jsonb)
  );

  FOR hook IN SELECT url, secret FROM webhooks WHERE poll_id = NEW.id LOOP
    PERFORM net.http_post(
      url     := hook.url,
      body    := payload,
      headers := jsonb_build_object(
        'Content-Type',       'application/json',
        'x-quickpoll-secret', hook.secret
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER poll_closed_webhook
AFTER UPDATE OF closed_at ON polls
FOR EACH ROW EXECUTE FUNCTION notify_poll_webhooks();

-- Cron: cierra polls expirados cada minuto, lo que dispara el trigger anterior
-- (polls auto-expirados nunca tienen closed_at escrito por el cliente)
SELECT cron.schedule(
  'close-expired-polls',
  '* * * * *',
  $$
    UPDATE polls
    SET closed_at = now()
    WHERE closed_at IS NULL
      AND created_at + (duration_minutes * interval '1 minute') <= now();
  $$
);
