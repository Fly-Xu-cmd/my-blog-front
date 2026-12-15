# Repository guidance

Use pnpm 12.3.4 in this Next.js 15 / React 19 frontend and API repository. Admin is an independent sibling repository also using pnpm 12.3.4. Keep their lockfiles separate; CI and deployment use Node 24.

Production uses official Next.js standalone output built on Linux x64. Copy public and .next/static into the standalone tree; PM2 runs its server.js directly with Node 24. Prepare deployment/ Prisma and database tools with production dependencies in CI, sharing this repository's lockfile. Do not install application dependencies or pnpm on the production server. Bound SSH and transfer stages, log named failures, and never automatically retry writes. Preserve external uploads and the current/previous successful managed releases; prune older managed releases only after health checks commit current. Preserve private database backups.

Preserve unrelated working changes; stage task files explicitly. Use codex/ branches and reviewed PRs, never push main directly.

Use the pinned official shadcn CLI with components.json (Base UI, base-nova). Preview with `pnpm exec shadcn add <name> --dry-run`, then add only the requested components. Review `--diff` before updating existing files. Keep components/ui/ CLI-generated; never hand-copy, trim or reformat registry files. Put simple controls and local wrappers in components/controls/ and theme overrides in CSS. See [the component workflow](themes/README.md#前台组件).

Import interface icons by name from `lucide-react`; keep brand marks as local inline SVGs in components/icons/. Follow [icon sizing and accessibility](themes/README.md#图标) and avoid icon fonts, generic icon wrappers and additional icon libraries.

Public reads must apply published visibility before search. scope=admin and every management mutation require JWT; sync endpoints use the separate sync credential. Do not put tokens in URLs. All embedded JSON uses safeJson; Markdown skips raw HTML. Keep existing slugs and first-publication dates stable.

Use database unique constraints for slug and series conflicts. Do not retry non-slug errors as slug allocation. POST retries require the same idempotency key; AI preparation is outside database retries. Do not delete creation records or analytics history.

Run pnpm test, pnpm typecheck, pnpm lint and pnpm build. Integration and browser tests use only tests/compose.yaml isolated MySQL/Redis. Never run tests or destructive resets against configured development/production databases. CI uses Node 24. Publication requires a verified backup restore and per-stage review/acceptance.
