-- Permite respuestas de word_cloud desde la API pública sin FK a auth.users
ALTER TABLE word_responses
  ADD COLUMN IF NOT EXISTS external_user_id text NULL CHECK (char_length(external_user_id) BETWEEN 1 AND 200);

-- La unicidad por poll ahora cubre ambos casos: frontend (user_id) y API (external_user_id)
-- El constraint existente UNIQUE(poll_id, user_id) cubre el frontend
-- Agregamos uno para la API:
ALTER TABLE word_responses
  ADD CONSTRAINT word_responses_poll_external_unique UNIQUE (poll_id, external_user_id);
