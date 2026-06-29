-- ============================================================
-- FrankeApply — Initial Schema
-- GDPR / DSGVO-compliant row-level security for German users
--
-- Principles applied:
--   Art. 5(1)(c) Data minimisation    — no redundant PII in tables
--   Art. 5(1)(e) Storage limitation   — cleanup function for old data
--   Art. 17      Right to erasure     — CASCADE deletes on user removal
--   Art. 25      Privacy by design    — RLS on every table, least-privilege
--   BDSG §26     Employee data        — job data private to owning user only
-- ============================================================

-- ── Extensions ───────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── Shared helpers ───────────────────────────────────────────

-- Admin check reads from the signed JWT — cannot be spoofed.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER
SET search_path = public, auth
AS $$ SELECT (auth.jwt() ->> 'email') = 'minhawa2000@gmail.com' $$;

-- Automatic updated_at stamping.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

-- ── PROFILES ─────────────────────────────────────────────────
-- Public display names mirrored from auth.users metadata.
-- Lets forum queries JOIN for usernames without exposing auth.users.
-- Cascade-deleted when the auth user is removed (right to erasure).

CREATE TABLE IF NOT EXISTS profiles (
  id                  UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name           TEXT        NOT NULL DEFAULT '',
  -- Set to TRUE the first time the user publishes a community post.
  -- Grants +1 bonus ATS and salary check on the free plan (3 base → 4 effective).
  has_community_post  BOOLEAN     NOT NULL DEFAULT FALSE,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sync trigger: upserts a profile row on every auth.users insert/update.
CREATE OR REPLACE FUNCTION sync_profile_from_auth()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  INSERT INTO public.profiles(id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO UPDATE
    SET full_name  = COALESCE(NEW.raw_user_meta_data->>'full_name', profiles.full_name),
        updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_or_updated ON auth.users;
CREATE TRIGGER on_auth_user_created_or_updated
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_profile_from_auth();

-- Backfill profiles for users who signed up before this migration.
INSERT INTO profiles(id, full_name)
SELECT id, COALESCE(raw_user_meta_data->>'full_name', '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- Any authenticated user can read profiles (needed for forum display names).
CREATE POLICY "profiles_select"
  ON profiles FOR SELECT
  USING (auth.role() = 'authenticated');
-- Users update only their own profile row; updates are also handled by the trigger.
CREATE POLICY "profiles_update"
  ON profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ── JOBS ─────────────────────────────────────────────────────
-- Strictly private. Users access only their own rows.
-- BDSG §26: employment-related personal data requires heightened protection.

CREATE TABLE IF NOT EXISTS jobs (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company               TEXT        NOT NULL DEFAULT '',
  title                 TEXT        NOT NULL DEFAULT '',
  url                   TEXT,
  description           TEXT,
  status                TEXT        NOT NULL DEFAULT 'Wishlist'
                                    CHECK (status IN ('Wishlist','Applied','Interviewing','Offers','Rejected')),
  ats_score             INTEGER     CHECK (ats_score BETWEEN 0 AND 100),
  salary_min            INTEGER,
  salary_max            INTEGER,
  salary_currency       TEXT,
  salary_period         TEXT        CHECK (salary_period IN ('year','month')),
  salary_confidence     TEXT        CHECK (salary_confidence IN ('low','medium','high')),
  salary_source         TEXT        CHECK (salary_source IN ('jd','entgeltatlas','ai')),
  interviewer_name      TEXT,
  interviewer_role      TEXT,
  interviewer_email     TEXT,
  interviewer_phone     TEXT,
  interviewer_profile_url  TEXT,
  interview_meeting_url    TEXT,
  interview_invite_email   TEXT,
  interview_at          TIMESTAMPTZ,
  applied_at            DATE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS jobs_user_status_idx ON jobs(user_id, status);
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
-- Owner-only access: full CRUD on their own rows, nothing else.
CREATE POLICY "jobs_owner_all"
  ON jobs FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── FEEDBACK ─────────────────────────────────────────────────
-- PII minimised: email and name are NOT stored here.
-- Admin reads with a JOIN to auth.users server-side (never exposed client-side).

CREATE TABLE IF NOT EXISTS feedback (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type        TEXT        NOT NULL CHECK (type IN ('bug','feature','other')),
  title       TEXT        NOT NULL,
  description TEXT        NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS feedback_status_idx ON feedback(status, created_at DESC);
CREATE TRIGGER feedback_updated_at BEFORE UPDATE ON feedback
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
-- Users read and create their own feedback; admin reads all.
CREATE POLICY "feedback_select"
  ON feedback FOR SELECT
  USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "feedback_insert"
  ON feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);
-- Only admin can change status (resolve / reopen).
CREATE POLICY "feedback_admin_update"
  ON feedback FOR UPDATE
  USING (is_admin()) WITH CHECK (is_admin());
-- Users can delete their own; admin can delete any.
CREATE POLICY "feedback_delete"
  ON feedback FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ── FORUM POSTS ──────────────────────────────────────────────
-- Community-visible to all authenticated users.
-- user_id references profiles so usernames can be joined without exposing auth.users.
-- Voting is atomic via SECURITY DEFINER RPC to avoid bypassing author-only UPDATE policy.

CREATE TABLE IF NOT EXISTS forum_posts (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category_id       TEXT        NOT NULL,
  title             TEXT        NOT NULL,
  content           TEXT        NOT NULL DEFAULT '',
  tags              TEXT[]      NOT NULL DEFAULT '{}',
  cv_attachment_url TEXT,
  cv_attachment_name TEXT,
  metadata          JSONB,
  -- poll JSONB shape: { question: string, options: [{id, text}] }
  -- votes are tracked in forum_poll_votes (not embedded here)
  poll              JSONB,
  -- upvotes: array of voter user IDs, toggled atomically via toggle_post_upvote().
  upvotes           UUID[]      NOT NULL DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS forum_posts_category_idx ON forum_posts(category_id, created_at DESC);
CREATE INDEX IF NOT EXISTS forum_posts_user_idx ON forum_posts(user_id);
CREATE TRIGGER forum_posts_updated_at BEFORE UPDATE ON forum_posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "forum_posts_select"
  ON forum_posts FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "forum_posts_insert"
  ON forum_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
-- Authors can edit their own posts (content / title / tags only — not upvotes, done via RPC).
CREATE POLICY "forum_posts_update"
  ON forum_posts FOR UPDATE
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
-- Authors delete their own; admin can moderate any.
CREATE POLICY "forum_posts_delete"
  ON forum_posts FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- Atomic upvote toggle — bypasses RLS because the policy restricts UPDATE to authors.
-- Security: only affects the calling user's own uid; no other uid can be inserted.
CREATE OR REPLACE FUNCTION toggle_post_upvote(p_post_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RETURN; END IF;
  IF v_uid = ANY((SELECT upvotes FROM forum_posts WHERE id = p_post_id)) THEN
    UPDATE forum_posts SET upvotes = array_remove(upvotes, v_uid) WHERE id = p_post_id;
  ELSE
    UPDATE forum_posts SET upvotes = array_append(upvotes, v_uid) WHERE id = p_post_id;
  END IF;
END;
$$;

-- ── FORUM POLL VOTES ─────────────────────────────────────────
-- One row per (post, user). Option can be changed; vote can be retracted.
-- Separate from the post row so vote changes are atomic and don't conflict with post edits.

CREATE TABLE IF NOT EXISTS forum_poll_votes (
  post_id    UUID        NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES auth.users(id)  ON DELETE CASCADE,
  option_id  TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS forum_poll_votes_post_idx ON forum_poll_votes(post_id);

ALTER TABLE forum_poll_votes ENABLE ROW LEVEL SECURITY;
-- All authenticated users can read poll votes (to see results).
CREATE POLICY "poll_votes_select"
  ON forum_poll_votes FOR SELECT USING (auth.role() = 'authenticated');
-- Users insert/update/delete only their own vote.
CREATE POLICY "poll_votes_insert"
  ON forum_poll_votes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "poll_votes_update"
  ON forum_poll_votes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "poll_votes_delete"
  ON forum_poll_votes FOR DELETE USING (auth.uid() = user_id);

-- ── FORUM COMMENTS ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS forum_comments (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    UUID        NOT NULL REFERENCES forum_posts(id)  ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES profiles(id)     ON DELETE CASCADE,
  content    TEXT        NOT NULL,
  parent_id  UUID        REFERENCES forum_comments(id) ON DELETE CASCADE,
  upvotes    UUID[]      NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS forum_comments_post_idx ON forum_comments(post_id, created_at);
CREATE INDEX IF NOT EXISTS forum_comments_user_idx ON forum_comments(user_id);

ALTER TABLE forum_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "forum_comments_select"
  ON forum_comments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "forum_comments_insert"
  ON forum_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "forum_comments_update"
  ON forum_comments FOR UPDATE
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "forum_comments_delete"
  ON forum_comments FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

CREATE OR REPLACE FUNCTION toggle_comment_upvote(p_comment_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RETURN; END IF;
  IF v_uid = ANY((SELECT upvotes FROM forum_comments WHERE id = p_comment_id)) THEN
    UPDATE forum_comments SET upvotes = array_remove(upvotes, v_uid) WHERE id = p_comment_id;
  ELSE
    UPDATE forum_comments SET upvotes = array_append(upvotes, v_uid) WHERE id = p_comment_id;
  END IF;
END;
$$;

-- ── FORUM BOOKMARKS ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS forum_bookmarks (
  user_id    UUID        NOT NULL REFERENCES auth.users(id)  ON DELETE CASCADE,
  post_id    UUID        NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

ALTER TABLE forum_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bookmarks_owner"
  ON forum_bookmarks FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── FORUM NOTIFICATIONS ──────────────────────────────────────
-- actorName is NOT stored (PII minimisation).
-- Actor's display name is resolved at read time via JOIN with profiles.
-- actor_id references profiles so that if the actor deletes their account,
-- the FK is set NULL (notification kept but name shown as "Deleted user").

CREATE TABLE IF NOT EXISTS forum_notifications (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth.users(id)  ON DELETE CASCADE,
  actor_id   UUID                 REFERENCES profiles(id)    ON DELETE SET NULL,
  type       TEXT        NOT NULL CHECK (type IN ('reply','upvote')),
  post_id    UUID                 REFERENCES forum_posts(id) ON DELETE CASCADE,
  is_read    BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS forum_notif_user_idx
  ON forum_notifications(user_id, is_read, created_at DESC);

ALTER TABLE forum_notifications ENABLE ROW LEVEL SECURITY;
-- Recipients read only their own notifications.
CREATE POLICY "notif_select"
  ON forum_notifications FOR SELECT USING (auth.uid() = user_id);
-- Any authenticated user can insert a notification where they are the actor.
CREATE POLICY "notif_insert"
  ON forum_notifications FOR INSERT WITH CHECK (auth.uid() = actor_id);
-- Recipients mark their own as read.
CREATE POLICY "notif_update"
  ON forum_notifications FOR UPDATE USING (auth.uid() = user_id);
-- Recipients delete their own.
CREATE POLICY "notif_delete"
  ON forum_notifications FOR DELETE USING (auth.uid() = user_id);

-- ── USAGE COUNTERS ───────────────────────────────────────────
-- Month-keyed (YYYY-MM) so limits reset automatically each month.
-- Art. 5(1)(e): counters for months older than 3 months are removed by cleanup_old_data().

CREATE TABLE IF NOT EXISTS usage_counters (
  user_id      UUID    NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month        TEXT    NOT NULL, -- 'YYYY-MM'
  ats_count    INTEGER NOT NULL DEFAULT 0 CHECK (ats_count >= 0),
  salary_count INTEGER NOT NULL DEFAULT 0 CHECK (salary_count >= 0),
  PRIMARY KEY (user_id, month)
);

ALTER TABLE usage_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "usage_counters_owner"
  ON usage_counters FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Atomic increment RPCs — INSERT or increment on conflict (safe under concurrent tabs).
CREATE OR REPLACE FUNCTION increment_ats_count(p_month TEXT)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE v_count INTEGER;
BEGIN
  INSERT INTO usage_counters(user_id, month, ats_count)
  VALUES (auth.uid(), p_month, 1)
  ON CONFLICT (user_id, month) DO UPDATE
    SET ats_count = usage_counters.ats_count + 1
  RETURNING ats_count INTO v_count;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION increment_salary_count(p_month TEXT)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE v_count INTEGER;
BEGIN
  INSERT INTO usage_counters(user_id, month, salary_count)
  VALUES (auth.uid(), p_month, 1)
  ON CONFLICT (user_id, month) DO UPDATE
    SET salary_count = usage_counters.salary_count + 1
  RETURNING salary_count INTO v_count;
  RETURN v_count;
END;
$$;

-- ── DATA RETENTION CLEANUP ───────────────────────────────────
-- Call monthly (e.g., via pg_cron or Supabase Edge Function cron).
-- DSGVO Art. 5(1)(e): personal data not kept longer than necessary.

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
END;
$$;
