-- Add notified_at field for tracking emailed alerts
ALTER TABLE job_alerts ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ DEFAULT NULL;

-- Index to quickly query un-notified alerts
CREATE INDEX IF NOT EXISTS job_alerts_unnotified_idx 
  ON job_alerts(user_id, created_at DESC) 
  WHERE notified_at IS NULL AND is_dismissed = FALSE;

-- Table to track when notification checks were executed
CREATE TABLE IF NOT EXISTS notification_runs (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  ran_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Index on runs to quickly find the latest run
CREATE INDEX IF NOT EXISTS notification_runs_ran_at_idx ON notification_runs(ran_at DESC);

-- Update cleanup_old_data to automatically prune crawled jobs older than 2 months
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Usage counters: keep only current and previous 2 months.
  DELETE FROM usage_counters
  WHERE month < TO_CHAR(NOW() - INTERVAL '3 months', 'YYYY-MM');

  -- Forum notifications: remove read notifications older than 90 days.
  DELETE FROM forum_notifications
  WHERE is_read = TRUE AND created_at < NOW() - INTERVAL '90 days';

  -- Crawled jobs: remove jobs older than 2 months (ON DELETE CASCADE removes associated alerts)
  DELETE FROM crawled_jobs
  WHERE posted_at < NOW() - INTERVAL '2 months'
     OR (posted_at IS NULL AND created_at < NOW() - INTERVAL '2 months');
END;
$$;
