import { Loader2, Send, FlaskConical, Mail, MousePointerClick } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { EmailConfig } from "@/lib/email-config";
import type { ComposeState } from "@/App";

interface Props {
  compose: ComposeState;
  onComposeChange: (next: ComposeState) => void;
  config: EmailConfig;
  onSend: () => void;
  onTestSend: () => void;
  sending: boolean;
}

export function ComposePanel({
  compose,
  onComposeChange,
  config,
  onSend,
  onTestSend,
  sending,
}: Props) {
  const set = <K extends keyof ComposeState>(key: K, value: ComposeState[K]) =>
    onComposeChange({ ...compose, [key]: value });

  const canSend =
    !!compose.to.trim() &&
    !!compose.subject.trim() &&
    !!compose.message.trim() &&
    !!config.apiKey.trim() &&
    !sending;

  const canTest = !!config.apiKey.trim() && !!config.sendingDomain.trim() && !sending;
  const charCount = compose.message.length;

  return (
    <div className="space-y-4 p-4">
      {/* Recipient */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Recipient</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <Field label="To">
            <Input
              type="email"
              value={compose.to}
              onChange={(e) => set("to", e.target.value)}
              placeholder="recipient@example.com"
            />
          </Field>
          <Field label="Subject">
            <Input
              value={compose.subject}
              onChange={(e) => set("subject", e.target.value)}
              placeholder="Quick note from us"
            />
          </Field>
        </CardContent>
      </Card>

      {/* Message */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Message</CardTitle>
            <Badge variant="secondary" className="text-xs font-normal">
              Markdown
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Supports **bold**, *italic*, [links](url), and more
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={compose.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder="Write your message here...&#10;&#10;Supports **bold**, *italic*, and [links](https://example.com)"
            rows={8}
            className="resize-y font-mono text-sm"
          />
          <p className="mt-1.5 text-right text-xs text-muted-foreground">
            {charCount} {charCount === 1 ? "character" : "characters"}
          </p>
        </CardContent>
      </Card>

      {/* CTA */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MousePointerClick className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm">Call to Action</CardTitle>
            </div>
            <Switch
              id="cta-toggle"
              checked={compose.ctaEnabled}
              onCheckedChange={(v) => set("ctaEnabled", v)}
            />
          </div>
          <CardDescription className="text-xs">
            Add a button at the bottom of the email
          </CardDescription>
        </CardHeader>
        {compose.ctaEnabled && (
          <CardContent className="space-y-3 pt-1">
            <Field label="Button label">
              <Input
                value={compose.ctaLabel}
                onChange={(e) => set("ctaLabel", e.target.value)}
                placeholder="Learn more"
              />
            </Field>
            <Field label="Button URL">
              <Input
                type="url"
                value={compose.ctaUrl}
                onChange={(e) => set("ctaUrl", e.target.value)}
                placeholder="https://yourdomain.com"
              />
            </Field>
          </CardContent>
        )}
      </Card>

      {/* Send actions */}
      <Card>
        <CardContent className="pt-4">
          <div className="space-y-3">
            <Button
              onClick={onSend}
              disabled={!canSend}
              className="w-full"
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
              className="w-full"
              title="Send a test email to your own sending address"
            >
              <FlaskConical className="mr-2 h-4 w-4" />
              Send Test to My Address
            </Button>

            {!config.apiKey.trim() && (
              <p className="text-center text-xs text-muted-foreground">
                Add your Resend API key in Configuration to send
              </p>
            )}
          </div>
        </CardContent>
      </Card>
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
