-- Remove the fixed-values CHECK on duration_minutes to allow custom durations.
-- A minimum of 1 minute is enforced instead.
ALTER TABLE polls DROP CONSTRAINT IF EXISTS polls_duration_minutes_check;
ALTER TABLE polls ADD CONSTRAINT polls_duration_minutes_check CHECK (duration_minutes >= 1);

ALTER TABLE quiz_sessions DROP CONSTRAINT IF EXISTS quiz_sessions_duration_minutes_check;
ALTER TABLE quiz_sessions ADD CONSTRAINT quiz_sessions_duration_minutes_check CHECK (duration_minutes >= 1);
