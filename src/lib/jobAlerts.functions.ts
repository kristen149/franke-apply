import { createServerFn } from "@tanstack/react-start";

function getJwtIssuer(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    // Decode base64url
    const raw = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const json = JSON.parse(raw);
    return json.iss || null;
  } catch {
    return null;
  }
}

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
  const { data: cached } = await supabaseAdmin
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
    await supabaseAdmin.from("geocode_cache").upsert(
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

// ── Gemini Embedding API ────────────────────────────────────────────────────

async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        outputDimensionality: 768,
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini Embedding API ${res.status}: ${errText.slice(0, 250)}`);
  }

  const json = (await res.json()) as { embedding?: { values?: number[] } };
  const values = json.embedding?.values;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error("Empty embedding response from Gemini");
  }
  return values;
}

// ── Get or create embedding with cache ──────────────────────────────────────

async function getOrCreateEmbedding(text: string): Promise<number[]> {
  const normalized = text.trim().toLowerCase();
  // SHA-256 hash for cache key
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(normalized));
  const textHash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  // Check cache
  const { data: cached } = await supabaseAdmin
    .from("embedding_cache")
    .select("embedding")
    .eq("text_hash", textHash)
    .maybeSingle();

  if (cached?.embedding) {
    // Supabase returns vector as string "[0.1,0.2,...]" — parse it
    const emb = cached.embedding;
    if (typeof emb === "string") {
      return JSON.parse(emb.replace(/^\[/, "[").replace(/\]$/, "]")) as number[];
    }
    return emb as unknown as number[];
  }

  // Generate new embedding
  const embedding = await generateEmbedding(text.trim());

  // Store in cache
  const vectorStr = `[${embedding.join(",")}]`;
  await supabaseAdmin.from("embedding_cache").upsert(
    {
      text_hash: textHash,
      original_text: text.trim(),
      embedding: vectorStr,
    },
    { onConflict: "text_hash" },
  );

  return embedding;
}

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
  .handler(async ({ data }): Promise<JobAlertPreference> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Get current user from request context
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) {
      const headerKeys = request?.headers ? Array.from(request.headers.keys()) : [];
      throw new Error(`Unauthorized: No authorization header. Available headers: ${headerKeys.join(", ")}`);
    }
    const token = authHeader.replace("Bearer ", "");
    
    // Debug token issuer vs expected issuer
    const dbUrl = process.env.SUPABASE_URL;
    const tokenIss = getJwtIssuer(token);
    const expectedIss = dbUrl ? `${dbUrl}/auth/v1` : null;
    if (dbUrl && tokenIss !== expectedIss) {
      throw new Error(`Unauthorized: Project mismatch. Token issuer: ${tokenIss}, Server expected issuer: ${expectedIss}`);
    }

    const { createClient } = await import("@supabase/supabase-js");
    
    const dbUrl = process.env.SUPABASE_URL;
    const dbKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!dbUrl || !dbKey) {
      throw new Error(`Unauthorized: Missing server env vars. SUPABASE_URL: ${dbUrl ? "yes" : "no"}, SUPABASE_PUBLISHABLE_KEY: ${dbKey ? "yes" : "no"}`);
    }

    const supabase = createClient(dbUrl, dbKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(token);

    if (authError) {
      throw new Error(`Unauthorized: Supabase getUser error: ${authError.message} (status: ${authError.status})`);
    }
    
    if (!user) throw new Error("Unauthorized: getUser returned empty user payload");

    // Generate embedding for position text
    const embedding = await getOrCreateEmbedding(data.positionText);
    const vectorStr = `[${embedding.join(",")}]`;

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
    const { data: pref, error } = await supabaseAdmin
      .from("job_alert_preferences")
      .upsert(
        {
          user_id: user.id,
          position_text: data.positionText,
          preferred_location: data.preferredLocation,
          location_lat: locationLat,
          location_lng: locationLng,
          include_remote: data.includeRemote,
          radius_km: data.radiusKm,
          embedding: vectorStr,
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

export const getJobAlertPreferences = createServerFn({ method: "GET" }).handler(
  async (): Promise<JobAlertPreference[]> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) {
      const headerKeys = request?.headers ? Array.from(request.headers.keys()) : [];
      throw new Error(`Unauthorized: No authorization header. Available headers: ${headerKeys.join(", ")}`);
    }
    const token = authHeader.replace("Bearer ", "");
    
    // Debug token issuer vs expected issuer
    const dbUrl = process.env.SUPABASE_URL;
    const tokenIss = getJwtIssuer(token);
    const expectedIss = dbUrl ? `${dbUrl}/auth/v1` : null;
    if (dbUrl && tokenIss !== expectedIss) {
      throw new Error(`Unauthorized: Project mismatch. Token issuer: ${tokenIss}, Server expected issuer: ${expectedIss}`);
    }

    const { createClient } = await import("@supabase/supabase-js");
    
    const dbUrl = process.env.SUPABASE_URL;
    const dbKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!dbUrl || !dbKey) {
      throw new Error(`Unauthorized: Missing server env vars. SUPABASE_URL: ${dbUrl ? "yes" : "no"}, SUPABASE_PUBLISHABLE_KEY: ${dbKey ? "yes" : "no"}`);
    }

    const supabase = createClient(dbUrl, dbKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(token);

    if (authError) {
      throw new Error(`Unauthorized: Supabase getUser error: ${authError.message} (status: ${authError.status})`);
    }
    
    if (!user) throw new Error("Unauthorized: getUser returned empty user payload");

    const { data, error } = await supabase
      .from("job_alert_preferences")
      .select("*")
      .eq("user_id", user.id)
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
  },
);

export const deleteJobAlertPreference = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Preference ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) throw new Error("Unauthorized");
    const token = authHeader.replace("Bearer ", "");
    
    // Debug token issuer vs expected issuer
    const dbUrl = process.env.SUPABASE_URL;
    const tokenIss = getJwtIssuer(token);
    const expectedIss = dbUrl ? `${dbUrl}/auth/v1` : null;
    if (dbUrl && tokenIss !== expectedIss) {
      throw new Error(`Unauthorized: Project mismatch. Token issuer: ${tokenIss}, Server expected issuer: ${expectedIss}`);
    }

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });

    const { error } = await supabase.from("job_alert_preferences").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const togglePreferenceActive = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; isActive: boolean }) => {
    if (!input?.id) throw new Error("Preference ID is required.");
    return { id: input.id, isActive: input.isActive };
  })
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) throw new Error("Unauthorized");
    const token = authHeader.replace("Bearer ", "");
    
    // Debug token issuer vs expected issuer
    const dbUrl = process.env.SUPABASE_URL;
    const tokenIss = getJwtIssuer(token);
    const expectedIss = dbUrl ? `${dbUrl}/auth/v1` : null;
    if (dbUrl && tokenIss !== expectedIss) {
      throw new Error(`Unauthorized: Project mismatch. Token issuer: ${tokenIss}, Server expected issuer: ${expectedIss}`);
    }

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });

    const { error } = await supabase
      .from("job_alert_preferences")
      .update({ is_active: data.isActive })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getJobAlerts = createServerFn({ method: "GET" }).handler(
  async (): Promise<JobAlert[]> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) {
      const headerKeys = request?.headers ? Array.from(request.headers.keys()) : [];
      throw new Error(`Unauthorized: No authorization header. Available headers: ${headerKeys.join(", ")}`);
    }
    const token = authHeader.replace("Bearer ", "");
    
    // Debug token issuer vs expected issuer
    const dbUrl = process.env.SUPABASE_URL;
    const tokenIss = getJwtIssuer(token);
    const expectedIss = dbUrl ? `${dbUrl}/auth/v1` : null;
    if (dbUrl && tokenIss !== expectedIss) {
      throw new Error(`Unauthorized: Project mismatch. Token issuer: ${tokenIss}, Server expected issuer: ${expectedIss}`);
    }

    const { createClient } = await import("@supabase/supabase-js");
    
    const dbUrl = process.env.SUPABASE_URL;
    const dbKey = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!dbUrl || !dbKey) {
      throw new Error(`Unauthorized: Missing server env vars. SUPABASE_URL: ${dbUrl ? "yes" : "no"}, SUPABASE_PUBLISHABLE_KEY: ${dbKey ? "yes" : "no"}`);
    }

    const supabase = createClient(dbUrl, dbKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser(token);

    if (authError) {
      throw new Error(`Unauthorized: Supabase getUser error: ${authError.message} (status: ${authError.status})`);
    }
    
    if (!user) throw new Error("Unauthorized: getUser returned empty user payload");

    const { data, error } = await supabase
      .from("job_alerts")
      .select(
        `
        id, similarity, distance_km, is_read, created_at,
        job_alert_preferences!inner(position_text),
        crawled_jobs!inner(id, title, company, url, location, is_remote, source, posted_at)
      `,
      )
      .eq("user_id", user.id)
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

    const filtered = formatted.filter((item) => {
      if (!item.job.postedAt) return true; // Keep jobs without explicit dates as they are likely fresh
      return new Date(item.job.postedAt) >= twoMonthsAgo;
    });

    return filtered.slice(0, 50);
  },
);

export const getUnreadAlertCount = createServerFn({ method: "GET" }).handler(
  async (): Promise<number> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) return 0;
    const token = authHeader.replace("Bearer ", "");

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    if (!user) return 0;

    const { count } = await supabase
      .from("job_alerts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false)
      .eq("is_dismissed", false);

    return count ?? 0;
  },
);

export const markAlertRead = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Alert ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) throw new Error("Unauthorized");
    const token = authHeader.replace("Bearer ", "");

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });

    await supabase.from("job_alerts").update({ is_read: true }).eq("id", data.id);
    return { success: true };
  });

export const dismissAlert = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Alert ID is required.");
    return { id: input.id };
  })
  .handler(async ({ data }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) throw new Error("Unauthorized");
    const token = authHeader.replace("Bearer ", "");

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });

    await supabase.from("job_alerts").update({ is_dismissed: true }).eq("id", data.id);
    return { success: true };
  });

// ── Crawler + Matcher (admin-only) ──────────────────────────────────────────

export const crawlAndMatchJobs = createServerFn({ method: "POST" })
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
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify admin
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization");
    if (!authHeader) throw new Error("Unauthorized: No authorization header found in admin request");
    const token = authHeader.replace("Bearer ", "");

    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    if (!user || user.email !== "minhawa2000@gmail.com") {
      throw new Error("Admin access required.");
    }

    // Use the existing searchJobs function to fetch jobs
    const { searchJobs } = await import("@/lib/jobSearch.functions");
    const result = await searchJobs({
      data: { role: data.role, location: data.location, sources: data.sources as ("ba" | "arbeitnow" | "company")[] },
    });

    const jobs = result.suggestions;
    let inserted = 0;
    let matched = 0;
    const newJobIds: string[] = [];

    for (const job of jobs) {
      // Build external_id from source + URL hash
      const externalId = job.baRefnr || job.url;

      // Check if already crawled
      const { data: existing } = await supabaseAdmin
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

      // Generate embedding for job title + description
      const embText = job.description
        ? `${job.title} — ${job.description.slice(0, 500)}`
        : job.title;

      let vectorStr: string | null = null;
      try {
        const embedding = await generateEmbedding(embText);
        vectorStr = `[${embedding.join(",")}]`;
      } catch (e) {
        console.error(`Failed to generate embedding for "${job.title}":`, e);
      }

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
          is_remote: isRemoteLocation(job.location),
          posted_at: job.postedAt || null,
          embedding: vectorStr,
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
      const { data: matches, error: matchErr } = await supabaseAdmin.rpc("match_new_job", {
        p_crawled_job_id: jobId,
        p_similarity_threshold: 0.50,
        p_limit: 200,
      });

      if (matchErr) {
        console.error(`Match error for job ${jobId}:`, matchErr.message);
        continue;
      }

      if (matches && Array.isArray(matches)) {
        for (const m of matches) {
          const { error: alertErr } = await supabaseAdmin.from("job_alerts").upsert(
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

    return {
      jobsFetched: jobs.length,
      jobsInserted: inserted,
      alertsCreated: matched,
    };
  });
