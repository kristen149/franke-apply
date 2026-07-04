import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";


// ── Static city coordinates (~80 major German + European cities) ─────────────
// Used for instant geocoding without an API call.

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  // Germany — major cities
  berlin: { lat: 52.52, lng: 13.405 },
  hamburg: { lat: 53.5511, lng: 9.9937 },
  munich: { lat: 48.1351, lng: 11.582 },
  münchen: { lat: 48.1351, lng: 11.582 },
  cologne: { lat: 50.9375, lng: 6.9603 },
  köln: { lat: 50.9375, lng: 6.9603 },
  frankfurt: { lat: 50.1109, lng: 8.6821 },
  "frankfurt am main": { lat: 50.1109, lng: 8.6821 },
  stuttgart: { lat: 48.7758, lng: 9.1829 },
  düsseldorf: { lat: 51.2277, lng: 6.7735 },
  dusseldorf: { lat: 51.2277, lng: 6.7735 },
  dortmund: { lat: 51.5136, lng: 7.4653 },
  essen: { lat: 51.4556, lng: 7.0116 },
  leipzig: { lat: 51.3397, lng: 12.3731 },
  bremen: { lat: 53.0793, lng: 8.8017 },
  dresden: { lat: 51.0504, lng: 13.7373 },
  hanover: { lat: 52.3759, lng: 9.732 },
  hannover: { lat: 52.3759, lng: 9.732 },
  nuremberg: { lat: 49.4521, lng: 11.0767 },
  nürnberg: { lat: 49.4521, lng: 11.0767 },
  duisburg: { lat: 51.4344, lng: 6.7624 },
  bochum: { lat: 51.4818, lng: 7.2162 },
  wuppertal: { lat: 51.2562, lng: 7.1508 },
  bielefeld: { lat: 52.0302, lng: 8.5325 },
  bonn: { lat: 50.7374, lng: 7.0982 },
  münster: { lat: 51.9607, lng: 7.6261 },
  karlsruhe: { lat: 49.0069, lng: 8.4037 },
  mannheim: { lat: 49.4875, lng: 8.466 },
  augsburg: { lat: 48.3705, lng: 10.8978 },
  wiesbaden: { lat: 50.0782, lng: 8.2398 },
  "mönchengladbach": { lat: 51.1805, lng: 6.4428 },
  gelsenkirchen: { lat: 51.5177, lng: 7.0857 },
  braunschweig: { lat: 52.2689, lng: 10.5268 },
  aachen: { lat: 50.7753, lng: 6.0839 },
  kiel: { lat: 54.3233, lng: 10.1228 },
  chemnitz: { lat: 50.8278, lng: 12.9214 },
  halle: { lat: 51.4969, lng: 11.9688 },
  magdeburg: { lat: 52.1205, lng: 11.6276 },
  freiburg: { lat: 47.999, lng: 7.842 },
  lübeck: { lat: 53.8655, lng: 10.6866 },
  erfurt: { lat: 50.9848, lng: 11.0299 },
  rostock: { lat: 54.0924, lng: 12.0991 },
  mainz: { lat: 49.9929, lng: 8.2473 },
  kassel: { lat: 51.3127, lng: 9.4797 },
  "saarbrücken": { lat: 49.2402, lng: 6.9969 },
  potsdam: { lat: 52.3906, lng: 13.0645 },
  oldenburg: { lat: 53.1435, lng: 8.2146 },
  osnabrück: { lat: 52.2799, lng: 8.0472 },
  regensburg: { lat: 49.0134, lng: 12.1016 },
  heidelberg: { lat: 49.3988, lng: 8.6724 },
  darmstadt: { lat: 49.8728, lng: 8.6512 },
  "würzburg": { lat: 49.7913, lng: 9.9534 },
  wolfsburg: { lat: 52.4227, lng: 10.7865 },
  göttingen: { lat: 51.5413, lng: 9.9158 },
  ulm: { lat: 48.4011, lng: 9.9876 },
  heilbronn: { lat: 49.1399, lng: 9.2205 },
  ingolstadt: { lat: 48.7665, lng: 11.4258 },
  pforzheim: { lat: 48.892, lng: 8.6946 },
  reutlingen: { lat: 48.4912, lng: 9.2048 },
  trier: { lat: 49.7557, lng: 6.6396 },
  jena: { lat: 50.9272, lng: 11.5892 },
  erlangen: { lat: 49.5897, lng: 11.0078 },
  schwerin: { lat: 53.6355, lng: 11.4015 },
  passau: { lat: 48.5665, lng: 13.4319 },
  konstanz: { lat: 47.6779, lng: 9.1732 },
  // European neighbours
  vienna: { lat: 48.2082, lng: 16.3738 },
  wien: { lat: 48.2082, lng: 16.3738 },
  zurich: { lat: 47.3769, lng: 8.5417 },
  zürich: { lat: 47.3769, lng: 8.5417 },
  amsterdam: { lat: 52.3676, lng: 4.9041 },
  prague: { lat: 50.0755, lng: 14.4378 },
  prag: { lat: 50.0755, lng: 14.4378 },
  brussels: { lat: 50.8503, lng: 4.3517 },
  brüssel: { lat: 50.8503, lng: 4.3517 },
  luxembourg: { lat: 49.6116, lng: 6.1319 },
  paris: { lat: 48.8566, lng: 2.3522 },
  copenhagen: { lat: 55.6761, lng: 12.5683 },
  warsaw: { lat: 52.2297, lng: 21.0122 },
  milan: { lat: 45.4642, lng: 9.19 },
  barcelona: { lat: 41.3874, lng: 2.1686 },
  london: { lat: 51.5074, lng: -0.1278 },
  basel: { lat: 47.5596, lng: 7.5886 },
  salzburg: { lat: 47.8095, lng: 13.055 },
  linz: { lat: 48.3064, lng: 14.2858 },
  graz: { lat: 47.0707, lng: 15.4395 },
  bern: { lat: 46.948, lng: 7.4474 },
  geneva: { lat: 46.2044, lng: 6.1432 },
  genf: { lat: 46.2044, lng: 6.1432 },
  strasbourg: { lat: 48.5734, lng: 7.7521 },
  straßburg: { lat: 48.5734, lng: 7.7521 },
};

