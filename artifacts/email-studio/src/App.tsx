import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { toast } from "sonner";
import { marked } from "marked";
import { SettingsPanel, type ComposeState } from "@/components/email-editor/SettingsPanel";
import { PreviewPanel } from "@/components/email-editor/PreviewPanel";
import { defaultConfig, loadConfig, saveConfig, type EmailConfig } from "@/lib/email-config";
import { generateEmailHtml } from "@/lib/email-template";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const initialCompose: ComposeState = {
  to: "",
  subject: "",
  message: "",
  ctaEnabled: false,
  ctaLabel: "Learn more",
  ctaUrl: "",
};

export default function App() {
  const [config, setConfig] = useState<EmailConfig>(defaultConfig);
  const [compose, setCompose] = useState<ComposeState>(initialCompose);
  const [sending, setSending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [mobileTab, setMobileTab] = useState<"settings" | "preview">("settings");

  useEffect(() => {
    setConfig(loadConfig());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveConfig(config);
  }, [config, hydrated]);

  const from =
    config.companyName && config.sendingDomain
      ? `${config.companyName} <${config.sendingDomain}>`
      : config.sendingDomain || "onboarding@resend.dev";

  const handleSend = async (overrideTo?: string) => {
    const to = overrideTo ?? compose.to;
    setSending(true);
    try {
      const src = compose.message.trim();
      const messageHtml = src
        ? await marked.parse(src, { async: true, breaks: true, gfm: true })
        : undefined;

      const html = generateEmailHtml({
        logoUrl: config.logoUrl,
        companyName: config.companyName,
        sendingDomain: config.sendingDomain,
        subject: compose.subject,
        message: compose.message,
        messageHtml,
        ctaEnabled: compose.ctaEnabled,
        ctaLabel: compose.ctaLabel,
        ctaUrl: compose.ctaUrl,
      });

      const res = await fetch(`${BASE}/api/email/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: config.apiKey,
          from,
          to,
          subject: compose.subject,
          html,
        }),
      });

      const body = (await res.json()) as { id?: string; error?: string };

      if (!res.ok) {
        throw new Error(body.error ?? `Server returned ${res.status}`);
      }

      toast.success("Email sent", { description: `Delivered to ${to}` });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send email";
      toast.error("Send failed", { description: message });
    } finally {
      setSending(false);
    }
  };

  const handleTestSend = () => {
    if (!config.sendingDomain.trim()) return;
    void handleSend(config.sendingDomain);
  };

  const settings = (
    <SettingsPanel
      config={config}
      onConfigChange={setConfig}
      compose={compose}
      onComposeChange={setCompose}
      onSend={() => void handleSend()}
      onTestSend={handleTestSend}
      sending={sending}
    />
  );

  const preview = (
    <PreviewPanel
      from={from}
      to={compose.to}
      subject={compose.subject}
      logoUrl={config.logoUrl}
      companyName={config.companyName}
      sendingDomain={config.sendingDomain}
      message={compose.message}
      ctaEnabled={compose.ctaEnabled}
      ctaLabel={compose.ctaLabel}
      ctaUrl={compose.ctaUrl}
    />
  );

  return (
    <div className="dark">
      {/* Desktop */}
      <div className="hidden h-screen w-full lg:grid lg:grid-cols-[2fr_3fr]">
        {settings}
        {preview}
      </div>

      {/* Mobile / tablet */}
      <div className="flex h-screen w-full flex-col lg:hidden">
        <div className="sticky top-0 z-10 flex shrink-0 border-b border-border bg-background">
          {(["settings", "preview"] as const).map((tab) => {
            const active = mobileTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMobileTab(tab)}
                className={
                  "flex-1 px-4 py-3 text-sm font-medium capitalize transition-colors " +
                  (active
                    ? "border-b-2 border-primary bg-background text-foreground"
                    : "border-b-2 border-transparent text-muted-foreground hover:text-foreground")
                }
              >
                {tab}
              </button>
            );
          })}
        </div>
        <div className="min-h-0 flex-1">
          {mobileTab === "settings" ? settings : preview}
        </div>
      </div>

      <Toaster richColors position="bottom-right" />
    </div>
  );
}
