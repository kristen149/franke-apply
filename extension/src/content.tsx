// content.tsx

console.log("1ClickApply Extension: Content Script Loaded");

// Mock user data that would normally be fetched securely from Supabase
let userProfile = {
  first_name: "John",
  last_name: "Doe",
  email: "john.doe@example.com",
  phone: "+49 123 456789",
  address_line: "Musterstraße 1",
  postal_code: "10115",
  city: "Berlin",
  linkedin_url: "https://linkedin.com/in/johndoe",
};

// ── EXACT MAPPERS ───────────────────────────────────────────
// For sites where we know the exact DOM structure

const mappers: Record<string, () => void> = {
  "linkedin.com": () => {
    console.log("Using LinkedIn exact mapper");
    const setInputValue = (selector: string, value: string) => {
      const el = document.querySelector(selector) as HTMLInputElement;
      if (el) {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };
    
    // Common LinkedIn Apply inputs
    setInputValue("input[id*='first-name']", userProfile.first_name);
    setInputValue("input[id*='last-name']", userProfile.last_name);
    setInputValue("input[id*='email']", userProfile.email);
    setInputValue("input[id*='phone']", userProfile.phone);
  },
  
  "stepstone.de": () => {
    console.log("Using StepStone exact mapper");
    const setInputValue = (selector: string, value: string) => {
      const el = document.querySelector(selector) as HTMLInputElement;
      if (el) {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    };
    
    setInputValue("input[name='firstName']", userProfile.first_name);
    setInputValue("input[name='lastName']", userProfile.last_name);
    setInputValue("input[name='email']", userProfile.email);
    setInputValue("input[name='phone']", userProfile.phone);
  }
};

// ── HEURISTIC ENGINE (AI FALLBACK) ──────────────────────────
// Scans labels, placeholders, and names for context

const runHeuristics = () => {
  console.log("Running heuristic fallback engine...");
  const inputs = document.querySelectorAll<HTMLInputElement>("input:not([type='hidden']):not([type='submit'])");
  
  inputs.forEach(input => {
    // Gather context
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const placeholder = (input.placeholder || "").toLowerCase();
    
    let labelText = "";
    if (input.labels && input.labels.length > 0) {
      labelText = input.labels[0].innerText.toLowerCase();
    } else {
      // Look for a nearby label or text node
      const prev = input.previousElementSibling;
      if (prev && prev.tagName === "LABEL") {
        labelText = (prev as HTMLElement).innerText.toLowerCase();
      }
    }
    
    const context = `${name} ${id} ${placeholder} ${labelText}`;
    
    const tryFill = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.style.backgroundColor = "#f0843433"; // highlight filled fields
      input.style.border = "1px solid #f08434";
    };

    // First Name
    if (context.includes("first") || context.includes("vorname") || context.includes("given name")) {
      tryFill(userProfile.first_name);
    }
    // Last Name
    else if (context.includes("last") || context.includes("nachname") || context.includes("surname") || context.includes("family name")) {
      tryFill(userProfile.last_name);
    }
    // Email
    else if (context.includes("email") || context.includes("e-mail") || input.type === "email") {
      tryFill(userProfile.email);
    }
    // Phone
    else if (context.includes("phone") || context.includes("telefon") || context.includes("mobile") || input.type === "tel") {
      tryFill(userProfile.phone);
    }
    // City
    else if (context.includes("city") || context.includes("stadt") || context.includes("ort")) {
      tryFill(userProfile.city);
    }
    // Zip Code
    else if (context.includes("zip") || context.includes("postal") || context.includes("plz") || context.includes("postleitzahl")) {
      tryFill(userProfile.postal_code);
    }
    // LinkedIn
    else if (context.includes("linkedin") || context.includes("profile")) {
      tryFill(userProfile.linkedin_url);
    }
  });

  // Future Mistral integration:
  // If heuristics fail for >50% of fields, gather all unknown fields and POST to Mistral Edge Function
  // const unknownFields = gatherUnknowns();
  // const mistralMap = await fetch('/api/mistral-map', { body: unknownFields });
  // applyMistralMap(mistralMap);
};

// ── EVENT LISTENER ──────────────────────────────────────────

window.addEventListener("message", (event) => {
  if (event.data && event.data.type === "FRANKE_AUTOFILL_INIT") {
    console.log("Auto-fill triggered by popup.");
    
    const url = window.location.hostname;
    let mapped = false;

    // Try exact mappers first
    for (const [domain, mapper] of Object.entries(mappers)) {
      if (url.includes(domain)) {
        mapper();
        mapped = true;
        break;
      }
    }

    // Fallback to heuristics
    if (!mapped) {
      runHeuristics();
    }
    
    // Notify popup or inject a success toast into the DOM
    alert("1ClickApply: Form fields auto-filled successfully!");
  }
});