// ── Geocode a city name to lat/lng ──────────────────────────────────────────

async function geocodeCity(
  city: string,
): Promise<{ lat: number; lng: number; displayName: string } | null> {
  const key = city.toLowerCase().trim();
  if (!key) return null;

  // 1. Static lookup
  const staticCoords = CITY_COORDS[key];
  if (staticCoords) return { ...staticCoords, displayName: city.trim() };

  // 2. Check geocode_cache in DB
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const admin = supabaseAdmin as any;
  const { data: cached } = await admin
    .from("geocode_cache")
    .select("lat, lng, display_name")
    .eq("city_key", key)
    .maybeSingle();
  if (cached) {
    return { lat: cached.lat, lng: cached.lng, displayName: cached.display_name || city.trim() };
  }

  // 3. Nominatim API fallback (free, 1 req/sec, requires User-Agent)
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1&addressdetails=0`,
      {
        headers: {
          "User-Agent": "FrankeApply/1.0 (https://frankeapply.com)",
          Accept: "application/json",
        },
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
    }>;
    if (!data[0]) return null;

    const coords = {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name || city.trim(),
    };

    // Cache result
    await admin.from("geocode_cache").upsert(
      {
        city_key: key,
        display_name: coords.displayName,
        lat: coords.lat,
        lng: coords.lng,
      },
      { onConflict: "city_key" },
    );

    return coords;
  } catch {
    return null;
  }
}

// Gemini embedding API and cache removed in favor of native PostgreSQL trigram matching (pg_trgm).

// ── Detect if a location string indicates remote work ───────────────────────

function isRemoteLocation(location: string | null | undefined): boolean {
  if (!location) return false;
  return /\b(remote|homeoffice|home\s*office|remote[\s/]hybrid|fully\s*remote|100%\s*remote|telearbeit)\b/i.test(
    location,
  );
}

// ── Types ───────────────────────────────────────────────────────────────────

export type JobAlertPreference = {
  id: string;
  positionText: string;
  preferredLocation: string | null;
  locationLat: number | null;
  locationLng: number | null;
  includeRemote: boolean;
  radiusKm: number;
  isActive: boolean;
  createdAt: string;
};

export type JobAlert = {
  id: string;
  similarity: number;
  distanceKm: number | null;
  isRead: boolean;
  createdAt: string;
  positionText: string;
  job: {
    id: string;
    title: string;
    company: string | null;
    url: string;
    location: string | null;
    isRemote: boolean;
    source: string;
    postedAt: string | null;
  };
};

// ── Server Functions ────────────────────────────────────────────────────────

export const saveJobAlertPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      positionText: string;
      preferredLocation?: string;
      includeRemote?: boolean;
      radiusKm?: number;
    }) => {
      if (!input || typeof input.positionText !== "string" || input.positionText.trim().length < 2) {
        throw new Error("Position text is required (at least 2 characters).");
      }
      return {
        positionText: input.positionText.trim().slice(0, 120),
        preferredLocation: input.preferredLocation?.trim().slice(0, 100) || null,
        includeRemote: input.includeRemote ?? true,
        radiusKm: Math.max(0, Math.min(1000, input.radiusKm ?? 300)),
      };
    },
  )
  .handler(async ({ data, context }): Promise<JobAlertPreference> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;
    const userId = context.userId;

    // Geocode preferred location if provided
    let locationLat: number | null = null;
    let locationLng: number | null = null;
    if (data.preferredLocation) {
      const geo = await geocodeCity(data.preferredLocation);
      if (geo) {
        locationLat = geo.lat;
        locationLng = geo.lng;
      }
    }

    // Upsert preference (uses service role to bypass RLS for upsert)
    const { data: pref, error } = await admin
      .from("job_alert_preferences")
      .upsert(
        {
          user_id: userId,
          position_text: data.positionText,
          preferred_location: data.preferredLocation,
          location_lat: locationLat,
          location_lng: locationLng,
          include_remote: data.includeRemote,
          radius_km: data.radiusKm,
          embedding: null,
          is_active: true,
        },
        { onConflict: "user_id,position_text" },
      )
      .select()
      .single();

    if (error) throw new Error(`Failed to save preference: ${error.message}`);

    return {
      id: pref.id,
      positionText: pref.position_text,
      preferredLocation: pref.preferred_location,
      locationLat: pref.location_lat,
      locationLng: pref.location_lng,
      includeRemote: pref.include_remote,
      radiusKm: pref.radius_km,
      isActive: pref.is_active,
      createdAt: pref.created_at,
    };
  });


export const getJobAlertPreferences = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JobAlertPreference[]> => {
    const { userId } = context;
    const supabase = context.supabase as any;
    const { data, error } = await supabase
      .from("job_alert_preferences")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });


    if (error) throw new Error(error.message);

    return (data || []).map((p: Record<string, unknown>) => ({
      id: p.id as string,
      positionText: p.position_text as string,
      preferredLocation: p.preferred_location as string | null,
      locationLat: p.location_lat as number | null,
      locationLng: p.location_lng as number | null,
      includeRemote: p.include_remote as boolean,
      radiusKm: p.radius_km as number,
      isActive: p.is_active as boolean,
      createdAt: p.created_at as string,
    }));
  });

export const deleteJobAlertPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Preference ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data, context }) => {
    const supabase = context.supabase as any;
    const { error } = await supabase
      .from("job_alert_preferences")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });


export const togglePreferenceActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; isActive: boolean }) => {
    if (!input?.id) throw new Error("Preference ID is required.");
    return { id: input.id, isActive: input.isActive };
  })
  .handler(async ({ data, context }) => {
    const supabase = context.supabase as any;
    const { error } = await supabase
      .from("job_alert_preferences")
      .update({ is_active: data.isActive })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });



export const getJobAlerts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JobAlert[]> => {
    const { userId } = context;
    const supabase = context.supabase as any;

    const { data, error } = await supabase
      .from("job_alerts")
      .select(
        `
        id, similarity, distance_km, is_read, created_at,
        job_alert_preferences!inner(position_text),
        crawled_jobs!inner(id, title, company, url, location, is_remote, source, posted_at)
      `,
      )
      .eq("user_id", userId)
      .eq("is_dismissed", false)
      .order("similarity", { ascending: false })
      .limit(150);

    if (error) throw new Error(error.message);

    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    const formatted = (data || []).map((a: Record<string, unknown>) => {
      const pref = a.job_alert_preferences as Record<string, unknown>;
      const job = a.crawled_jobs as Record<string, unknown>;
      return {
        id: a.id as string,
        similarity: a.similarity as number,
        distanceKm: a.distance_km as number | null,
        isRead: a.is_read as boolean,
        createdAt: a.created_at as string,
        positionText: pref.position_text as string,
        job: {
          id: job.id as string,
          title: job.title as string,
          company: (job.company as string) || null,
          url: job.url as string,
          location: (job.location as string) || null,
          isRemote: job.is_remote as boolean,
          source: job.source as string,
          postedAt: (job.posted_at as string) || null,
        },
      };
    });

    const filtered = formatted.filter((item: { job: { postedAt: string | null } }) => {
      if (!item.job.postedAt) return true;
      return new Date(item.job.postedAt) >= twoMonthsAgo;
    });

    return filtered.slice(0, 50);
  });

export const getUnreadAlertCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<number> => {
    const { userId } = context;
    const supabase = context.supabase as any;
    const { count } = await supabase
      .from("job_alerts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false)
      .eq("is_dismissed", false);
    return count ?? 0;
  });

export const markAlertRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Alert ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data, context }) => {
    const supabase = context.supabase as any;
    await supabase.from("job_alerts").update({ is_read: true }).eq("id", data.id);
    return { success: true };
  });

export const dismissAlert = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Alert ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data, context }) => {
    const supabase = context.supabase as any;
    await supabase.from("job_alerts").update({ is_dismissed: true }).eq("id", data.id);
    return { success: true };
  });

// ── Crawler + Matcher (admin-only) ──────────────────────────────────────────

export async function crawlAndMatchJobsInternal(
  admin: any,
  role: string,
  location: string = "",
  sources: ("ba" | "arbeitnow" | "company")[] = ["ba", "arbeitnow", "company"]
): Promise<{ jobsFetched: number; jobsInserted: number; alertsCreated: number }> {
  // Use the internal searchJobs function to fetch jobs directly
  const { searchJobsInternal } = await import("@/lib/jobSearch.functions");
  const jobs = await searchJobsInternal({
    role,
    location,
    sources,
  });
  let inserted = 0;
  let matched = 0;
  const newJobIds: string[] = [];

  for (const job of jobs) {
    // Build external_id from source + URL hash
    const externalId = job.baRefnr || job.url;

    // Check if already crawled
    const { data: existing } = await admin
      .from("crawled_jobs")
      .select("id")
      .eq("source", job.source)
      .eq("external_id", externalId)
      .maybeSingle();

    if (existing) continue;

    // Geocode job location
    let locationLat: number | null = null;
    let locationLng: number | null = null;
    if (job.location) {
      const geo = await geocodeCity(job.location);
      if (geo) {
        locationLat = geo.lat;
        locationLng = geo.lng;
      }
    }

    const { data: insertedJob, error: insertErr } = await admin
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
        is_remote: isRemoteLocation(job.location),
        posted_at: job.postedAt || null,
        embedding: null,
      })
      .select("id")
      .single();

    if (insertErr) {
      console.error(`Failed to insert crawled job "${job.title}":`, insertErr.message);
      continue;
    }

    inserted++;
    if (insertedJob?.id) newJobIds.push(insertedJob.id);
  }

  // Run matching for new jobs
  for (const jobId of newJobIds) {
    const { data: matches, error: matchErr } = await admin.rpc("match_new_job", {
      p_crawled_job_id: jobId,
      p_similarity_threshold: 0.30,
      p_limit: 200,
    });

    if (matchErr) {
      console.error(`Match error for job ${jobId}:`, matchErr.message);
      continue;
    }

    if (matches && Array.isArray(matches)) {
      for (const m of matches) {
        const { error: alertErr } = await admin.from("job_alerts").upsert(
          {
            user_id: m.user_id,
            preference_id: m.preference_id,
            crawled_job_id: jobId,
            similarity: m.similarity,
            distance_km: m.distance_km,
          },
          { onConflict: "user_id,crawled_job_id" },
        );

        if (!alertErr) matched++;
      }
    }
  }

  // Execute data retention cleanup (delete jobs older than 2 months)
  try {
    await admin.rpc("cleanup_old_data");
  } catch (cleanupErr: any) {
    console.error("[Data Retention Cleanup Error]:", cleanupErr?.message || cleanupErr);
  }

  // Run 48h check to compile and send email notifications
  try {
    await checkAndSendJobAlertsInternal(admin);
  } catch (notificationErr: any) {
    console.error("[Notification Trigger Error]:", notificationErr?.message || notificationErr);
  }

  return {
    jobsFetched: jobs.length,
    jobsInserted: inserted,
    alertsCreated: matched,
  };
}

export const crawlAndMatchJobs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { role: string; location?: string; sources?: ("ba" | "arbeitnow" | "company")[] }) => {
      if (!input?.role || input.role.trim().length < 2) {
        throw new Error("Role is required.");
      }
      return {
        role: input.role.trim().slice(0, 120),
        location: input.location?.trim().slice(0, 80) || "",
        sources: input.sources || (["ba", "arbeitnow", "company"] as const),
      };
    },
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as any;

    // Verify admin via email on claims
    const email = (context.claims as any)?.email;
    if (email !== "minhawa2000@gmail.com") {
      throw new Error("Admin access required.");
    }

    return crawlAndMatchJobsInternal(admin, data.role, data.location, data.sources as ("ba" | "arbeitnow" | "company")[]);
  });




/**
 * Internal logic for checking unnotified alerts and sending emails to users.
 * Runs only if at least 48 hours have elapsed since the last notification run.
 */
export async function checkAndSendJobAlertsInternal(admin: any): Promise<{ runsExecuted: number; emailsSent: number }> {
  // 1. Check if 48 hours have passed since the last run
  const { data: lastRun } = await admin
    .from("notification_runs")
    .select("ran_at")
    .order("ran_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
  if (lastRun?.ran_at && new Date(lastRun.ran_at) > fortyEightHoursAgo) {
    console.log(`[Notification Engine]: Exited early. Last check ran at ${lastRun.ran_at} (less than 48 hours ago).`);
    return { runsExecuted: 0, emailsSent: 0 };
  }

  // Record the start of this run
  const { data: runRecord, error: runError } = await admin
    .from("notification_runs")
    .insert({})
    .select()
    .single();

  if (runError) {
    console.error("[Notification Engine]: Failed to record run:", runError.message);
    return { runsExecuted: 0, emailsSent: 0 };
  }

  let emailsSent = 0;

  // 2. Fetch all un-notified alerts
  const { data: unnotifiedAlerts, error: fetchError } = await admin
    .from("job_alerts")
    .select(`
      id,
      user_id,
      similarity,
      distance_km,
      crawled_jobs!inner(title, company, location, url)
    `)
    .is("notified_at", null)
    .eq("is_dismissed", false);

  if (fetchError) {
    console.error("[Notification Engine]: Failed to fetch unnotified alerts:", fetchError.message);
    return { runsExecuted: 1, emailsSent: 0 };
  }

  if (!unnotifiedAlerts || unnotifiedAlerts.length === 0) {
    console.log("[Notification Engine]: No unnotified alerts found.");
    return { runsExecuted: 1, emailsSent: 0 };
  }

  // Group alerts by user_id
  const alertsByUser: Record<string, any[]> = {};
  for (const alert of unnotifiedAlerts) {
    if (!alertsByUser[alert.user_id]) {
      alertsByUser[alert.user_id] = [];
    }
    alertsByUser[alert.user_id].push(alert);
  }

  const { sendEmail, renderJobAlertsEmail } = await import("@/lib/email.server");

  // 3. Process each user's accumulated alerts
  for (const [userId, userAlerts] of Object.entries(alertsByUser)) {
    // If they have accumulated fewer than 5 matching jobs, skip and wait (keep accumulating)
    if (userAlerts.length < 5) {
      console.log(`[Notification Engine]: User ${userId} has only ${userAlerts.length} new jobs. Accumulating...`);
      continue;
    }

    console.log(`[Notification Engine]: User ${userId} has ${userAlerts.length} new matches. Sending email...`);

    // Fetch user profile name (or use email as fallback)
    const { data: profile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .maybeSingle();

    // Fetch email using auth admin API
    let email: string | null = null;
    try {
      const { data: userData, error: userErr } = await admin.auth.admin.getUserById(userId);
      if (!userErr && userData?.user?.email) {
        email = userData.user.email;
      }
    } catch (e) {
      console.error(`[Notification Engine]: Failed to fetch auth email for user ${userId}:`, e);
    }

    if (!email) {
      console.error(`[Notification Engine]: No email address found for user ${userId}. Skipping.`);
      continue;
    }

    const userName = profile?.full_name || email.split("@")[0] || "User";

    // Map alerts for template
    const mappedAlerts = userAlerts.map((a: any) => ({
      title: a.crawled_jobs.title,
      company: a.crawled_jobs.company,
      location: a.crawled_jobs.location,
      url: a.crawled_jobs.url,
      similarity: a.similarity,
    }));

    // Send the email
    const emailHtml = renderJobAlertsEmail(userName, mappedAlerts);
    const sendResult = await sendEmail({
      to: email,
      subject: `New Job Alerts, ${userAlerts.length} Matches Found!`,
      html: emailHtml,
    });

    if (sendResult.success) {
      emailsSent++;
      // Mark these alerts as notified
      const alertIds = userAlerts.map((a: any) => a.id);
      const { error: updateErr } = await admin
        .from("job_alerts")
        .update({ notified_at: new Date().toISOString() })
        .in("id", alertIds);

      if (updateErr) {
        console.error(`[Notification Engine]: Failed to update notified_at for alerts:`, updateErr.message);
      }
    } else {
      console.error(`[Notification Engine]: Failed to send email to ${email}:`, sendResult.error);
    }
  }

  return { runsExecuted: 1, emailsSent };
}

/**
 * Public/Admin server function to manually trigger a notification run check.
 */
export const checkAndSendJobAlerts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ runsExecuted: number; emailsSent: number }> => {
    const email = (context.claims as any)?.email;
    if (email !== "minhawa2000@gmail.com") {
      throw new Error("Admin access required.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return checkAndSendJobAlertsInternal(supabaseAdmin);
  });

