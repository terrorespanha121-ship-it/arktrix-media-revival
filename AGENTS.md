<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- The home page renders the cloned Realifestation storefront HTML from src/site/ (styles in public/site/theme.css, media via asset pointers in src/assets/site); edit content there rather than rebuilding it in JSX — keeps the clone pixel-faithful.
- Landing page bundles link to neutral /go/$slug server redirects (src/routes/go/$slug.ts) which hold the real checkout URLs and forward query params — keeps checkout URLs out of page source and strips the referrer.
- Members app lives at /vault (no login; plan tier via ?plan=starter|manifester|library, remembered in localStorage); PDFs are served from public/downloads.
- Purchase delivery emails go through Brevo only from the Hotmart webhook on PURCHASE_APPROVED, tagged realifestation-delivery with a per-transaction idempotency UUID — keeps this offer isolated from other Brevo projects and prevents duplicate sends.
