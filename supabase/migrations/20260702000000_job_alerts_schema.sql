-- ============================================================
-- Job Alerts — Semantic matching + radius-based location
-- Uses pgvector for cosine similarity and Haversine for distance
--
-- GDPR/DSGVO compliance:
--   Art. 5(1)(c) Data minimisation — only position text + city stored
--   Art. 17     Right to erasure  — CASCADE deletes on user removal
--   Art. 25     Privacy by design — RLS on every table
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS vector;

-- ── Haversine distance (km) ─────────────────────────────────
-- Great-circle distance between two lat/lng points on Earth.
CREATE OR REPLACE FUNCTION haversine_km(
  lat1 DOUBLE PRECISION, lng1 DOUBLE PRECISION,
  lat2 DOUBLE PRECISION, lng2 DOUBLE PRECISION
) RETURNS DOUBLE PRECISION
LANGUAGE SQL IMMUTABLE PARALLEL SAFE
AS $$
  SELECT 6371.0 * 2.0 * ASIN(SQRT(
    POWER(SIN(RADIANS(lat2 - lat1) / 2.0), 2) +
    COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
    POWER(SIN(RADIANS(lng2 - lng1) / 2.0), 2)
  ));
$$;

-- ── EMBEDDING CACHE ─────────────────────────────────────────
-- Shared cache for Gemini embeddings of identical position texts.
-- Keyed by SHA-256 hash of the normalised text.
-- Service-role only — never exposed via RLS.

CREATE TABLE IF NOT EXISTS embedding_cache (
  id            UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  text_hash     TEXT              UNIQUE NOT NULL,
  original_text TEXT              NOT NULL,
  embedding     vector(768)       NOT NULL,
  created_at    TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

ALTER TABLE embedding_cache ENABLE ROW LEVEL SECURITY;
-- No policies: accessible only via service role (supabaseAdmin).

-- ── GEOCODE CACHE ───────────────────────────────────────────
-- Caches Nominatim API results so each city is geocoded at most once.
-- Service-role only.

CREATE TABLE IF NOT EXISTS geocode_cache (
  id            UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  city_key      TEXT              UNIQUE NOT NULL,
  display_name  TEXT,
  lat           DOUBLE PRECISION  NOT NULL,
  lng           DOUBLE PRECISION  NOT NULL,
  created_at    TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

ALTER TABLE geocode_cache ENABLE ROW LEVEL SECURITY;
-- No policies: accessible only via service role.

-- ── JOB ALERT PREFERENCES ──────────────────────────────────
-- One row per (user, position). Stores the position embedding
-- and optional location coordinates for radius matching.

CREATE TABLE IF NOT EXISTS job_alert_preferences (
  id                UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID              NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  position_text     TEXT              NOT NULL,
  preferred_location TEXT,                            -- city name, nullable = no location filter
  location_lat      DOUBLE PRECISION,                 -- geocoded latitude
  location_lng      DOUBLE PRECISION,                 -- geocoded longitude
  include_remote    BOOLEAN           NOT NULL DEFAULT TRUE,
  radius_km         INTEGER           NOT NULL DEFAULT 300 CHECK (radius_km BETWEEN 0 AND 1000),
  embedding         vector(768),
  is_active         BOOLEAN           NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, position_text)
);

CREATE INDEX IF NOT EXISTS job_alert_pref_user_idx ON job_alert_preferences(user_id);
CREATE TRIGGER job_alert_pref_updated_at BEFORE UPDATE ON job_alert_preferences
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE job_alert_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "job_alert_pref_owner"
  ON job_alert_preferences FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── CRAWLED JOBS ────────────────────────────────────────────
-- Jobs discovered by the crawler from BA / Arbeitnow / Remotive.
-- Embeddings generated once on insert; never regenerated unless content changes.

CREATE TABLE IF NOT EXISTS crawled_jobs (
  id            UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  source        TEXT              NOT NULL CHECK (source IN ('ba','arbeitnow','remotive')),
  external_id   TEXT,
  title         TEXT              NOT NULL,
  company       TEXT,
  description   TEXT,
  url           TEXT              NOT NULL,
  location      TEXT,
  location_lat  DOUBLE PRECISION,
  location_lng  DOUBLE PRECISION,
  is_remote     BOOLEAN           NOT NULL DEFAULT FALSE,
  posted_at     TIMESTAMPTZ,
  embedding     vector(768),
  created_at    TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  UNIQUE(source, external_id)
);

CREATE INDEX IF NOT EXISTS crawled_jobs_created_idx ON crawled_jobs(created_at DESC);
-- HNSW index for fast cosine similarity queries
CREATE INDEX IF NOT EXISTS crawled_jobs_embedding_idx
  ON crawled_jobs USING hnsw (embedding vector_cosine_ops);

ALTER TABLE crawled_jobs ENABLE ROW LEVEL SECURITY;
-- Authenticated users can read crawled jobs (for alert display).
CREATE POLICY "crawled_jobs_select"
  ON crawled_jobs FOR SELECT
  USING (auth.role() = 'authenticated');
-- Only service role can insert/update (from server functions).

-- ── JOB ALERTS ──────────────────────────────────────────────
-- One alert per (user, crawled_job). Created when a match is found.

CREATE TABLE IF NOT EXISTS job_alerts (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  preference_id   UUID          NOT NULL REFERENCES job_alert_preferences(id) ON DELETE CASCADE,
  crawled_job_id  UUID          NOT NULL REFERENCES crawled_jobs(id) ON DELETE CASCADE,
  similarity      FLOAT         NOT NULL,
  distance_km     FLOAT,
  is_read         BOOLEAN       NOT NULL DEFAULT FALSE,
  is_dismissed    BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, crawled_job_id)
);

