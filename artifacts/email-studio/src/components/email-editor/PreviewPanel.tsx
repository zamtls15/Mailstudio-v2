import { useEffect, useState } from "react";
import { marked } from "marked";
import { generateEmailHtml, type EmailTemplateProps } from "@/lib/email-template";

interface Props extends EmailTemplateProps {
  from: string;
  to: string;
}

export function PreviewPanel({ from, to, subject, ...emailProps }: Props) {
  const [html, setHtml] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const src = (emailProps.message ?? "").trim();
        const messageHtml = src
          ? await marked.parse(src, { async: true, breaks: true, gfm: true })
          : undefined;

        if (!cancelled) {
          setHtml(generateEmailHtml({ ...emailProps, subject, messageHtml }));
        }
      } catch {
        // ignore preview errors
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [from, to, subject, JSON.stringify(emailProps)]);

  return (
    <section className="flex h-full flex-col bg-muted/40">
      <div className="border-b border-border bg-background px-6 py-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Preview
        </div>
        <div className="mt-2 grid grid-cols-[60px_1fr] gap-y-1 text-sm">
          <span className="text-muted-foreground">From</span>
          <span className="truncate font-medium">{from || "—"}</span>
          <span className="text-muted-foreground">To</span>
          <span className="truncate font-medium">{to || "—"}</span>
          <span className="text-muted-foreground">Subject</span>
          <span className="truncate font-medium">{subject || "—"}</span>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto h-full max-w-[680px] overflow-hidden rounded-lg border border-border shadow-sm">
          <iframe
            title="Email preview"
            srcDoc={html}
            className="h-full min-h-[600px] w-full bg-white"
          />
        </div>
      </div>
    </section>
  );
}
