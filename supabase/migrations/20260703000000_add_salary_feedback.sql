ALTER TABLE jobs ADD COLUMN salary_feedback TEXT CHECK (salary_feedback IN ('match', 'lower'));
