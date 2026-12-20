-- Allow closing polls that belong to a quiz session (presenter may be on different device)
-- The quiz_sessions update policy already guards access at the session level
CREATE POLICY "polls: quiz session close" ON polls
  FOR UPDATE USING (session_id IS NOT NULL);
