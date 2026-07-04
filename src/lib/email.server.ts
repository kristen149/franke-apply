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
  const fromEmail = process.env.RESEND_FROM || "FrankenApply <onboarding@resend.dev>";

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
      <td style="padding: 16px 0;">
        <div style="font-size: 16px; font-weight: bold; color: #1f2937; margin-bottom: 4px;">
          ${job.title}
        </div>
        <div style="font-size: 14px; color: #4b5563; margin-bottom: 8px;">
          ${job.company || "Unknown Company"} &bull; ${job.location || "Remote/Germany"}
        </div>
        <div style="display: inline-block; font-size: 11px; font-weight: 600; color: #059669; background-color: #ecfdf5; padding: 2px 8px; border-radius: 9999px; margin-bottom: 8px;">
          ${Math.round(job.similarity * 100)}% match
        </div>
      </td>
      <td style="padding: 16px 0; text-align: right; vertical-align: middle; width: 100px;">
        <a href="${job.url}" target="_blank" style="display: inline-block; background-color: #0ea5e9; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none; padding: 8px 16px; border-radius: 9999px;">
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
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; margin: 0; padding: 40px 0;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #f3f4f6;">
        <!-- Header -->
        <tr>
          <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 40px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.025em;">FrankenApply</h1>
            <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 14px;">Your Automated Dream Job Finder</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding: 40px;">
            <h2 style="font-size: 20px; font-weight: 700; color: #111827; margin: 0 0 16px 0;">Hello ${userName},</h2>
            <p style="font-size: 15px; line-height: 24px; color: #374151; margin: 0 0 24px 0;">
              We have found <strong>${alerts.length} new job matches</strong> that match your active alerts preference. Take a look at the matches below:
            </p>
            
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
              ${jobsListHtml}
            </table>

            <div style="margin-top: 32px; text-align: center;">
              <a href="https://frankenapply.lovable.app/alerts" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%); color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 28px; border-radius: 9999px; box-shadow: 0 4px 6px -1px rgba(14, 165, 233, 0.4);">
                Go to Alerts Dashboard
              </a>
            </div>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background-color: #f9fafb; padding: 24px 40px; border-top: 1px solid #e5e7eb; text-align: center;">
            <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px 0;">
              You received this because you have active job alert preferences on FrankenApply.
            </p>
            <p style="font-size: 12px; color: #9ca3af; margin: 0;">
              &copy; 2026 FrankenApply. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}
