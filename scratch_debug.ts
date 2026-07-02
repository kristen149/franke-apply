import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log("Starting diagnostic similarity check...");
  
  // 1. Get all preferences
  const { data: prefs } = await supabaseAdmin
    .from('job_alert_preferences')
    .select('id, position_text, embedding, location_lat, location_lng, preferred_location');
    
  if (!prefs || prefs.length === 0) {
    console.log("No preferences found in database.");
    return;
  }
  
  console.log("Found preferences in database:");
  for (const p of prefs) {
    console.log(`- "${p.position_text}" (Location: ${p.preferred_location}, Coords: ${p.location_lat != null ? 'Yes' : 'No'})`);
  }
  
  const pref = prefs[0];
  console.log(`Using first preference: "${pref.position_text}"`);

  // 2. Fetch some jobs and calculate similarity
  const { data: jobs, error } = await supabaseAdmin
    .from('crawled_jobs')
    .select('id, title, company, location, location_lat, location_lng, is_remote, embedding')
    .limit(100);

  if (error) {
    console.error("Error fetching jobs:", error.message);
    return;
  }

  console.log(`Found ${jobs?.length || 0} total crawled jobs in database. Listing top 15 similarities:`);

  const results = [];
  
  // Let's parse the pref embedding
  const prefEmb = typeof pref.embedding === 'string' 
    ? JSON.parse(pref.embedding.replace(/^\[/, '[').replace(/\]$/, ']')) as number[]
    : pref.embedding as unknown as number[];

  for (const job of jobs) {
    if (!job.embedding) continue;
    
    const jobEmb = typeof job.embedding === 'string'
      ? JSON.parse(job.embedding.replace(/^\[/, '[').replace(/\]$/, ']')) as number[]
      : job.embedding as unknown as number[];
      
    // Calculate cosine similarity manually: A . B / (|A| * |B|)
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < prefEmb.length; i++) {
      dot += prefEmb[i] * jobEmb[i];
      normA += prefEmb[i] * prefEmb[i];
      normB += jobEmb[i] * jobEmb[i];
    }
    const similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
    
    results.push({
      title: job.title,
      company: job.company,
      location: job.location,
      is_remote: job.is_remote,
      lat: job.location_lat,
      lng: job.location_lng,
      similarity
    });
  }

  results.sort((a, b) => b.similarity - a.similarity);

  for (const r of results.slice(0, 15)) {
    console.log(`- Job: "${r.title}" @ "${r.company}" (${r.location}, Remote: ${r.is_remote}, Coords: ${r.lat != null ? 'Yes' : 'No'})`);
    console.log(`  Similarity: ${(r.similarity * 100).toFixed(1)}%`);
  }
}

run().catch(console.error);
