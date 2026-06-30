-- ============================================================
-- 1ClickApply / Europass CV Schema
-- GDPR-compliant CV data storage for Chrome Extension Auto-fill
-- ============================================================

-- ── CV PERSONAL INFO ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_personal_info (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name      TEXT        NOT NULL DEFAULT '',
  last_name       TEXT        NOT NULL DEFAULT '',
  email           TEXT        NOT NULL DEFAULT '',
  phone           TEXT        NOT NULL DEFAULT '',
  address_line    TEXT        NOT NULL DEFAULT '',
  city            TEXT        NOT NULL DEFAULT '',
  postal_code     TEXT        NOT NULL DEFAULT '',
  country         TEXT        NOT NULL DEFAULT '',
  date_of_birth   DATE,
  gender          TEXT,
  nationality     TEXT,
  website         TEXT,
  linkedin_url    TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER cv_personal_info_updated_at BEFORE UPDATE ON cv_personal_info
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE cv_personal_info ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cv_personal_info_owner" ON cv_personal_info
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── CV EXPERIENCE ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_experience (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           TEXT        NOT NULL,
  employer        TEXT        NOT NULL,
  city            TEXT,
  country         TEXT,
  start_date      DATE        NOT NULL,
  end_date        DATE,
  is_current      BOOLEAN     NOT NULL DEFAULT FALSE,
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX cv_experience_user_idx ON cv_experience(user_id, start_date DESC);
CREATE TRIGGER cv_experience_updated_at BEFORE UPDATE ON cv_experience
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE cv_experience ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cv_experience_owner" ON cv_experience
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── CV EDUCATION ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_education (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           TEXT        NOT NULL,
  institution     TEXT        NOT NULL,
  city            TEXT,
  country         TEXT,
  start_date      DATE        NOT NULL,
  end_date        DATE,
  is_current      BOOLEAN     NOT NULL DEFAULT FALSE,
  description     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX cv_education_user_idx ON cv_education(user_id, start_date DESC);
CREATE TRIGGER cv_education_updated_at BEFORE UPDATE ON cv_education
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE cv_education ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cv_education_owner" ON cv_education
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── CV SKILLS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_skills (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT        NOT NULL,
  level           TEXT        CHECK (level IN ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX cv_skills_user_idx ON cv_skills(user_id);
ALTER TABLE cv_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cv_skills_owner" ON cv_skills
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── CV LANGUAGES ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_languages (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  language        TEXT        NOT NULL,
  proficiency     TEXT        CHECK (proficiency IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'Native')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX cv_languages_user_idx ON cv_languages(user_id);
ALTER TABLE cv_languages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cv_languages_owner" ON cv_languages
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
