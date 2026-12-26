# Portfolio

Personal portfolio built with Vite 8 MPA mode, React 19, TypeScript, MUI 6, Emotion, i18next, and build-time Markdown prerendering.

## Stack

- Build: Vite 8, ten HTML shells, build-time prerender
- UI: React 19 + TypeScript
- Design system: MUI 6 + Emotion
- i18n: i18next + react-i18next, Japanese and English
- Markdown: `marked` at build time only
- Quality: Playwright + axe-core, Lighthouse, and file-size budgets
- Deploy: Cloudflare Workers via cf and GitHub Actions
- Package manager: pnpm 12

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
pnpm quality
```

`pnpm quality` runs formatting/a11y lint, typecheck, unit security/middleware tests, build, Playwright + axe-core, and Lighthouse accessibility checks.

`pnpm budget` checks every route's JavaScript graph from the Vite manifest: common static assets, its pre-hydration Markdown detail chunk, and Contact's mount-time Firebase preload when applicable. The per-route gzipped JavaScript limit is 256 KiB. It writes the common/automatic breakdown and image archive measurements to `reports/performance-budget.json`. Image archive size is diagnostic because it does not represent the bytes loaded by a single page; image size alone does not block a build. Change the JavaScript limit only with a new measured baseline.

CI and local development use Node 26 (`.node-version`).

Set `PORTFOLIO_SITE_ORIGIN` during production builds to write absolute sitemap URLs. If it is not set, the build falls back to `https://takumi-tokunaga.com`.

```bash
PORTFOLIO_SITE_ORIGIN=https://takumi-tokunaga.com pnpm build
```

## Content

Cloudflare serves the trailing-slash section pages, hashed assets, selected image directories, and public metadata directly from Static Assets. The Worker handles language negotiation at `/`, Firebase auth, the canonical headers on generated Markdown, and retired experience-image URLs. The asset rules retain the custom 404 page.

The Worker applies canonical links, noindex and cache headers to generated Markdown using the build manifest. Static `_headers` must stay within 100 rules regardless of article count.

Markdown files live under `content/{ja,en}/{research,awards,projects,experience,blog}`.
Each file begins with frontmatter and an `## Abstract` section. List pages read the frontmatter `abstract` field, while detail pages render the Markdown body during the build.
Blog Markdown supports `[^note]` references and `[^note]:` definitions; linked footnotes render at the end of the article. Link and raw HTML safety checks also cover footnote contents.

Blog posts are generated from the sibling `zenn-content` repository. Do not edit
`content/ja/blog` or `public/images/blog` directly; they are regenerated on the next
`zenn-content` push. Only articles with `published: false` there are generated: an
article appears either on Zenn or on this site, never on both, and its page here is
self-canonical. The site also builds with no blog articles.

`pnpm dev` and `pnpm preview` first fetch `origin/main` (with a 15-second timeout) and check that the managed blog directories match its committed trees and have no local changes. If this check fails, preserve local work and update the checkout before retrying. This check never merges, switches branches, or regenerates blog files; blog synchronization runs only in GitHub Actions. Normal `pnpm preview` then rebuilds the site before serving it, preventing an older `dist/` from appearing after a checkout update. GitHub Actions skips the local freshness check, and browser tests and Lighthouse serve their verified build directly without rebuilding it.

English blog translation is an optional, disabled-by-default draft-PR workflow.
See [the translation pilot and operator setup](docs/blog-translation.md) before
configuring a Gemini key or enabling transmission. `node scripts/translate-blog.mjs plan`
is offline and inventories only the reviewed pilot articles.

Run `pnpm check:blog` after building to verify every blog article and
its listing link. Deployment smoke tests verify the listing and canonical URL of every Japanese article, including edits to older posts. Requests run in bounded batches. English translation can pause independently of Japanese publication.

Example project frontmatter:

```yaml
---
title: "Project title"
abstract: "Short abstract shown on list pages."
startDate: "2026-05"
demoUrl: "https://example.com/demo"
links:
  - "[GitHub](https://github.com/example/repo)"
---
```

