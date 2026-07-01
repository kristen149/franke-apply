// content.tsx

console.log("1ClickApply Extension: Content Script Loaded");

// ── EXACT MAPPERS ───────────────────────────────────────────
// For sites where we know the exact DOM structure

const mappers: Record<string, (profile: any) => void> = {
  "linkedin.com": (profile) => {
    console.log("Using LinkedIn exact mapper");
    const setInputValue = (selector: string, value: string) => {
      if (!value) return;
      const el = document.querySelector(selector) as HTMLInputElement;
      if (el) {
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };

    // Common LinkedIn Apply inputs
    setInputValue("input[id*='first-name']", profile.personalInfo?.first_name);
    setInputValue("input[id*='last-name']", profile.personalInfo?.last_name);
    setInputValue("input[id*='email']", profile.personalInfo?.email);
    setInputValue("input[id*='phone']", profile.personalInfo?.phone);
  },

  "stepstone.de": (profile) => {
    console.log("Using StepStone exact mapper");
    const setInputValue = (selector: string, value: string) => {
      if (!value) return;
      const el = document.querySelector(selector) as HTMLInputElement;
      if (el) {
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };

    setInputValue("input[name='firstName']", profile.personalInfo?.first_name);
    setInputValue("input[name='lastName']", profile.personalInfo?.last_name);
    setInputValue("input[name='email']", profile.personalInfo?.email);
    setInputValue("input[name='phone']", profile.personalInfo?.phone);
  },
};

// ── HEURISTIC ENGINE (AI FALLBACK) ──────────────────────────
// Scans labels, placeholders, and names for context

const runHeuristics = (profile: any) => {
  console.log("Running heuristic fallback engine...");
  const inputs = document.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >("input:not([type='hidden']):not([type='submit']), textarea, select");

  // Extract primary items
  const pInfo = profile.personalInfo || {};
  const recentExp = profile.experiences?.[0] || {};
  const recentEdu = profile.educations?.[0] || {};
  const skillsStr = (profile.skills || []).map((s: any) => s.name).join(", ");
  const langsStr = (profile.languages || [])
    .map((l: any) => `${l.language} (${l.proficiency})`)
    .join(", ");

  inputs.forEach((input) => {
    // Gather context
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const placeholder = ((input as HTMLInputElement).placeholder || "").toLowerCase();

    let labelText = "";
    if ("labels" in input && input.labels && input.labels.length > 0) {
      labelText = input.labels[0].innerText.toLowerCase();
    } else {
      // Broaden label catching by walking up to 3 parent levels to find text
      let el = input.parentElement;
      for (let i = 0; i < 3; i++) {
        if (el && el.innerText && el.innerText.trim().length > 0) {
          let text = el.innerText.trim();
          // Ensure we don't accidentally grab the entire form's text
          if (text.length < 150) {
            labelText = text.toLowerCase();
            // If we found a meaningful label string (not just a mandatory asterisk), stop looking
            if (labelText.replace(/[^a-z]/g, "").length > 3) {
              break;
            }
          }
        }
        if (el) el = el.parentElement;
      }
    }

    const context = `${name} ${id} ${placeholder} ${labelText}`;

    const tryFill = (value: string | undefined) => {
      if (!value) return;

      // If it's a dropdown, we need to match the option text or value
      if (input.tagName === "SELECT") {
        const select = input as HTMLSelectElement;
        const targetLower = value.toLowerCase();
        let matched = false;

        for (let i = 0; i < select.options.length; i++) {
          const opt = select.options[i];
          if (
            opt.value.toLowerCase() === targetLower ||
            opt.text.toLowerCase().includes(targetLower) ||
            targetLower.includes(opt.text.toLowerCase())
          ) {
            select.value = opt.value;
            matched = true;
            break;
          }
        }
        if (!matched) return; // If we couldn't find a matching option, abort
      } else {
        input.value = value;
      }

      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.style.backgroundColor = "#f0843433"; // highlight filled fields
      input.style.border = "1px solid #f08434";
    };

    // First Name
    if (
      context.includes("first") ||
      context.includes("vorname") ||
      context.includes("given name")
    ) {
      tryFill(pInfo.first_name);
    }
    // Last Name
    else if (
      context.includes("last") ||
      context.includes("nachname") ||
      context.includes("surname") ||
      context.includes("family name")
    ) {
      tryFill(pInfo.last_name);
    }
    // Email
    else if (context.includes("email") || context.includes("e-mail") || input.type === "email") {
      tryFill(pInfo.email);
    }
    // Phone
    else if (
      context.includes("phone") ||
      context.includes("telefon") ||
      context.includes("mobile") ||
      input.type === "tel"
    ) {
      tryFill(pInfo.phone);
    }
    // City
    else if (
      context.includes("city") ||
      context.includes("stadt") ||
      context.includes("wohnort") ||
      context.match(/\bort\b/)
    ) {
      tryFill(pInfo.city);
    }
    // Zip Code
    else if (
      context.includes("zip") ||
      context.includes("postal") ||
      context.includes("postleitzahl") ||
      context.match(/\bplz\b/)
    ) {
      tryFill(pInfo.postal_code);
    }
    // LinkedIn
    else if (
      context.includes("linkedin") ||
      context.includes("profile") ||
      context.includes("profil")
    ) {
      tryFill(pInfo.linkedin_url);
    }
    // Job Title
    else if (
      context.includes("job title") ||
      context.includes("position") ||
      context.includes("titel") ||
      context.includes("beruf")
    ) {
      tryFill(recentExp.title);
    }
    // Company / Employer
    else if (
      context.includes("company") ||
      context.includes("employer") ||
      context.includes("unternehmen") ||
      context.includes("arbeitgeber") ||
      context.includes("firma")
    ) {
      tryFill(recentExp.employer);
    }
    // University / School
    else if (
      context.includes("university") ||
      context.includes("school") ||
      context.includes("college") ||
      context.includes("universität") ||
      context.includes("hochschule")
    ) {
      tryFill(recentEdu.institution);
    }
    // Degree / Major
    else if (
      context.includes("degree") ||
      context.includes("major") ||
      context.includes("field of study") ||
      context.includes("abschluss") ||
      context.includes("studiengang")
    ) {
      tryFill(recentEdu.title);
    }
    // Skills
    else if (
      context.includes("skill") ||
      context.includes("kenntnisse") ||
      context.includes("technologies")
    ) {
      tryFill(skillsStr);
    }
    // Languages
    else if (context.includes("language") || context.includes("sprachen")) {
      tryFill(langsStr);
    }
    // Salary Expectation
    else if (
      context.includes("salary") ||
      context.includes("gehalt") ||
      context.includes("compensation") ||
      context.includes("expected pay")
    ) {
      if (pInfo.salary_expectation) {
        tryFill(pInfo.salary_expectation.toString());
      }
    }
    // Availability / Start Date
    else if (
      context.includes("availability") ||
      context.includes("start date") ||
      context.includes("verfügbar") ||
      context.includes("eintrittstermin") ||
      context.includes("notice period")
    ) {
      if (pInfo.availability) {
        tryFill(pInfo.availability); // Usually in YYYY-MM-DD format
      }
    }
  });
};

// ── EVENT LISTENER ──────────────────────────────────────────

window.addEventListener("message", (event) => {
  if (event.data && event.data.type === "FRANKE_AUTOFILL_INIT") {
    console.log("Auto-fill triggered by popup.", event.data.payload);

    const profile = event.data.payload;
    if (!profile) return;

    const url = window.location.hostname;

    // Try exact mappers first
    for (const [domain, mapper] of Object.entries(mappers)) {
      if (url.includes(domain)) {
        mapper(profile);
        break;
      }
    }

    // Always run heuristics as a fallback to fill any fields the exact mapper missed
    runHeuristics(profile);

    // Notify popup or inject a success toast into the DOM
    alert("1ClickApply: Full Profile Auto-filled successfully!");
  }
});
