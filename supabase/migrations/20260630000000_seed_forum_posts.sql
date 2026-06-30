-- ============================================================
-- Seed Forum Posts & System Profiles
-- Drops the profiles -> auth.users foreign key constraint to allow
-- system posts creator profiles while keeping GDPR cascade deletes intact via trigger.
-- ============================================================

-- 1. Drop foreign key constraint on profiles so we can insert system profiles without auth.users accounts
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Create trigger-based cascade delete to maintain GDPR right to erasure
CREATE OR REPLACE FUNCTION public.delete_profile_on_auth_delete()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  DELETE FROM public.profiles WHERE id = OLD.id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_deleted ON auth.users;
CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.delete_profile_on_auth_delete();

-- 3. Insert system profiles for the default seed posts authors
INSERT INTO public.profiles (id, full_name, has_community_post)
VALUES 
  ('e0000000-0000-0000-0000-000000000001', 'Franke Apply Team', TRUE),
  ('e0000000-0000-0000-0000-000000000002', 'Judy Li', TRUE),
  ('e0000000-0000-0000-0000-000000000003', 'Alex Mercer', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 4. Insert default/seed forum posts into the public database
INSERT INTO public.forum_posts (id, user_id, category_id, title, content, tags, upvotes, created_at, updated_at)
VALUES 
(
  'e0000000-0000-0000-0000-000000000011', -- post ID (Welcome)
  'e0000000-0000-0000-0000-000000000001', -- Franke Apply Team
  'general',
  'Welcome to the Franke Apply Forum!',
  '<p>Welcome! The <strong>Franke Apply Team</strong> is building a vibrant, supportive community for job seekers and professionals navigating their career development journey.</p><p>Our platform is designed to foster a constructive feedback culture and a friendly, collaborative environment where members can learn from each other, share experiences, and grow together.</p><p>We encourage everyone to actively participate, ask questions, exchange insights, and support fellow members. No question is too small, and every contribution matters.</p><p>To maintain a healthy and inclusive space, we stand by the following principles:</p><ul><li><strong>No judgment</strong> – Everyone is at a different stage in their journey</li><li><strong>No toxicity</strong> – Respectful and positive communication only</li><li><strong>No discrimination</strong> – We welcome all backgrounds, regardless of nationality, gender, or sexual orientation</li><li><strong>Constructive feedback only</strong> – Help others improve with kindness and clarity</li></ul><p>This is more than just a platform, it’s a community where people uplift each other and grow together in their careers.</p><p>Feel free to join the conversation and be part of a supportive network that truly cares.</p>',
  '{}',
  -- 5 mock upvote UUIDs
  '{"e0000000-0000-0000-0000-000000000101", "e0000000-0000-0000-0000-000000000102", "e0000000-0000-0000-0000-000000000103", "e0000000-0000-0000-0000-000000000104", "e0000000-0000-0000-0000-000000000105"}',
  '2026-05-29 10:00:00+00',
  '2026-05-29 10:00:00+00'
),
(
  'e0000000-0000-0000-0000-000000000012', -- post ID (72 applications)
  'e0000000-0000-0000-0000-000000000003', -- Alex Mercer
  'general',
  '72 applications, 3 interviews, 1 offer, finally got a job in Germany',
  '<p>Hi Franconian! I''m happy to share that after 72 applications and 3 interviews, frustrating time, I finally received an offer and landed a first job after graduation in Germany </p><p>It was a grueling journey, but the job application tracker was an absolute lifesaver. It really helped me better manage my job application journey, stay organized, and keep track of every interview stage without losing my mind.</p><p>Here is a screenshot of my board</p><img src="/mock-tracker.png" alt="Job tracker board showing 72 applied, 3 interviewing, 1 offer" style="width: 100%; border-radius: 0.75rem; border: 1px solid var(--border); margin-top: 1rem; margin-bottom: 1rem; box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);" /><p>Don''t give up! Keep applying and tracking your progress. Good luck to everyone else on the hunt </p>',
  '{"Success Story", "Motivation", "first-job"}',
  -- 24 mock upvote UUIDs
  '{"e0000000-0000-0000-0000-000000000101", "e0000000-0000-0000-0000-000000000102", "e0000000-0000-0000-0000-000000000103", "e0000000-0000-0000-0000-000000000104", "e0000000-0000-0000-0000-000000000105", "e0000000-0000-0000-0000-000000000106", "e0000000-0000-0000-0000-000000000107", "e0000000-0000-0000-0000-000000000108", "e0000000-0000-0000-0000-000000000109", "e0000000-0000-0000-0000-000000000110", "e0000000-0000-0000-0000-000000000111", "e0000000-0000-0000-0000-000000000112", "e0000000-0000-0000-0000-000000000113", "e0000000-0000-0000-0000-000000000114", "e0000000-0000-0000-0000-000000000115", "e0000000-0000-0000-0000-000000000116", "e0000000-0000-0000-0000-000000000117", "e0000000-0000-0000-0000-000000000118", "e0000000-0000-0000-0000-000000000119", "e0000000-0000-0000-0000-000000000120", "e0000000-0000-0000-0000-000000000121", "e0000000-0000-0000-0000-000000000122", "e0000000-0000-0000-0000-000000000123", "e0000000-0000-0000-0000-000000000124"}',
  NOW() - INTERVAL '2 hours',
  NOW() - INTERVAL '2 hours'
),
(
  'e0000000-0000-0000-0000-000000000013', -- post ID (ATS / Course)
  'e0000000-0000-0000-0000-000000000002', -- Judy Li
  'general',
  'How I benefit from ATS Matching and Course Recommendation',
  '<p>I just wanted to share how helpful the ATS Score and course recommendation features have been for me. As an international student in Germany, searching for an english working student job can be incredibly overwhelming.</p><p>The ATS match tool clearly structured what was missing from my original CV compared to the job descriptions. For example, it immediately pointed out that I lacked specific ''Azure AI'' keywords. Based on its course recommendations, I am going to take an Azure AI certification now.</p><img src="/mock-ats.png" alt="ATS Match Score showing 78% Match with missing Azure AI keywords" style="width: 100%; border-radius: 0.75rem; border: 1px solid var(--border); margin-top: 1rem; margin-bottom: 1rem; box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);" /><p>For any expats or international students here, I highly recommend using this to get structured orientation on how your CV actually aligns with German job requirements</p>',
  '{"ATS Score", "Course Recommendation", "International Student"}',
  -- 18 mock upvote UUIDs
  '{"e0000000-0000-0000-0000-000000000101", "e0000000-0000-0000-0000-000000000102", "e0000000-0000-0000-0000-000000000103", "e0000000-0000-0000-0000-000000000104", "e0000000-0000-0000-0000-000000000105", "e0000000-0000-0000-0000-000000000106", "e0000000-0000-0000-0000-000000000107", "e0000000-0000-0000-0000-000000000108", "e0000000-0000-0000-0000-000000000109", "e0000000-0000-0000-0000-000000000110", "e0000000-0000-0000-0000-000000000111", "e0000000-0000-0000-0000-000000000112", "e0000000-0000-0000-0000-000000000113", "e0000000-0000-0000-0000-000000000114", "e0000000-0000-0000-0000-000000000115", "e0000000-0000-0000-0000-000000000116", "e0000000-0000-0000-0000-000000000117", "e0000000-0000-0000-0000-000000000118"}',
  '2026-06-15 14:30:00+00',
  '2026-06-15 14:30:00+00'
)
ON CONFLICT (id) DO NOTHING;
