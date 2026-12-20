-- Add quiz poll type
ALTER TABLE polls DROP CONSTRAINT IF EXISTS polls_poll_type_check;
ALTER TABLE polls ADD CONSTRAINT polls_poll_type_check
  CHECK (poll_type IN ('multiple_choice', 'word_cloud', 'quiz'));

-- Mark correct answer on options (only used for quiz polls)
ALTER TABLE options ADD COLUMN IF NOT EXISTS is_correct boolean NOT NULL DEFAULT false;

-- RLS: allow insert of quiz options (same policy as multiple_choice — author only)
-- No new policy needed, existing "options: auth insert" covers it.
