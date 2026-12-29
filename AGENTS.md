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

<!-- AGENT-MEMORY:BEGIN -->
- ImpAct is a single-route tabbed app; localStorage (src/lib/impact-store.ts) stays the source of truth so the app works offline.
- Optional Google sign-in + Pro-only sync via src/lib/cloud-sync.ts: whole state stored as jsonb in public.user_state (one row per user, RLS own-row); merge on sign-in, debounced upsert on change.
- Pro license keys are normalized client-side but validated against admin-only license records in Lovable Cloud; user_roles plus has_role gates every admin operation, and activated codes stay in ImpactState for online revocation checks without weakening offline access.
- Offline/PWA: vite-plugin-pwa generateSW, registered only via src/lib/pwa.ts (guards dev/preview) — preview must never run a SW.
- PWA output belongs in dist/client; SSR navigation uses Workbox's default runtime cache, seeded after registration, because there is no index.html fallback.
- Keep install-prompt and connectivity state in the root PwaProvider so Settings and the dismissible banner share one browser event listener without changing local-first data or auth.
- Gratitude journals filter the original collection by an optional discriminator; absent values resolve to the daily journal to preserve legacy entries. Edits update entries by ID via the shared journal helper, preserving original dates and journal membership.
- Vision uses a lazily loaded client-only React Flow canvas; persist plain node positions, content, edges, and freehand points in ImpactState so boards share offline, backup, and sync paths. Perfect Freehand renders points inside ViewportPortal so ink follows pan and zoom; runtime card callbacks never enter saved state.
- Keep one adaptive app with a desktop sidebar and wide section grids above 1024px, and compact bottom navigation below it, so both form factors share saved data and offline behavior.
- Resolve appearance through the existing forceNight preference (null for automatic) and apply theme classes to the document root; this preserves saved choices and themes every tab consistently, including Unwind.
- Edit saved 90-day goals by ID through vision-goals; milestone drafts retain individual completion flags and optional YYYY-MM-DD deadlines so edits never reset progress and legacy undated milestones remain valid. Render deadline dates in local time without UTC conversion.
- Daily rollover reclassifies past daily gratitude in place and runs on load, focus and a minute interval; preserve IDs, dates, text and photos and never copy existing memories.
- User-uploaded Unwind audio stays as a Blob in browser IndexedDB, not localStorage or sync JSON, so large audio remains playable offline without breaking normal backups.
- Shared daily action helpers own priority counter changes and meal edits so controls can be tested independently of presentation.
- Home's command center derives balance, suggestions and goal steps from existing ImpactState through pure helpers in src/lib/command-center.ts; add no parallel tracking store, so offline, backup and sync keep working unchanged.
<!-- AGENT-MEMORY:END -->
