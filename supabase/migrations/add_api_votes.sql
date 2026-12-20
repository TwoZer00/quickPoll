-- Votos provenientes de la API pública (external_user_id es manejado por la app consumidora)
CREATE TABLE api_votes (
  poll_id uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES options(id) ON DELETE CASCADE,
  external_user_id text NOT NULL CHECK (char_length(external_user_id) BETWEEN 1 AND 200),
  voted_at timestamptz DEFAULT now(),
  PRIMARY KEY (poll_id, external_user_id)
);

-- Vista que agrega votos del frontend y de la API
CREATE VIEW all_votes AS
  SELECT poll_id, option_id FROM votes
  UNION ALL
  SELECT poll_id, option_id FROM api_votes;
