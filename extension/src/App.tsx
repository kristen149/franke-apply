import { useState, useEffect } from "react";
import { Sparkles, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { createClient } from "@supabase/supabase-js";

// Uses FrankeApply supabase credentials. Note: You should securely manage these in extensions.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://example.supabase.co";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "YOUR_KEY";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState("");
  const [cvData, setCvData] = useState<any>(null);

  const fetchCvData = async (userId: string) => {
    try {
      const [personalInfo, experiences, educations, skills, languages] = await Promise.all([
        supabase.from("cv_personal_info").select("*").eq("user_id", userId).single(),
        supabase
          .from("cv_experience")
          .select("*")
          .eq("user_id", userId)
          .order("start_date", { ascending: false }),
        supabase
          .from("cv_education")
          .select("*")
          .eq("user_id", userId)
          .order("start_date", { ascending: false }),
        supabase.from("cv_skills").select("*").eq("user_id", userId),
        supabase.from("cv_languages").select("*").eq("user_id", userId),
      ]);

      setCvData({
        personalInfo: personalInfo.data || {},
        experiences: experiences.data || [],
        educations: educations.data || [],
        skills: skills.data || [],
        languages: languages.data || [],
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        fetchCvData(session.user.id).then(() => setLoading(false));
      } else {
        // Automatically try to connect to the real user's profile if there's only one (local dev)
        supabase
          .from("cv_personal_info")
          .select("user_id")
          .limit(1)
          .then(({ data }) => {
            if (data && data.length > 0) {
              setSession({ user: { id: data[0].user_id } });
              fetchCvData(data[0].user_id).then(() => setLoading(false));
            } else {
              setLoading(false);
            }
          });
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) fetchCvData(session.user.id);
    });

    // Get current tab URL
    if (chrome && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0] && tabs[0].url) {
          setCurrentUrl(tabs[0].url);
        }
      });
    } else {
      // For local dev preview
      setCurrentUrl("https://linkedin.com/jobs/view/123");
    }

    return () => subscription.unsubscribe();
  }, []);

  const login = async () => {
    if (chrome && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        // Ensure they are on the FrankeApply dashboard
        if (
          activeTab.url?.includes("localhost") ||
          activeTab.url?.includes("frankeapply") ||
          activeTab.url?.includes("lovable")
        ) {
          chrome.scripting.executeScript(
            {
              target: { tabId: activeTab.id! },
              func: () => {
                const keys = Object.keys(localStorage);
                const sbKey = keys.find((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
                return sbKey ? localStorage.getItem(sbKey) : null;
              },
            },
            async (results) => {
              if (results && results[0] && results[0].result) {
                try {
                  const token = JSON.parse(results[0].result);
                  const { data, error } = await supabase.auth.setSession({
                    access_token: token.access_token,
                    refresh_token: token.refresh_token,
                  });
                  if (error) throw error;
                  if (data.session) {
                    setSession(data.session);
                    await fetchCvData(data.session.user.id);
                  }
                } catch (err) {
                  alert(
                    "Failed to sync session. Please try logging out and back in on the dashboard.",
                  );
                }
              } else {
                alert(
                  "Could not find an active session. Are you logged into FrankeApply on this tab?",
                );
              }
            },
          );
        } else {
          alert(
            "Please open the FrankeApply dashboard tab (e.g. localhost:8080) and click this button again to seamlessly sync your account!",
          );
          // Open the dashboard for them
          window.open("http://localhost:8080/1ClickApply", "_blank");
        }
      });
    } else {
      alert("Extension context not found.");
    }
  };

  const autofill = () => {
    if (!cvData) return;

    if (chrome && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs[0];
        if (activeTab.id) {
          chrome.scripting.executeScript({
            target: { tabId: activeTab.id },
            func: (data) => {
              // This triggers the logic in content.tsx
              window.postMessage({ type: "FRANKE_AUTOFILL_INIT", payload: data }, "*");
            },
            args: [cvData],
          });
        }
      });
    } else {
      // Local dev simulate postMessage
      window.postMessage({ type: "FRANKE_AUTOFILL_INIT", payload: cvData }, "*");
    }
  };

  const supportedSites = [
    "linkedin.com",
    "stepstone.de",
    "arbeitnow.com",
    "personio.com",
    "workday.com",
    "greenhouse.io",
    "lever.co",
  ];
  const isSupported = supportedSites.some((site) => currentUrl.includes(site));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-[#f08434]" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white text-gray-900">
      <header className="p-4 border-b flex items-center gap-2 bg-[#f08434]/10">
        <Sparkles className="w-5 h-5 text-[#f08434]" />
        <h1 className="font-bold text-lg">1ClickApply</h1>
      </header>

      <main className="flex-1 p-5 flex flex-col gap-5 overflow-y-auto">
        {!session ? (
          <div className="flex flex-col items-center text-center gap-3 mt-10">
            <h2 className="font-semibold text-lg">Welcome to 1ClickApply</h2>
            <p className="text-sm text-gray-500">
              Please connect your FrankeApply account to access your CV data.
            </p>
            <button
              onClick={login}
              className="mt-2 w-full bg-[#f08434] hover:bg-[#d67026] text-white py-2 rounded-lg font-medium shadow-sm transition-colors cursor-pointer"
            >
              Login to FrankeApply
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div
              className={`p-4 rounded-xl border ${isSupported ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200"}`}
            >
              <div className="flex items-start gap-3">
                {isSupported ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 shrink-0" />
                )}
                <div>
                  <h3
                    className={`font-semibold ${isSupported ? "text-green-800" : "text-orange-800"}`}
                  >
                    {isSupported ? "Supported Portal Detected" : "Unknown Portal"}
                  </h3>
                  <p
                    className={`text-xs mt-1 ${isSupported ? "text-green-600" : "text-orange-600"}`}
                  >
                    {isSupported
                      ? "We mapped this portal! 1ClickApply will use exact matching for maximum accuracy."
                      : "We will use Mistral AI heuristic fallback to guess the form fields on this page."}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={autofill}
              disabled={!cvData}
              className="w-full bg-[#09090b] hover:bg-gray-800 text-white py-3 rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-2 mt-2 group cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-[#f08434] group-hover:animate-pulse" />
              Magic Fill Application
            </button>

            <div className="mt-4 pt-4 border-t">
              <h4 className="text-sm font-semibold mb-2">CV Profile Ready</h4>
              <ul className="text-xs text-gray-500 space-y-1.5">
                <li className="flex justify-between">
                  <span>Personal Info</span>{" "}
                  <span className={cvData?.personalInfo ? "text-green-600" : "text-gray-400"}>
                    {cvData?.personalInfo ? "✓ Sync" : "No Data"}
                  </span>
                </li>
                <li className="flex justify-between">
                  <span>Work Experience</span>{" "}
                  <span
                    className={cvData?.experiences?.length ? "text-green-600" : "text-gray-400"}
                  >
                    {cvData?.experiences?.length ? "✓ Sync" : "No Data"}
                  </span>
                </li>
                <li className="flex justify-between">
                  <span>Education</span>{" "}
                  <span className={cvData?.educations?.length ? "text-green-600" : "text-gray-400"}>
                    {cvData?.educations?.length ? "✓ Sync" : "No Data"}
                  </span>
                </li>
              </ul>
              <a
                href="http://localhost:8080/1ClickApply"
                target="_blank"
                className="text-[#f08434] text-xs font-medium hover:underline mt-3 inline-block"
              >
                Edit CV Profile →
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
