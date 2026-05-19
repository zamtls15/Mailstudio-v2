export interface EmailTemplateProps {
  logoUrl?: string;
  companyName?: string;
  sendingDomain?: string;
  subject?: string;
  message?: string;
  messageHtml?: string;
  ctaEnabled?: boolean;
  ctaLabel?: string;
  ctaUrl?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, "&quot;");
}

export function generateEmailHtml(props: EmailTemplateProps): string {
  const {
    logoUrl,
    companyName,
    sendingDomain,
    subject,
    message,
    messageHtml,
    ctaEnabled,
    ctaLabel,
    ctaUrl,
  } = props;

  const logoSection = logoUrl
    ? `<div style="margin-bottom:40px">
        <img src="${escapeAttr(logoUrl)}" alt="${escapeAttr(companyName || "Logo")}" height="32" style="display:block" />
      </div>`
    : "";

  const bodyContent = messageHtml
    ? `<div style="color:#b3b3b3;font-size:16px;line-height:1.6;margin:0 0 32px 0">${messageHtml}</div>`
    : `<p style="color:#b3b3b3;font-size:16px;line-height:1.6;white-space:pre-wrap;margin:0 0 32px 0">${escapeHtml(message || "Your message will appear here.")}</p>`;

  const ctaSection =
    ctaEnabled && ctaUrl
      ? `<div style="margin-bottom:32px">
          <a href="${escapeAttr(ctaUrl)}"
             style="background-color:#ffffff;color:#131313;padding:14px 28px;border-radius:6px;font-weight:600;font-size:14px;text-decoration:none;display:inline-block">
            ${escapeHtml(ctaLabel || "Learn more")}
          </a>
        </div>`
      : "";

  const footerParts = [
    companyName ? escapeHtml(companyName) : "",
    sendingDomain ? `· ${escapeHtml(sendingDomain)}` : "",
  ].filter(Boolean);
  const footerText = footerParts.length ? footerParts.join(" ") : "Your company";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject || "New message")}</title>
</head>
<body style="background-color:#131313;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;margin:0;padding:0">
  <div style="background-color:#131313;max-width:640px;margin:0 auto;padding:48px 32px">
    ${logoSection}
    <h1 style="color:#ffffff;font-size:44px;line-height:1.1;font-weight:800;letter-spacing:-0.02em;text-transform:uppercase;margin:0 0 24px 0">New Message</h1>
    ${bodyContent}
    ${ctaSection}
    <hr style="border:none;border-top:1px solid #2a2a2a;margin:40px 0 24px 0" />
    <p style="color:#666666;font-size:12px;margin:0">${footerText}</p>
  </div>
</body>
</html>`;
}
