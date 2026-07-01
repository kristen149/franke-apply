-- Migration to add photo_url to cv_personal_info
ALTER TABLE cv_personal_info ADD COLUMN IF NOT EXISTS photo_url TEXT;
