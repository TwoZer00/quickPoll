-- Add image_url and explanation to polls (for quiz questions)
ALTER TABLE polls ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE polls ADD COLUMN IF NOT EXISTS explanation text;
ALTER TABLE polls ADD COLUMN IF NOT EXISTS session_id uuid;

-- Quiz sessions table
CREATE TABLE IF NOT EXISTS quiz_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  author_id uuid REFERENCES auth.users ON DELETE SET NULL,
  duration_minutes int NOT NULL,
  blind boolean DEFAULT false,
  delete_delay_minutes int,
  poll_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE quiz_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "quiz_sessions_select" ON quiz_sessions FOR SELECT USING (true);
CREATE POLICY "quiz_sessions_insert" ON quiz_sessions FOR INSERT WITH CHECK (true);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_polls_session_id ON polls(session_id);