Project pages show `demoUrl`, or a link whose label/kind is `demo` / `experience` / `trial` / `preview` / `play`, as the primary demo link. Link metadata can be written as Markdown links or as `{ label, url }` objects.

Markdown body images are stored under `public/images/{collection}/{slug}/`, where `slug` is the Markdown filename without `.md`. Relative image paths in Markdown are rewritten to that folder at build time.

```markdown
![Screenshot](screenshot.webp)
```

YouTube URLs written as a standalone line in the Markdown body are converted at build time into privacy-enhanced `youtube-nocookie.com` embeds. YouTube links in frontmatter `links:` remain normal external links.

Example experience frontmatter:

```yaml
---
title: "Institution"
role: "Role"
abstract: "Short abstract shown on the timeline."
startDate: "2026-04-01"
endDate: "2028-03-31"
experienceType: "education"
---
```

Experience frontmatter uses `startDate` and optional `endDate` as the source of truth. The build generates month-level labels and period text from those dates. If `endDate` is empty, the UI displays Present. Set `endDateExpected: true` to explicitly mark the generated end label as planned/expected. Dates never automatically turn plans into completed achievements. Planned admissions must also be stated in the title, subtitle, role, abstract, and body.
Set `experienceType` to `education`, `work`, or `community` to control the timeline dot color.

Home shows one latest entry from each of Research, Projects, and Blog in a single timeline, ordered by date descending. Experience is not promoted on Home. Dates use the existing `publishedAt`, `updatedAt`, `startDate`, then `endDate` precedence and preserve their original precision. Dated entries precede undated entries; ties and undated fallback use `sortOrder`, title, then slug. Featured entries use that same editorial order. Kio has no assumed development start date and remains labeled as in development / CLI pre-release on its listing and detail pages.

## Deploy

GitHub Actions packages the tested `dist/` and Worker with `pnpm build:worker`. The production job deploys the same bundle with `cf deploy --prebuilt`. Run `gh workflow run deploy.yml --ref main` to redeploy.

| Setting                | Value                          |
| ---------------------- | ------------------------------ |
| Cloudflare Worker      | `takumi-tokunaga`              |
| Deployment method      | Workers Static Assets          |
| GitHub workflow        | `.github/workflows/deploy.yml` |
| Build output directory | `dist`                         |
| Production branch      | `main`                         |
| Custom domain          | `takumi-tokunaga.com`          |
| Production origin      | `https://takumi-tokunaga.com`  |

Cloudflare credentials are production environment secrets. Firebase configuration is a repository secret.

| Secret                  | Purpose                                                |
| ----------------------- | ------------------------------------------------------ |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID                                  |
| `CLOUDFLARE_API_TOKEN`  | API token with Workers Scripts and Routes write access |
| `VITE_FIREBASE_API_KEY` | Firebase browser configuration used at build time      |

Repository variables consumed by the production build are `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, and `VITE_TRIAL_AUTH_API_ORIGIN`.

The optional Claude PR review uses the `claude-security-review` GitHub Environment. Keep `CLAUDE_API_KEY` only as a secret in that environment, never as a repository secret. The repository variable `CLAUDE_SECURITY_REVIEW_ENABLED` is the explicit feature switch: leave it at `false` until the environment secret is configured and an intentional owner PR has verified the approval gate. As last verified on 2026-08-30, the environment exists with the repository owner as its required reviewer, the environment secret is not configured, and the switch is `false`.

See [the deployment and rollback runbook](docs/deployment-and-rollback.md) for the production-only smoke check, rollback procedure, and the protected `claude-security-review` environment.

## AdSense

The GitHub repository variable `VITE_ADSENSE_SLOT` identifies the manual unit below Japanese blog posts. Keep `VITE_ADSENSE_ENABLED=false` during review. An ID alone creates only an inert template. Before enabling delivery, confirm site approval, consent and opt-out behavior in applicable regions, and CSP and placement on desktop and mobile.
