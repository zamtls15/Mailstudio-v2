import type { EventContext } from "@cloudflare/workers-types";

interface SendEmailInput {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}

interface SendEmailResult {
  id: string | null;
}

interface ErrorResult {
  error: string;
}

export async function onRequestPost(
  context: EventContext<Record<string, unknown>, string, Record<string, unknown>>
): Promise<Response> {
  try {
    const body = (await context.request.json()) as SendEmailInput;

    const { apiKey, from, to, subject, html } = body;

    if (!apiKey || !from || !to || !subject || !html) {
      const result: ErrorResult = { error: "Missing required fields: apiKey, from, to, subject, html" };
      return Response.json(result, { status: 400 });
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ from, to, subject, html }),
    });

    const resendBody = await resendRes.json().catch(() => ({})) as { id?: string; message?: string; error?: string };

    if (!resendRes.ok) {
      const msg =
        (resendBody as { message?: string; error?: string }).message ||
        (resendBody as { message?: string; error?: string }).error ||
        `Resend returned ${resendRes.status}`;
      const result: ErrorResult = { error: typeof msg === "string" ? msg : JSON.stringify(msg) };
      return Response.json(result, { status: 400 });
    }

    const result: SendEmailResult = { id: resendBody.id ?? null };
    return Response.json(result);
  } catch (err) {
    const result: ErrorResult = {
      error: err instanceof Error ? err.message : "Internal server error",
    };
    return Response.json(result, { status: 500 });
  }
}
