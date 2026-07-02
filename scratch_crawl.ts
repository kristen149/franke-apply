import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ─── Bundesagentur für Arbeit API ─────────────────────────────────────────────

type BAJobRaw = {
  refnr: string;
  titel?: string;
  arbeitgeber?: string;
  arbeitsort?: { ort?: string };
  externeUrl?: string | null;
  aktuelleVeroeffentlichungsdatum?: string;
  modifikationsTimestamp?: number;
};

async function getBAToken(): Promise<string> {
  try {
    const res = await fetch("https://rest.arbeitsagentur.de/oauth/getunrestricted", {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (res.ok) {
      const d = await res.json() as { access_token?: string };
      if (d.access_token) return d.access_token;
    }
  } catch {
    /* fall through */
  }
  return "jobboerse-jobsuche";
}

async function fetchBAJobs(role: string, location: string): Promise<any[]> {
  const qs = new URLSearchParams({ was: role, size: "30" });
  if (location) qs.set("wo", location);
  const token = await getBAToken();
  const authHeaders: Record<string, string> =
    token === "jobboerse-jobsuche"
      ? { "X-API-Key": "jobboerse-jobsuche" }
      : { Authorization: `Bearer ${token}` };

  for (const ver of ["v4", "v3"] as const) {
    try {
      const res = await fetch(
        `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/${ver}/jobs?${qs}`,
        { headers: { ...authHeaders, Accept: "application/json", "User-Agent": UA } },
      );
      if (!res.ok) continue;
      const data = await res.json() as { stellenangebote?: BAJobRaw[] };
      const jobs = Array.isArray(data.stellenangebote) ? data.stellenangebote : [];
      if (jobs.length > 0) {
        return jobs.map(j => {
          const url = j.externeUrl?.trim() || `https://www.arbeitsagentur.de/jobsuche/jobdetail/${j.refnr}`;
          const postedAt = j.aktuelleVeroeffentlichungsdatum
            ? new Date(j.aktuelleVeroeffentlichungsdatum).toISOString()
            : j.modifikationsTimestamp
              ? new Date(j.modifikationsTimestamp).toISOString()
              : null;
          return {
            company: j.arbeitgeber || "",
            title: j.titel || "Position",
            url,
            description: "",
            source: "ba",
            location: j.arbeitsort?.ort || null,
            postedAt,
          };
        });
      }
    } catch {
      /* try next version */
    }
  }
  return [];
}

async function fetchArbeitnowJobs(role: string, location: string) {
  const qs = new URLSearchParams({ search: role });
  if (location) qs.set("location", location);
  try {
    const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?${qs}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json() as any;
    if (!Array.isArray(data.data)) return [];
    return data.data.slice(0, 20).map((j: any) => ({
      company: j.company_name,
      title: j.title,
      url: j.url,
      description: j.description ? stripTags(j.description).slice(0, 200) : "",
      source: "arbeitnow",
      location: j.location || null,
      postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : null,
    }));
  } catch {
    return [];
  }
}

async function fetchRemotiveJobs(role: string) {
  try {
    const res = await fetch(
      `https://remotive.com/api/remote-jobs?${new URLSearchParams({ search: role, limit: "20" })}`,
      { headers: { "User-Agent": UA, Accept: "application/json" } }
    );
    if (!res.ok) return [];
    const data = await res.json() as any;
    if (!Array.isArray(data.jobs)) return [];
    return data.jobs.slice(0, 15).map((j: any) => ({
      company: j.company_name,
      title: j.title,
      url: j.url,
      description: j.description ? stripTags(j.description).slice(0, 200) : "",
      source: "remotive",
      location: j.candidate_required_location || "Remote",
      postedAt: j.publication_date ? new Date(j.publication_date).toISOString() : null,
    }));
  } catch {
    return [];
  }
}

async function run() {
  console.log("Starting manual crawl simulation with BA API...");
  
  // 1. Fetch user preferences
  const { data: prefs, error: prefErr } = await supabaseAdmin
    .from('job_alert_preferences')
    .select('*')
    .eq('is_active', true);
    
  if (prefErr) {
    console.error("Error fetching preferences:", prefErr.message);
    return;
  }
  
  console.log(`Found ${prefs?.length || 0} active preferences in database.`);
  if (!prefs || prefs.length === 0) {
    console.log("No active job preferences found in the database. Please add one first on the Dashboard!");
    return;
  }
  
  for (const pref of prefs) {
    console.log(`\nProcessing preference: "${pref.position_text}" (Location: ${pref.preferred_location || 'Any'}, Radius: ${pref.radius_km}km, Include Remote: ${pref.include_remote})`);
    
    try {
      const [baJobs, arbeitnowJobs, remoteJobs] = await Promise.all([
        fetchBAJobs(pref.position_text, pref.preferred_location || ""),
        fetchArbeitnowJobs(pref.position_text, pref.preferred_location || ""),
        fetchRemotiveJobs(pref.position_text)
      ]);
      
      const jobs = [...baJobs, ...arbeitnowJobs, ...remoteJobs];
      console.log(`Fetched ${jobs.length} suggestions from external job APIs.`);
      
      let inserted = 0;
      let matched = 0;
      
      for (const job of jobs) {
        const externalId = job.url;
        
        // Check if already crawled
        const { data: existing } = await supabaseAdmin
          .from("crawled_jobs")
          .select("id")
          .eq("source", job.source)
          .eq("external_id", externalId)
          .maybeSingle();
          
        if (existing) {
          // Still try matching in case preference is new
          const { data: matches } = await supabaseAdmin.rpc("match_new_job", {
            p_crawled_job_id: existing.id,
            p_similarity_threshold: 0.50, // 50% similarity threshold
            p_limit: 50
          });
          
          if (matches && Array.isArray(matches)) {
            for (const m of matches) {
              const { error: alertErr } = await supabaseAdmin.from("job_alerts").upsert({
                user_id: m.user_id,
                preference_id: m.preference_id,
                crawled_job_id: existing.id,
                similarity: m.similarity,
                distance_km: m.distance_km,
              }, { onConflict: 'user_id,crawled_job_id' });
              if (!alertErr) {
                matched++;
                console.log(`  -> Match found for existing job! Similarity: ${(m.similarity * 100).toFixed(1)}%`);
              }
            }
          }
          continue;
        }
        
        // Geocode location
        let locationLat = null;
        let locationLng = null;
        if (job.location && job.location.toLowerCase() !== "remote") {
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(job.location)}&format=json&limit=1`, {
              headers: { 'User-Agent': 'FrankeApply/1.0 (https://frankeapply.com)' }
            });
            const data = await res.json() as any;
            if (data[0]) {
              locationLat = parseFloat(data[0].lat);
              locationLng = parseFloat(data[0].lon);
            }
          } catch {}
        }
        
        // Generate embedding
        const embText = job.description ? `${job.title} — ${job.description.slice(0, 500)}` : job.title;
        let vectorStr = null;
        try {
          const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                content: { parts: [{ text: embText }] },
                outputDimensionality: 768,
              }),
            }
          );
          if (res.ok) {
            const json = await res.json() as any;
            if (json.embedding?.values) {
              vectorStr = `[${json.embedding.values.join(",")}]`;
            }
          }
        } catch (e) {
          console.error(`Embedding generation failed for "${job.title}":`, e);
        }
        
        const isRemote = job.location ? /\b(remote|homeoffice|home\s*office|remote[\s/]hybrid)\b/i.test(job.location) : (job.source === 'remotive');
        
        const { data: insertedJob, error: insertErr } = await supabaseAdmin
          .from("crawled_jobs")
          .insert({
            source: job.source,
            external_id: externalId,
            title: job.title,
            company: job.company || null,
            description: job.description || null,
            url: job.url,
            location: job.location || null,
            location_lat: locationLat,
            location_lng: locationLng,
            is_remote: isRemote,
            posted_at: job.postedAt || null,
            embedding: vectorStr,
          })
          .select("id")
          .single();
          
        if (insertErr) {
          console.error(`Failed to insert "${job.title}":`, insertErr.message);
          continue;
        }
        
        inserted++;
        console.log(`Inserted job: "${job.title}" (${job.location}, Remote: ${isRemote})`);
        
        // Run matching immediately
        const { data: matches, error: matchErr } = await supabaseAdmin.rpc("match_new_job", {
          p_crawled_job_id: insertedJob.id,
          p_similarity_threshold: 0.50,
          p_limit: 50
        });
        
        if (matchErr) {
          console.error("Match error:", matchErr.message);
          continue;
        }
        
        if (matches && Array.isArray(matches)) {
          for (const m of matches) {
            const { error: alertErr } = await supabaseAdmin.from("job_alerts").upsert({
              user_id: m.user_id,
              preference_id: m.preference_id,
              crawled_job_id: insertedJob.id,
              similarity: m.similarity,
              distance_km: m.distance_km,
            }, { onConflict: 'user_id,crawled_job_id' });
            if (!alertErr) {
              matched++;
              console.log(`  -> Match found for user preference! Similarity: ${(m.similarity * 100).toFixed(1)}%`);
            }
          }
        }
      }
      
      console.log(`Preference "${pref.position_text}" finished: Ingested ${inserted} new crawled jobs, triggered ${matched} matches.`);
      
    } catch (e: any) {
      console.error(`Failed crawling for "${pref.position_text}":`, e?.message || e);
    }
  }
  
  console.log("\nCrawl simulation completed!");
}

run().catch(console.error);