CREATE INDEX IF NOT EXISTS job_alerts_user_idx
  ON job_alerts(user_id, is_dismissed, is_read, created_at DESC);

ALTER TABLE job_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "job_alerts_owner_select"
  ON job_alerts FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "job_alerts_owner_update"
  ON job_alerts FOR UPDATE
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "job_alerts_owner_delete"
  ON job_alerts FOR DELETE
  USING (auth.uid() = user_id);

-- ── MATCHING RPC ────────────────────────────────────────────
-- Called by the crawler to find all matches for new jobs against
-- all active user preferences. Combines cosine similarity with
-- Haversine radius filtering.

CREATE OR REPLACE FUNCTION match_new_job(
  p_crawled_job_id UUID,
  p_similarity_threshold FLOAT DEFAULT 0.50,
  p_limit INT DEFAULT 200
) RETURNS TABLE (
  preference_id   UUID,
  user_id         UUID,
  similarity      FLOAT,
  distance_km     FLOAT
)
LANGUAGE SQL STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    pref.id            AS preference_id,
    pref.user_id       AS user_id,
    (1 - (cj.embedding <=> pref.embedding))::FLOAT AS similarity,
    CASE
      WHEN pref.location_lat IS NOT NULL AND cj.location_lat IS NOT NULL
      THEN haversine_km(pref.location_lat, pref.location_lng,
                        cj.location_lat,   cj.location_lng)::FLOAT
      ELSE NULL
    END AS distance_km
  FROM job_alert_preferences pref
  CROSS JOIN crawled_jobs cj
  WHERE cj.id = p_crawled_job_id
    AND pref.is_active = TRUE
    AND pref.embedding IS NOT NULL
    AND cj.embedding IS NOT NULL
    AND (1 - (cj.embedding <=> pref.embedding)) >= p_similarity_threshold
    AND (
      -- No location preference → match all locations
      pref.location_lat IS NULL
      -- Remote jobs match if user opted in
      OR (pref.include_remote = TRUE AND cj.is_remote = TRUE)
      -- Radius check: Haversine distance within user's chosen radius
      OR (
        pref.location_lat IS NOT NULL
        AND cj.location_lat IS NOT NULL
        AND haversine_km(
          pref.location_lat, pref.location_lng,
          cj.location_lat,   cj.location_lng
        ) <= pref.radius_km
      )
    )
  ORDER BY similarity DESC
  LIMIT p_limit;
$$;
