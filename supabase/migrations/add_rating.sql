-- Add rating poll type
ALTER TABLE polls DROP CONSTRAINT IF EXISTS polls_poll_type_check;
ALTER TABLE polls ADD CONSTRAINT polls_poll_type_check
  CHECK (poll_type IN ('multiple_choice', 'word_cloud', 'quiz', 'rating'));

-- Rating scale config stored in polls (1-5 or 1-10)
ALTER TABLE polls ADD COLUMN IF NOT EXISTS rating_scale int CHECK (rating_scale IN (5, 10));

-- Rating responses (one per user per poll)
CREATE TABLE IF NOT EXISTS rating_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES polls ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  value int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id)
);

ALTER TABLE rating_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rating_responses: public read" ON rating_responses FOR SELECT USING (true);
CREATE POLICY "rating_responses: auth insert" ON rating_responses FOR INSERT WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM polls
    WHERE id = poll_id
    AND poll_type = 'rating'
    AND extract(epoch FROM (now() - created_at)) < duration_minutes * 60
  )
);
CREATE POLICY "rating_responses: auth update own" ON rating_responses FOR UPDATE USING (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM polls
    WHERE id = poll_id
    AND extract(epoch FROM (now() - created_at)) < duration_minutes * 60
  )
);
CREATE POLICY "rating_responses: auth delete own" ON rating_responses FOR DELETE USING (auth.uid() = user_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE rating_responses;
ALTER TABLE rating_responses REPLICA IDENTITY FULL;
