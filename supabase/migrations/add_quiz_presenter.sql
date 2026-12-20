-- Stores the current presenter state for a quiz session (used for auto mode sync)
CREATE TABLE IF NOT EXISTS quiz_presenter_state (
  session_id uuid PRIMARY KEY REFERENCES quiz_sessions(id) ON DELETE CASCADE,
  current_index int NOT NULL DEFAULT 0,
  mode text NOT NULL DEFAULT 'presenter' CHECK (mode IN ('presenter', 'auto', 'results')),
  question_started_at timestamptz DEFAULT now(),
  question_duration_seconds int DEFAULT 60,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE quiz_presenter_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quiz_presenter_state_select" ON quiz_presenter_state FOR SELECT USING (true);
CREATE POLICY "quiz_presenter_state_insert" ON quiz_presenter_state FOR INSERT WITH CHECK (true);
CREATE POLICY "quiz_presenter_state_update" ON quiz_presenter_state FOR UPDATE USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE quiz_presenter_state;
