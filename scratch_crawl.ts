import { createClient } from "@supabase/supabase-js";
import { crawlAndMatchJobsInternal } from "./src/lib/jobAlerts.functions";

async function run() {
  const dbUrl = process.env.SUPABASE_URL;
  const dbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!dbUrl || !dbKey) {
    console.error("Missing Supabase URL or Service Role Key in environment variables!");
    return;
  }

  const admin = createClient(dbUrl, dbKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    }
  });

  console.log("------------------------------------------------------------");
  console.log("⚙️ Starting Daily Background Crawl Job");
  console.log("------------------------------------------------------------");

  // 1. Fetch all active job alert preferences
  console.log("📊 Fetching active job alert preferences...");
  const { data: preferences, error: prefErr } = await admin
    .from("job_alert_preferences")
    .select("position_text, preferred_location")
    .eq("is_active", true);

  if (prefErr) {
    console.error("❌ Failed to fetch alert preferences:", prefErr.message);
    return;
  }

  console.log(`🔍 Found ${preferences?.length || 0} active alert preference queries.`);

  // Group or deduplicate search queries to avoid redundant API queries
  const seenQueries = new Set<string>();
  const uniqueQueries: typeof preferences = [];

  for (const pref of preferences || []) {
    const key = `${pref.position_text.toLowerCase()}|${(pref.preferred_location || "").toLowerCase()}`;
    if (!seenQueries.has(key)) {
      seenQueries.add(key);
      uniqueQueries.push(pref);
    }
  }

  console.log(`🚀 Deduplicated to ${uniqueQueries.length} unique crawling operations.`);

  let totalFetched = 0;
  let totalInserted = 0;
  let totalAlerts = 0;

  // 2. Loop through and execute crawling operations
  for (let i = 0; i < uniqueQueries.length; i++) {
    const query = uniqueQueries[i];
    console.log(`\n[Crawl ${i + 1}/${uniqueQueries.length}]: Role: "${query.position_text}", Location: "${query.preferred_location || "Anywhere"}"`);
    try {
      const result = await crawlAndMatchJobsInternal(
        admin,
        query.position_text,
        query.preferred_location || undefined
      );
      totalFetched += result.jobsFetched;
      totalInserted += result.jobsInserted;
      totalAlerts += result.alertsCreated;
      console.log(`✅ Success: Fetched ${result.jobsFetched} jobs, Inserted ${result.jobsInserted} new jobs, Matched ${result.alertsCreated} user alerts.`);
    } catch (e: any) {
      console.error(`❌ Failed crawling query for "${query.position_text}":`, e?.message || e);
    }
  }

  console.log("\n------------------------------------------------------------");
  console.log("🏁 Daily crawl complete!");
  console.log(`📊 Summary:
   - Total Jobs Fetched from APIs: ${totalFetched}
   - New Jobs Inserted in DB:      ${totalInserted}
   - New User Alert Matches:       ${totalAlerts}`);
  console.log("------------------------------------------------------------");
}

run().catch(console.error);
