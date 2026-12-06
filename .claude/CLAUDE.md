# Project Rules

## Project
Weekly suki produce consolidation and order management system (React + Vite + TypeScript + Supabase).
Reference files live in `hidden_stuff/` (the plan and the old HTML prototype).
Open questions for the business live in `questions for business/`.

## Documentation rule (Obsidian)
- Document the work in the Obsidian vault folder: `D:\Works_Larry\Larry_Obsidian_Vault\Larry Vault\System\BPM`
- Notes there: `00 Index.md` (status table), `Changelog.md`, `Setup and Supabase.md`, `Database Schema.md`, `Pages.md`, `Assumptions and Open Questions.md`.
- After finishing any page, feature, database change or fix: update the matching notes (add to Changelog, update Pages / Database Schema / status table, record new assumptions or Supabase gotchas).
- Write in simple language, use `[[Note Name]]` links between notes, plain Markdown tables.

## Search scope rules (keep the PC safe)
- Only look inside the project folder and the Obsidian `BPM` notes folder. Never scan a whole drive, the user's home folder, or the whole Obsidian vault.
- Never search `node_modules`, `dist`, or `.git`.
- Prefer opening a known file path over searching. If a search is needed, use a narrow path (for example `src/`) and a specific pattern.
- No loops over many files, and no repeated polling. One check at a time.
- Do not start or leave background processes running unless the user asks.

## Supabase notes
- This project uses the NEW Supabase. Some things that worked on older Supabase versions may not work now.
- Example already hit: tables made with SQL are NOT auto-granted to `authenticated`/`anon`. Always add `grant` statements for new tables (error looks like "permission denied for table X", status 403).
- New key naming: "publishable key" replaces "anon key" (`VITE_SUPABASE_PUBLISHABLE_KEY`).
- Do not assume old behavior or old docs. When something fails, check current Supabase docs before guessing.
- Database changes go in `supabase/changes/` as numbered SQL files, and `supabase/schema.sql` is kept up to date.

## Design rules (CSS)
- NO gradient colors.
- NO over-rounded boxes (keep corners square or very slightly rounded).
- NO left-line borders (no colored border-left accents).
- Keep CSS very simple at first: plain boxes only. The developer will style it manually later.
- Use plain CSS files, not utility frameworks.

## Component rule
- When the developer names a piece of design (for example "button design", "card", "badge", "input", "stat tile"), build it as a **reusable React component** in `src/components/ui/` (for example `Button.tsx`) with its CSS in the stylesheet. Pages must use that component instead of copying markup or styles.
- If a page already repeats the same markup, move it into a component the first time it is touched.
- Add the component to the "Components" table in the Obsidian note `Design System.md` (name, props, where it is used).

## Code rules
- Use simple comments inside the code, short and plain (example: `// get veggies`).
- Keep code simple and easy to read.

## Communication rules
- Explain things in a simple, easy to understand way.
- The developer is new to Supabase but knows PostgreSQL, so relate Supabase ideas to Postgres.
- When creating or updating a page, finish with a simple table that explains what each file or part does (file/part | what it does). Do this every time.

(More rules may be added later.)
