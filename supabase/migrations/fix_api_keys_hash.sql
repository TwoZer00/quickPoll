-- Almacenar keys como SHA-256 hex en lugar de texto plano
-- IMPORTANTE: regenerar todas las keys existentes después de aplicar esta migration
ALTER TABLE api_keys RENAME COLUMN key TO key_hash;

COMMENT ON COLUMN api_keys.key_hash IS 'SHA-256 hex digest of the raw API key. The raw key is shown once at creation and never stored.';
