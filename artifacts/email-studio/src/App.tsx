import { useEffect, useState, useCallback, useRef } from "react";
import { Route, Switch, Link } from "wouter";
import { Toaster } from "sonner";
import { toast } from "sonner";
import { marked } from "marked";
import { Moon, Sun, BookOpen } from "lucide-react";
import { getDb } from "@/lib/db";
import { insertEmailSend } from "@workspace/db/turso";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfigPanel } from "@/components/email-editor/ConfigPanel";
import { ComposePanel } from "@/components/email-editor/ComposePanel";
import { PreviewPanel } from "@/components/email-editor/PreviewPanel";
import { SendHistory } from "@/components/email-editor/SendHistory";
import { defaultConfig, loadConfig, saveConfig, type EmailConfig } from "@/lib/email-config";
import { generateEmailHtml } from "@/lib/email-template";
import { parseUrlParams, applyUrlParams, hasUrlParams } from "@/lib/url-params";
import DocsPage from "@/pages/docs";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export interface ComposeState {
  to: string;
  subject: string;
  message: string;
  ctaEnabled: boolean;
  ctaLabel: string;
  ctaUrl: string;
}

const defaultCompose: ComposeState = {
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
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}

function ComposerLayout() {
  const { dark, toggle } = useTheme();
  // `savedConfig` mirrors what is actually in localStorage
  const [savedConfig, setSavedConfig] = useState<EmailConfig>(defaultConfig);
  // `config` is the live editing state (may differ from savedConfig)
  const [config, setConfig] = useState<EmailConfig>(defaultConfig);
  const [compose, setCompose] = useState<ComposeState>(defaultCompose);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const loaded = loadConfig();
    setConfig(loaded);
    setSavedConfig(loaded);

    // Apply URL params on first load
    const params = parseUrlParams();
    if (hasUrlParams(params)) {
      setCompose((base) => applyUrlParams(base, params));
    }
  }, []);

  // True when the user has made changes that haven't been saved yet
  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  const handleSaveConfig = useCallback(() => {
    saveConfig(config);
    setSavedConfig({ ...config });
    toast.success("Configuration saved", { description: "Your settings have been saved." });
  }, [config]);

  const from =
    config.companyName && config.sendingDomain
      ? `${config.companyName} <${config.sendingDomain}>`
      : config.sendingDomain || "onboarding@resend.dev";

  // Ref so history panel can refresh after a send
  const historyKey = useRef(0);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const handleSend = useCallback(
    async (overrideTo?: string) => {
      const to = overrideTo ?? compose.to;
      setSending(true);
      let status: "sent" | "failed" = "failed";
      let resendId: string | undefined;
      let errorMsg: string | undefined;

      try {
        const src = compose.message.trim();
        const messageHtml = src
          ? await marked.parse(src, { async: true, breaks: true, gfm: true })
          : undefined;

        const html = generateEmailHtml({
          logoUrl: config.logoUrl,
          companyName: config.companyName,
          companyAddress: config.companyAddress,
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

        status = "sent";
        resendId = body.id;
        toast.success("Email sent", { description: `Delivered to ${to}` });
      } catch (err) {
        errorMsg = err instanceof Error ? err.message : "Failed to send email";
        toast.error("Send failed", { description: errorMsg });
      } finally {
        // Record to DB regardless of outcome (skipped when Turso is not configured)
        try {
          const db = await getDb();
          if (!db) throw new Error("DB not configured");
          await insertEmailSend(db, {
            id: crypto.randomUUID(),
            createdAt: new Date(),
            toAddress: to,
            fromAddress: from,
            subject: compose.subject,
            status,
            resendId: resendId ?? null,
            error: errorMsg ?? null,
          });
          historyKey.current += 1;
          setHistoryRefresh(historyKey.current);
        } catch {
          // DB errors are non-fatal — don't interrupt the UX
        }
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

  const header = (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-4">
        <div>
          <h1 className="text-base font-semibold tracking-tight">Email Composer</h1>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Compose &amp; send via Resend
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/docs">
            <Button variant="ghost" size="icon" aria-label="Documentation" className="h-9 w-9">
              <BookOpen className="h-4 w-4" />
            </Button>
          </Link>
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
      </div>
    </header>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {header}

      {/* Mobile: 4-tab layout */}
      <div className="lg:hidden">
        <Tabs defaultValue="compose" className="flex h-[calc(100dvh-3.5rem)] flex-col">
          <TabsList className="grid w-full grid-cols-4 rounded-none border-b bg-background px-0">
            {(["config", "compose", "preview", "history"] as const).map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="rounded-none border-b-2 border-transparent capitalize data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {tab}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="config" className="mt-0 flex-1 overflow-auto">
            <ConfigPanel config={config} onConfigChange={setConfig} isDirty={isDirty} onSave={handleSaveConfig} />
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
          <TabsContent value="history" className="mt-0 flex-1 overflow-auto">
            <SendHistory key={historyRefresh} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Desktop: split pane */}
      <div className="hidden lg:flex" style={{ height: "calc(100dvh - 3.5rem)" }}>
        <div className="flex w-[420px] shrink-0 flex-col border-r">
          <Tabs defaultValue="compose" className="flex flex-1 flex-col overflow-hidden">
            <TabsList className="grid w-full grid-cols-3 rounded-none border-b bg-background px-0">
              {(["config", "compose", "history"] as const).map((tab) => (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className="rounded-none border-b-2 border-transparent capitalize data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  {tab === "config" ? "Config" : tab === "compose" ? "Compose" : "History"}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="config" className="mt-0 flex-1 overflow-auto">
              <ConfigPanel config={config} onConfigChange={setConfig} isDirty={isDirty} onSave={handleSaveConfig} />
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
            <TabsContent value="history" className="mt-0 flex-1 overflow-auto">
              <SendHistory key={historyRefresh} />
            </TabsContent>
          </Tabs>
        </div>
        <div className="flex flex-1 flex-col overflow-hidden">
          <PreviewPanel {...previewProps} />
        </div>
      </div>

      <Toaster richColors position="bottom-right" />
    </div>
  );
}

export default function App() {
  return (
    <Switch>
      <Route path="/docs" component={DocsPage} />
      <Route component={ComposerLayout} />
    </Switch>
  );
}
