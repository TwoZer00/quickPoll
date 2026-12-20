-- Update mode constraint to include new modes
ALTER TABLE quiz_presenter_state
  DROP CONSTRAINT IF EXISTS quiz_presenter_state_mode_check;

ALTER TABLE quiz_presenter_state
  ADD CONSTRAINT quiz_presenter_state_mode_check
  CHECK (mode IN ('free', 'guided', 'manual', 'timed', 'results', 'finished', 'presenter', 'auto'));
