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
