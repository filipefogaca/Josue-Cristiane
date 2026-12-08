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

## Project rules
- Registry data uses client-safe schemas and TanStack server functions in `src/lib/registry`; public reads use a publishable client and admin operations use authenticated RLS. Why: keep PII and privileged access outside the public data path.
- Schema changes use the managed migration tool and its versioned Drizzle SQL journal. Why: one applied history prevents duplicate migrations.
- Keep the admin route under the client-only authenticated layout and authorize every admin server function independently. Why: the route gate is not the RPC security boundary.
- Gift images stay in the private bucket; public pages get short-lived signed URLs created server-side only for paths referenced by gifts (media.server.ts). Why: workspace blocks public buckets; no credential or listing exposure.
- Public gift shape (`PublicGift`) never includes guest name or cancel token; reservations/cancellation must be atomic server-side ops. Why: privacy requirement.
- Palette lives only in `src/styles.css` tokens; pastel tokens (butter/rose/peach) are backgrounds only, text accents use `ink`. Why: pastels fail contrast as text.
