import { Router, type IRouter } from "express";
import { SendEmailBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/email/send", async (req, res) => {
  const parsed = SendEmailBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { apiKey, from, to, subject, html } = parsed.data;

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ from, to, subject, html }),
    });

    const body = await resendRes.json().catch(() => ({})) as {
      id?: string;
      message?: string;
      error?: string;
    };

    if (!resendRes.ok) {
      const msg = body.message ?? body.error ?? `Resend returned ${resendRes.status}`;
      res.status(400).json({ error: typeof msg === "string" ? msg : JSON.stringify(msg) });
      return;
    }

    res.json({ id: body.id ?? null });
  } catch (err) {
    req.log.error({ err }, "Failed to send email via Resend");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
