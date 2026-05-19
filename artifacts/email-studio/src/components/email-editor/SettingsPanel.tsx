import { useState } from "react";
import { AlertTriangle, Eye, EyeOff, Loader2, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import type { EmailConfig } from "@/lib/email-config";

export interface ComposeState {
  to: string;
  subject: string;
  message: string;
  ctaEnabled: boolean;
  ctaLabel: string;
  ctaUrl: string;
}

interface Props {
  config: EmailConfig;
  onConfigChange: (next: EmailConfig) => void;
  compose: ComposeState;
  onComposeChange: (next: ComposeState) => void;
  onSend: () => void;
  onTestSend: () => void;
  sending: boolean;
}

export function SettingsPanel({
  config,
  onConfigChange,
  compose,
  onComposeChange,
  onSend,
  onTestSend,
  sending,
}: Props) {
  const [revealKey, setRevealKey] = useState(false);

  const setConfig = <K extends keyof EmailConfig>(key: K, value: EmailConfig[K]) =>
    onConfigChange({ ...config, [key]: value });
  const setCompose = <K extends keyof ComposeState>(key: K, value: ComposeState[K]) =>
    onComposeChange({ ...compose, [key]: value });

  const canSend =
    !!compose.to.trim() &&
    !!compose.subject.trim() &&
    !!compose.message.trim() &&
    !!config.apiKey.trim() &&
    !sending;

  const canTest =
    !!config.apiKey.trim() && !!config.sendingDomain.trim() && !sending;

  return (
    <aside className="flex h-full flex-col overflow-y-auto border-r border-border bg-background">
      <div className="border-b border-border px-6 py-5">
        <h1 className="text-lg font-semibold tracking-tight">Email Composer</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Compose, preview, and send via Resend
        </p>
      </div>

      <div className="space-y-8 px-6 py-6">
        <section className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Configuration
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Stored in localStorage. Don&apos;t paste production keys.
            </p>
          </div>

          <Field label="Logo URL">
            <Input
              value={config.logoUrl}
              onChange={(e) => setConfig("logoUrl", e.target.value)}
              placeholder="https://yourdomain.com/logo.png"
            />
          </Field>

          <Field label="Sending address">
            <Input
              value={config.sendingDomain}
              onChange={(e) => setConfig("sendingDomain", e.target.value)}
              placeholder="mail@yourdomain.com"
            />
            {config.sendingDomain.trim() === "" && (
              <div className="flex items-start gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Using Resend test sender — add your domain to send from a custom address
                </span>
              </div>
            )}
          </Field>

          <Field label="Company name">
            <Input
              value={config.companyName}
              onChange={(e) => setConfig("companyName", e.target.value)}
              placeholder="Acme Inc."
            />
          </Field>

          <Field label="Resend API key">
            <div className="relative">
              <Input
                type={revealKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(e) => setConfig("apiKey", e.target.value)}
                placeholder="re_..."
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setRevealKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                aria-label={revealKey ? "Hide API key" : "Show API key"}
              >
                {revealKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
        </section>

        <Separator />

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Compose
          </h2>

          <Field label="To">
            <Input
              type="email"
              value={compose.to}
              onChange={(e) => setCompose("to", e.target.value)}
              placeholder="recipient@example.com"
            />
          </Field>

          <Field label="Subject">
            <Input
              value={compose.subject}
              onChange={(e) => setCompose("subject", e.target.value)}
              placeholder="Quick note"
            />
          </Field>

          <Field label="Message (supports Markdown)">
            <Textarea
              value={compose.message}
              onChange={(e) => setCompose("message", e.target.value)}
              placeholder="Write your message..."
              rows={10}
              className="resize-y"
            />
          </Field>

          <div className="space-y-3 rounded-md border border-border p-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="cta-toggle" className="text-sm">
                Include call-to-action button
              </Label>
              <Switch
                id="cta-toggle"
                checked={compose.ctaEnabled}
                onCheckedChange={(v) => setCompose("ctaEnabled", v)}
              />
            </div>
            {compose.ctaEnabled && (
              <div className="space-y-3">
                <Field label="Button label">
                  <Input
                    value={compose.ctaLabel}
                    onChange={(e) => setCompose("ctaLabel", e.target.value)}
                    placeholder="Learn more"
                  />
                </Field>
                <Field label="Button URL">
                  <Input
                    value={compose.ctaUrl}
                    onChange={(e) => setCompose("ctaUrl", e.target.value)}
                    placeholder="https://yourdomain.com"
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              onClick={onSend}
              disabled={!canSend}
              className="flex-1"
              size="lg"
            >
              {sending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Send Email
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={onTestSend}
              disabled={!canTest}
              className="w-24"
              title="Send a test email to your sending address"
            >
              Test
            </Button>
          </div>
        </section>
      </div>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
