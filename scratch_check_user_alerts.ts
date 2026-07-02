import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log("Checking user alerts alignment...");

  // 1. Get all alerts in database
  const { data: alerts, error: alertsErr } = await supabaseAdmin
    .from('job_alerts')
    .select('id, user_id, similarity, created_at, preference_id');

  if (alertsErr) {
    console.error("Error fetching alerts:", alertsErr.message);
    return;
  }

  console.log(`\nTotal matches in 'job_alerts': ${alerts?.length || 0}`);
  
  if (alerts && alerts.length > 0) {
    const userAlertCounts: Record<string, number> = {};
    for (const a of alerts) {
      userAlertCounts[a.user_id] = (userAlertCounts[a.user_id] || 0) + 1;
    }
    console.log("Alert counts per User ID:");
    for (const [uid, cnt] of Object.entries(userAlertCounts)) {
      console.log(`- User: ${uid} -> ${cnt} alerts`);
    }
  }

  // 2. Get all preferences and check their owners
  const { data: prefs, error: prefsErr } = await supabaseAdmin
    .from('job_alert_preferences')
    .select('id, user_id, position_text');

  if (prefsErr) {
    console.error("Error fetching preferences:", prefsErr.message);
    return;
  }

  console.log(`\nTotal preferences in 'job_alert_preferences': ${prefs?.length || 0}`);
  if (prefs && prefs.length > 0) {
    const userPrefCounts: Record<string, number> = {};
    for (const p of prefs) {
      userPrefCounts[p.user_id] = (userPrefCounts[p.user_id] || 0) + 1;
      console.log(`- Pref: "${p.position_text}" (ID: ${p.id}) owned by User ID: ${p.user_id}`);
    }
  }

  // 3. Get all auth users to find their email/emails
  const { data: { users }, error: usersErr } = await supabaseAdmin.auth.admin.listUsers();
  if (usersErr) {
    console.error("Error listing auth users:", usersErr.message);
    return;
  }

  console.log(`\nAuth Users in system: ${users?.length || 0}`);
  for (const u of users) {
    console.log(`- Email: ${u.email} (ID: ${u.id})`);
  }
}

run().catch(console.error);
