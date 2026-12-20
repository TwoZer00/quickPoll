-- Add ranking poll type
ALTER TABLE polls DROP CONSTRAINT IF EXISTS polls_poll_type_check;
ALTER TABLE polls ADD CONSTRAINT polls_poll_type_check
  CHECK (poll_type IN ('multiple_choice', 'word_cloud', 'quiz', 'rating', 'ranking'));

-- Ranking responses: one row per user per option, position = 1-based rank
CREATE TABLE IF NOT EXISTS ranking_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES polls ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES options ON DELETE CASCADE,
  position int NOT NULL CHECK (position >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id, option_id),
  UNIQUE (poll_id, user_id, position)
);

ALTER TABLE ranking_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ranking_responses: public read" ON ranking_responses FOR SELECT USING (true);
CREATE POLICY "ranking_responses: auth insert" ON ranking_responses FOR INSERT WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM polls
    WHERE id = poll_id
    AND poll_type = 'ranking'
    AND extract(epoch FROM (now() - created_at)) < duration_minutes * 60
  )
);
CREATE POLICY "ranking_responses: auth update own" ON ranking_responses FOR UPDATE USING (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM polls
    WHERE id = poll_id
    AND extract(epoch FROM (now() - created_at)) < duration_minutes * 60
  )
);
CREATE POLICY "ranking_responses: auth delete own" ON ranking_responses FOR DELETE USING (auth.uid() = user_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE ranking_responses;
ALTER TABLE ranking_responses REPLICA IDENTITY FULL;
