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
- Actor profiles, workflow edits and PDF settings remain client-first; producer budgets persist as private account-owned Cloud snapshots with the participant IDs, names and financial inputs needed to restore the calculation independently of a local actor import.
- Keep spreadsheet parsing, media normalization, and PDF export in dedicated feature modules so UI components remain focused and testable.
- AI actor matching runs only in a server function (src/lib/ai-match.functions.ts) to keep the gateway key server-side; authenticated budget server functions use the caller-scoped client and never an admin client.
- Intake translations, validation, signature input and export stay in dedicated feature modules; the Sheets server function validates the same form and derives fixed columns to prevent arbitrary spreadsheet writes.
- Shared site metadata is derived from one client-safe module and emitted on leaf routes to keep social previews and descriptions consistent.
- Unknown actor weights remain unset; unrestricted filters include them and restricted weight ranges exclude them to avoid inventing measurements.
- Producer formulas and input normalization live in a browser-safe calculation module, with a dedicated persisted plan store; both summary and calculator use the same budget aggregate to reconcile gross fees, withholding, employer taxes and totals.
- Numeric fields backed by numbers use the shared NumericInput text draft and validator so clearing and decimal entry never force a leading zero; string-backed intake drafts retain their existing validation.
- Budget synchronization loads before enabling edits, serializes debounced writes with revision checks, retains failed local drafts per owner and clears private calculator state on sign-out to avoid data loss and cross-account leakage.

- Manual actor prices belong to persisted budget plans, never actor profiles; analytics derives its figures from the shared budget aggregate so views reconcile.
- Intake portraits use a dedicated browser JPEG normalizer bounded below Sheets' cell limit and append their export column; embedded portraits respect blocked public storage and preserve existing spreadsheet column positions.
- Profile image rendering is shared across cards and dossiers; book entrance uses local transforms rather than morphing narrow shelf spines into full pages to avoid stretched text and mobile clipping.
- Imported intake field formatting and pitching privacy are shared by profile and book views so exported machine keys do not become UI labels or leak private contact fields.

- Localized UI uses a shared locale store and source catalog; imported/exported profile labels use the intake label map while internal typed identities remain stable for budget integrity.
- Intake expression galleries use bounded validated JPEG arrays in a dedicated module so local drafts and spreadsheet cells stay safe.
- Count-dependent candidate and age labels use the shared localization plural helpers so Russian endings stay consistent across actor views.
- Screenplay file extraction, validated AI results and scene-based shift proposals live in dedicated feature modules; authenticated screenplay analysis uses the Gateway SDK without modifying actor matching.
- Scene references are namespaced by import; budget plans preserve scene provenance and user-entered productivity, while only explicit confirmation changes paid shifts.
- Shared casting dialogs use a dedicated Radix-based module so keyboard dismissal, focus trapping and background scroll locking are consistent without importing the dashboard.
- Producer budget settings use a shared accordion module in both calculation views, and actor rows reveal their existing inputs without changing formulas or persisted data; this keeps editing consistent and the summary scannable.
- The application monogram is a client-safe vector component separate from editable project identity so branding never overwrites user project names.
- Social profile actions resolve existing readable or raw contact fields in a dedicated module and validate destination hosts; this preserves actor data and prevents unsafe or empty links.

- Calculator, summary and optional PDF attachment consume one cached producer aggregate; report and PDF modules only format its ready values so exports cannot invent financial formulas.
- Budget PDF pages and preview share block pagination; the attachment is opt-in per export dialog and the original actor-page renderer remains unchanged.
