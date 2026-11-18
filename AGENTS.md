<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- The casting dashboard is a client-first application: actor data, workflow edits, and PDF settings persist in Zustand/localStorage because no shared backend is required.
- Keep spreadsheet parsing, media normalization, and PDF export in dedicated feature modules so UI components remain focused and testable.
- AI actor matching runs only in a server function (src/lib/ai-match.functions.ts) — keeps the gateway key server-side; all other data stays client-side.
- Intake translations, validation, signature input and export stay in dedicated feature modules; the Sheets server function validates the same form and derives fixed columns to prevent arbitrary spreadsheet writes.
- Shared site metadata is derived from one client-safe module and emitted on leaf routes to keep social previews and descriptions consistent.
- Unknown actor weights remain unset; unrestricted filters include them and restricted weight ranges exclude them to avoid inventing measurements.
- Producer formulas and input normalization live in a browser-safe calculation module, with a dedicated persisted plan store; both summary and calculator use the same budget aggregate to reconcile gross fees, withholding, employer taxes and totals.
- Numeric fields backed by numbers use the shared NumericInput text draft and validator so clearing and decimal entry never force a leading zero; string-backed intake drafts retain their existing validation.
