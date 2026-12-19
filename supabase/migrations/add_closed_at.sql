-- Add manual close support
ALTER TABLE polls ADD COLUMN IF NOT EXISTS closed_at timestamptz;

-- Allow poll author to update their own poll (for manual close)
CREATE POLICY "polls: author close" ON polls
  FOR UPDATE USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);
