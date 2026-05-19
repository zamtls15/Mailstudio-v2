# Email Composer Studio

A split-pane email composition tool that lets you configure Resend settings, write markdown messages, preview rendered emails live, and send via Resend API.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/email-studio run dev` — run the frontend (port 24073)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite (at `/`)
- API: Express 5 (at `/api`)
- Email: Client-side HTML generation (pure TS template), Resend API for delivery
- Validation: Zod, Orval codegen
- Cloudflare Pages: `wrangler.toml` + `functions/api/email/send.ts`

## Where things live

- `artifacts/email-studio/` — React Vite frontend
  - `src/lib/email-template.ts` — pure HTML email template generator (runs in browser + edge)
  - `src/lib/email-config.ts` — localStorage config persistence
  - `src/components/email-editor/SettingsPanel.tsx` — left pane (config + compose)
  - `src/components/email-editor/PreviewPanel.tsx` — right pane (live preview)
  - `src/App.tsx` — main layout + send logic
  - `functions/api/email/send.ts` — Cloudflare Pages Function for email sending
  - `wrangler.toml` — Cloudflare Pages deployment config
- `artifacts/api-server/` — Express API server (for local dev)
  - `src/routes/email.ts` — `/api/email/send` endpoint
- `lib/api-spec/openapi.yaml` — API contract (source of truth)

## Architecture decisions

- **Client-side email rendering**: The email HTML is generated in the browser using a pure TS template function. No server-side JSX compilation needed — works in any runtime including Cloudflare Workers.
- **Dual-mode API**: In development (Replit), the Express server handles `/api/email/send`. In Cloudflare Pages production, `functions/api/email/send.ts` handles it transparently.
- **No database**: Config is persisted to `localStorage`. No auth, no persistence layer needed.
- **Cloudflare Pages**: Frontend builds to `dist/public/`, Workers function in `functions/`. Deploy with `wrangler pages deploy`.

## Cloudflare Deployment

```bash
# Build the frontend
pnpm --filter @workspace/email-studio run build

# Deploy to Cloudflare Pages (from artifacts/email-studio/)
cd artifacts/email-studio
npx wrangler pages deploy dist/public --project-name email-composer-studio
```

Or connect the `artifacts/email-studio` directory to a Cloudflare Pages project via the dashboard (Git integration).

## Product

- Left pane: Configuration (logo URL, sending address, company name, Resend API key) + Compose (to, subject, markdown message, optional CTA button)
- Right pane: Live email preview rendered in iframe, with From/To/Subject header
- Mobile: Tabbed layout switching between Settings and Preview
- Send button: sends to recipient; Test button: sends to your own sending address

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run codegen after changing `lib/api-spec/openapi.yaml`
- The Resend API key is stored in localStorage — warn users not to paste production keys on shared devices
- Cloudflare Pages Functions must use `EventContext` from `@cloudflare/workers-types`
- `wrangler.toml` is in `artifacts/email-studio/`, not the workspace root
