-- Enable pg_trgm extension for trigram similarity
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Redefine match_new_job to use native Postgres string matching
CREATE OR REPLACE FUNCTION match_new_job(
  p_crawled_job_id UUID,
  p_similarity_threshold FLOAT DEFAULT 0.30,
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
    -- If the title contains the preference keyword as a whole word, assign 0.80 similarity.
    -- Otherwise, use pg_trgm similarity.
    CASE 
      WHEN lower(cj.title) ~* ('\y' || regexp_replace(pref.position_text, '([^a-zA-Z0-9\s])', '\\\1', 'g') || '\y')
      THEN 0.80::FLOAT
      ELSE similarity(lower(cj.title), lower(pref.position_text))::FLOAT
    END AS similarity,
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
    -- Match if trigram similarity passes threshold OR it has a whole-word match
    AND (
      similarity(lower(cj.title), lower(pref.position_text)) >= p_similarity_threshold
      OR lower(cj.title) ~* ('\y' || regexp_replace(pref.position_text, '([^a-zA-Z0-9\s])', '\\\1', 'g') || '\y')
    )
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
