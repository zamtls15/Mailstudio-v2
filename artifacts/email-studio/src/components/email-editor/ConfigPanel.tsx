import { useState } from "react";
import { AlertTriangle, Eye, EyeOff, Settings2, Globe, Building2, KeyRound } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { EmailConfig } from "@/lib/email-config";

interface Props {
  config: EmailConfig;
  onConfigChange: (next: EmailConfig) => void;
}

export function ConfigPanel({ config, onConfigChange }: Props) {
  const [revealKey, setRevealKey] = useState(false);

  const setConfig = <K extends keyof EmailConfig>(key: K, value: EmailConfig[K]) =>
    onConfigChange({ ...config, [key]: value });

  const isConfigured = !!config.apiKey.trim() && !!config.sendingDomain.trim();

  return (
    <div className="space-y-4 p-4">
      {/* Status badge */}
      <div className="flex items-center gap-2">
        <Badge variant={isConfigured ? "default" : "secondary"} className="text-xs">
          {isConfigured ? "Ready to send" : "Setup required"}
        </Badge>
        <span className="text-xs text-muted-foreground">Stored in localStorage</span>
      </div>

      {/* Sender identity */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Sender Identity</CardTitle>
          </div>
          <CardDescription className="text-xs">
            How your emails appear to recipients
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Field label="Company name">
            <Input
              value={config.companyName}
              onChange={(e) => setConfig("companyName", e.target.value)}
              placeholder="Acme Inc."
            />
          </Field>

          <Field label="Logo URL">
            <Input
              value={config.logoUrl}
              onChange={(e) => setConfig("logoUrl", e.target.value)}
              placeholder="https://yourdomain.com/logo.png"
            />
            {config.logoUrl && (
              <div className="mt-1.5 flex items-center gap-2">
                <img
                  src={config.logoUrl}
                  alt="Logo preview"
                  className="h-6 max-w-[120px] object-contain"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
                />
              </div>
            )}
          </Field>
        </CardContent>
      </Card>

      {/* Sending */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Sending</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Your verified Resend domain and API key
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Field label="From address">
            <Input
              value={config.sendingDomain}
              onChange={(e) => setConfig("sendingDomain", e.target.value)}
              placeholder="hello@yourdomain.com"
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

          <Field label="Resend API key">
            <div className="relative">
              <Input
                type={revealKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(e) => setConfig("apiKey", e.target.value)}
                placeholder="re_..."
                className="pr-9"
              />
              <button
                type="button"
                onClick={() => setRevealKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={revealKey ? "Hide" : "Show"}
              >
                {revealKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Get your key at{" "}
              <a
                href="https://resend.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-foreground"
              >
                resend.com/api-keys
              </a>
            </p>
          </Field>
        </CardContent>
      </Card>

      {/* Preview of from field */}
      {(config.companyName || config.sendingDomain) && (
        <Card className="bg-muted/50">
          <CardContent className="py-3">
            <div className="flex items-center gap-2">
              <Settings2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <p className="truncate text-xs text-muted-foreground">
                Emails will show:{" "}
                <span className="font-medium text-foreground">
                  {config.companyName && config.sendingDomain
                    ? `${config.companyName} <${config.sendingDomain}>`
                    : config.sendingDomain || config.companyName}
                </span>
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      {children}
    </div>
  );
}
