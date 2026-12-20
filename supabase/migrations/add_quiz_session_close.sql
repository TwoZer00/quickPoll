-- Allow quiz sessions to be closed by the presenter
ALTER TABLE quiz_sessions ADD COLUMN IF NOT EXISTS closed_at timestamptz;

-- Drop restrictive policy if exists, replace with open update
-- The session UUID is the access control (same as poll links in this app)
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'quiz_sessions' AND policyname = 'quiz_sessions_update'
  ) THEN
    DROP POLICY "quiz_sessions_update" ON quiz_sessions;
  END IF;
END $$;

CREATE POLICY "quiz_sessions_update" ON quiz_sessions
  FOR UPDATE USING (true);
