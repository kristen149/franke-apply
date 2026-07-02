import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log("Testing PostgREST select query...");

  // Run the exact select query from getJobAlerts
  const { data, error } = await supabaseAdmin
    .from("job_alerts")
    .select(
      `
      id, similarity, distance_km, is_read, created_at,
      job_alert_preferences!inner(position_text),
      crawled_jobs!inner(id, title, company, url, location, is_remote, source, posted_at)
    `
    )
    .limit(5);

  if (error) {
    console.error("PostgREST query FAILED:", error.message, error.details, error.hint);
  } else {
    console.log("PostgREST query SUCCESSFUL. Fetched records count:", data?.length);
    console.log("Sample record:", JSON.stringify(data?.[0], null, 2));
  }
}

run().catch(console.error);
