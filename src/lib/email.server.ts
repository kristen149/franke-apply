export type EmailOptions = {
  to: string;
  subject: string;
  html: string;
};

/**
 * Sends an email using the Resend REST API via native fetch.
 * Fallbacks to console logging if RESEND_API_KEY is not configured.
 */
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY || process.env.VITE_RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM || "frankeApply <info@frankeapply.com>";

  if (!apiKey) {
    console.warn("\n========================================================");
    console.warn("⚠️  RESEND_API_KEY is not configured in environment variables.");
    console.warn(`Simulating email to: ${options.to}`);
    console.warn(`Subject: ${options.subject}`);
    console.warn("Email HTML Content preview:");
    console.warn(options.html.slice(0, 1000) + (options.html.length > 1000 ? "\n...[truncated]..." : ""));
    console.warn("========================================================\n");
    return { success: true, id: "simulated-id" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [options.to],
        subject: options.subject,
        html: options.html,
      }),
    });

    const data = await response.json() as any;

    if (!response.ok) {
      console.error("[Resend API Error]:", data);
      return { success: false, error: data?.message || `HTTP error ${response.status}` };
    }

    return { success: true, id: data.id };
  } catch (error: any) {
    console.error("[Resend Connection Error]:", error);
    return { success: false, error: error?.message || String(error) };
  }
}

/**
 * Returns a consistent background color for a company logo avatar based on its name.
 */
function getCompanyColor(company: string | null): string {
  const colors = [
    "#0d9488", // Teal
    "#0ea5e9", // Sky
    "#2563eb", // Blue
    "#4f46e5", // Indigo
    "#7c3aed", // Violet
    "#db2777", // Pink
    "#ea580c", // Orange
    "#e11d48", // Rose
    "#16a34a", // Green
    "#854d0e"  // Yellow-Brown
  ];
  if (!company) return "#6b7280";
  const charCode = company.charCodeAt(0) + (company.charCodeAt(1) || 0);
  return colors[charCode % colors.length];
}

/**
 * Renders a premium HTML email template for job alerts.
 */
export function renderJobAlertsEmail(
  userName: string,
  alerts: Array<{ title: string; company: string | null; location: string | null; url: string; similarity: number }>
): string {
  const jobsListHtml = alerts
    .map(
      (job) => `
    <tr style="border-bottom: 1px solid #e5e7eb;">
      <td style="padding: 18px 0; vertical-align: top; width: 48px; padding-right: 16px;">
        <div style="width: 48px; height: 48px; border-radius: 10px; background-color: ${getCompanyColor(job.company)}; color: #ffffff; font-size: 20px; font-weight: 800; line-height: 48px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-shadow: 0 1px 2px rgba(0,0,0,0.15);">
          ${job.company ? job.company.charAt(0).toUpperCase() : 'J'}
        </div>
      </td>
      <td style="padding: 18px 0; vertical-align: top;">
        <div style="font-size: 16px; font-weight: 800; color: #1e293b; margin-bottom: 4px; line-height: 1.4;">
          ${job.title}
        </div>
        <div style="font-size: 14px; font-weight: 500; color: #64748b; margin-bottom: 8px;">
          ${job.company || "Unknown Company"} &bull; ${job.location || "Remote/Germany"}
        </div>
        <div style="display: inline-block; font-size: 11px; font-weight: 700; color: #0f766e; background-color: #f0fdfa; padding: 2px 10px; border-radius: 9999px; border: 1px solid #ccfbf1;">
          ${Math.round(job.similarity * 100)}% match
        </div>
      </td>
      <td style="padding: 18px 0; text-align: right; vertical-align: middle; width: 100px;">
        <a href="${job.url}" target="_blank" style="display: inline-block; background-color: #0284c7; color: #ffffff; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 18px; border-radius: 9999px; box-shadow: 0 2px 4px rgba(2, 132, 199, 0.2);">
          View Job
        </a>
      </td>
    </tr>
  `
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Job Matches Found!</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 40px 0;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.02); border: 1px solid #e2e8f0;">
        <!-- Header -->
        <tr>
          <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 40px 20px; text-align: center;">
            <table align="center" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
              <tr>
                <td style="vertical-align: middle; padding-right: 12px;">
                  <img src="https://frankeapply.com/__l5e/assets-v1/c016dbde-8324-4a21-8751-0369c08b6119/frankeApply.svg" alt="frankeApply Logo" width="36" height="36" style="display: block; width: 36px; height: 36px; border: none; outline: none;" />
                </td>
                <td style="vertical-align: middle;">
                  <span style="color: #ffffff; font-size: 26px; font-weight: 900; letter-spacing: -0.03em; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">frankeApply</span>
                </td>
              </tr>
            </table>
            <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 14px; font-weight: 500;">Your Automated Dream Job Finder</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding: 40px;">
            <h2 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 16px 0; letter-spacing: -0.02em;">Hello ${userName},</h2>
            <p style="font-size: 15px; line-height: 24px; color: #475569; margin: 0 0 28px 0;">
              We have found <strong>${alerts.length} new job matches</strong> that align with your active alerts preference. Take a look at your customized recommendations:
            </p>
            
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
              ${jobsListHtml}
            </table>

            <div style="margin-top: 40px; text-align: center;">
              <a href="https://frankeapply.com/alerts" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%); color: #ffffff; font-size: 15px; font-weight: 800; text-decoration: none; padding: 14px 32px; border-radius: 9999px; box-shadow: 0 4px 10px rgba(14, 165, 233, 0.35);">
                Go to Alerts Dashboard
              </a>
            </div>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background-color: #f8fafc; padding: 28px 40px; border-top: 1px solid #e2e8f0; text-align: center;">
            <p style="font-size: 12px; color: #64748b; margin: 0 0 8px 0; line-height: 1.5;">
              You received this because you have active job alert preferences on frankeApply.
            </p>
            <p style="font-size: 12px; color: #94a3b8; margin: 0; font-weight: 500;">
              &copy; 2026 frankeApply. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}
