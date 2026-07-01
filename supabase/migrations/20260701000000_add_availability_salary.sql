ALTER TABLE cv_personal_info 
  ADD COLUMN IF NOT EXISTS availability DATE,
  ADD COLUMN IF NOT EXISTS salary_expectation INTEGER;
