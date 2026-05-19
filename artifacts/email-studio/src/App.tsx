import { useEffect, useState, useCallback } from "react";
import { Toaster } from "sonner";
import { toast } from "sonner";
import { marked } from "marked";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfigPanel } from "@/components/email-editor/ConfigPanel";
import { ComposePanel } from "@/components/email-editor/ComposePanel";
import { PreviewPanel } from "@/components/email-editor/PreviewPanel";
import { defaultConfig, loadConfig, saveConfig, type EmailConfig } from "@/lib/email-config";
import { generateEmailHtml } from "@/lib/email-template";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface ComposeState {
  to: string;
  subject: string;
  message: string;
  ctaEnabled: boolean;
  ctaLabel: string;
  ctaUrl: string;
}

const initialCompose: ComposeState = {
  to: "",
  subject: "",
  message: "",
  ctaEnabled: false,
  ctaLabel: "Learn more",
  ctaUrl: "",
};

function useTheme() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem("theme");
    if (stored) return stored === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

export default function App() {
  const { dark, toggle } = useTheme();
  const [config, setConfig] = useState<EmailConfig>(defaultConfig);
  const [compose, setCompose] = useState<ComposeState>(initialCompose);
  const [sending, setSending] = useState(false);
  const [hydrated, setHydrated] = useState(false);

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

  const handleSend = useCallback(
    async (overrideTo?: string) => {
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
        if (!res.ok) throw new Error(body.error ?? `Server returned ${res.status}`);
        toast.success("Email sent", { description: `Delivered to ${to}` });
      } catch (err) {
        toast.error("Send failed", {
          description: err instanceof Error ? err.message : "Failed to send email",
        });
      } finally {
        setSending(false);
      }
    },
    [compose, config, from]
  );

  const handleTestSend = useCallback(() => {
    if (!config.sendingDomain.trim()) return;
    void handleSend(config.sendingDomain);
  }, [config.sendingDomain, handleSend]);

  const previewProps = {
    from,
    to: compose.to,
    subject: compose.subject,
    logoUrl: config.logoUrl,
    companyName: config.companyName,
    sendingDomain: config.sendingDomain,
    message: compose.message,
    ctaEnabled: compose.ctaEnabled,
    ctaLabel: compose.ctaLabel,
    ctaUrl: compose.ctaUrl,
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between px-4">
          <div>
            <h1 className="text-base font-semibold tracking-tight">Email Composer</h1>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Compose &amp; send via Resend
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label="Toggle theme"
            className="h-9 w-9"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Mobile: 3-tab layout */}
      <div className="lg:hidden">
        <Tabs defaultValue="config" className="flex h-[calc(100dvh-3.5rem)] flex-col">
          <TabsList className="grid w-full grid-cols-3 rounded-none border-b bg-background px-0">
            <TabsTrigger
              value="config"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              Config
            </TabsTrigger>
            <TabsTrigger
              value="compose"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              Compose
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              Preview
            </TabsTrigger>
          </TabsList>
          <TabsContent value="config" className="mt-0 flex-1 overflow-auto">
            <ConfigPanel config={config} onConfigChange={setConfig} />
          </TabsContent>
          <TabsContent value="compose" className="mt-0 flex-1 overflow-auto">
            <ComposePanel
              compose={compose}
              onComposeChange={setCompose}
              config={config}
              onSend={() => void handleSend()}
              onTestSend={handleTestSend}
              sending={sending}
            />
          </TabsContent>
          <TabsContent value="preview" className="mt-0 flex-1 overflow-auto">
            <PreviewPanel {...previewProps} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop: split pane */}
      <div className="hidden lg:flex" style={{ height: "calc(100dvh - 3.5rem)" }}>
        {/* Left column: tabbed Config + Compose */}
        <div className="flex w-[420px] shrink-0 flex-col border-r">
          <Tabs defaultValue="compose" className="flex flex-1 flex-col overflow-hidden">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-background px-0">
              <TabsTrigger
                value="config"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                Configuration
              </TabsTrigger>
              <TabsTrigger
                value="compose"
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                Compose
              </TabsTrigger>
            </TabsList>
            <TabsContent value="config" className="mt-0 flex-1 overflow-auto">
              <ConfigPanel config={config} onConfigChange={setConfig} />
            </TabsContent>
            <TabsContent value="compose" className="mt-0 flex-1 overflow-auto">
              <ComposePanel
                compose={compose}
                onComposeChange={setCompose}
                config={config}
                onSend={() => void handleSend()}
                onTestSend={handleTestSend}
                sending={sending}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Right column: Preview */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <PreviewPanel {...previewProps} />
        </div>
      </div>

      <Toaster richColors position="bottom-right" />
    </div>
  );
}
