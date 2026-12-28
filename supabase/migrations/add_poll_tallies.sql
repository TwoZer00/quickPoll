-- add_poll_tallies.sql
-- poll_tallies stores per-option vote counts, updated by trigger on votes.
-- This allows Realtime subscriptions without exposing individual vote rows.

CREATE TABLE poll_tallies (
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES options(id) ON DELETE CASCADE,
  votes int NOT NULL DEFAULT 0,
  PRIMARY KEY (poll_id, option_id)
);

ALTER TABLE poll_tallies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "poll_tallies: public read" ON poll_tallies FOR SELECT USING (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE poll_tallies;
ALTER TABLE poll_tallies REPLICA IDENTITY FULL;

-- Trigger function
CREATE OR REPLACE FUNCTION update_poll_tally()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO poll_tallies (poll_id, option_id, votes)
      VALUES (NEW.poll_id, NEW.option_id, 1)
      ON CONFLICT (poll_id, option_id) DO UPDATE SET votes = poll_tallies.votes + 1;

  ELSIF TG_OP = 'UPDATE' THEN
    -- decrement old option
    UPDATE poll_tallies SET votes = GREATEST(votes - 1, 0)
      WHERE poll_id = OLD.poll_id AND option_id = OLD.option_id;
    -- increment new option
    INSERT INTO poll_tallies (poll_id, option_id, votes)
      VALUES (NEW.poll_id, NEW.option_id, 1)
      ON CONFLICT (poll_id, option_id) DO UPDATE SET votes = poll_tallies.votes + 1;

  ELSIF TG_OP = 'DELETE' THEN
    UPDATE poll_tallies SET votes = GREATEST(votes - 1, 0)
      WHERE poll_id = OLD.poll_id AND option_id = OLD.option_id;
  END IF;

  RETURN NULL;
END;
$$;

CREATE TRIGGER sync_poll_tally
AFTER INSERT OR UPDATE OR DELETE ON votes
FOR EACH ROW EXECUTE FUNCTION update_poll_tally();

-- Backfill existing votes
INSERT INTO poll_tallies (poll_id, option_id, votes)
  SELECT poll_id, option_id, COUNT(*) FROM votes GROUP BY poll_id, option_id
  ON CONFLICT (poll_id, option_id) DO UPDATE SET votes = EXCLUDED.votes;
