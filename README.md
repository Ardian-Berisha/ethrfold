# Ethrfold sites

One Git repository, one Vercel project, one folder per static preview. Each folder is a separate website. The only site registered right now is Niki Design Studio, at `nikidesignstudio.ethrfold.com`.

These addresses are public once the wildcard domain is connected. Do not put confidential client material here.

## 1. Structure

```text
ethrfold-sites/
├── sites/
│   └── nikidesignstudio/    index.html, theme.css, js/, assets/, site.json
├── showcase/index.html      generated directory, not written by hand
├── shared/assets/           optional files shared by nothing yet
├── scripts/                 validate, list, build, preview
├── 404.html
├── vercel.json
└── package.json
```

A site can use any static HTML, CSS and JavaScript. Sites do not share a template or a runtime.

## 2. Add a website

1. Copy the finished static site into `sites/<slug>/`. The slug is the subdomain: lowercase letters, numbers and hyphens.
2. Add `sites/<slug>/site.json`:

```json
{
  "name": "Niki Design Studio",
  "slug": "nikidesignstudio",
  "category": "Print studio",
  "description": "Print, embroidery and stamp studio in Gjakovë.",
  "status": "preview"
}
```

`status` is `preview` or `published`. The slug must match the folder name.

3. From this folder:

```text
npm run validate
npm run build
npm run list
```

`build` checks every site, rewrites `showcase/index.html` from the `site.json` files, and copies the sites into `public/` for Vercel. `public/` is not committed. Do not edit `showcase/index.html` by hand.

## 3. Run it locally

```text
npm run build
npm run preview
```

The preview listens on `http://127.0.0.1:8787`. It follows the same host rules as `vercel.json`. Send a `Host` header instead of editing your hosts file:

```text
curl -sI -H "Host: nikidesignstudio.ethrfold.com" http://127.0.0.1:8787/
curl -sI -H "Host: nikidesignstudio.ethrfold.com" http://127.0.0.1:8787/theme.css
curl -sI -H "Host: ethrfold.com" http://127.0.0.1:8787/
```

No production server is required. Vercel serves the files as static output.

## 4. Commit and push

```text
git add sites/<slug> showcase/index.html
git commit -m "Add the <slug> preview."
git push
```

Do not commit `node_modules`, `.env`, or `.vercel`. There are no dependencies to install.

Pushing the connected branch is what deploys. This repository was created locally and has no remote yet.

## 5. Vercel

One project for the whole repository.

| Setting | Value |
| --- | --- |
| Root directory | repository root |
| Framework preset | Other |
| Build command | `npm run build` |
| Output directory | `public` |
| Install command | empty |

Domains to add, by hand, in the Vercel project:

- `ethrfold.com`
- `*.ethrfold.com`

DNS is not changed from this repository. At the DNS host, point `ethrfold.com` and `*.ethrfold.com` at the records Vercel shows. Redirect `www` to the apex in the domain settings as well; `vercel.json` also redirects `www.ethrfold.com` to `ethrfold.com`.

## 6. How routing works

Vercel checks the filesystem before rewrites. A request for `/` is served by a root `index.html` if one exists, on every hostname, and the subdomain rule never runs. This repo has no root `index.html`. The directory is `showcase/index.html`.

`vercel.json` then does this:

| Host | Path | Result |
| --- | --- | --- |
| `nikidesignstudio.ethrfold.com` | `/` | `sites/nikidesignstudio/index.html` |
| same | `/theme.css`, `/assets/...`, `/js/...` | that file inside the site folder |
| same | `/about`, `/blog/...` (no file extension) | that site's `index.html` |
| same | a missing file such as `/missing.js` | `404.html` |
| `ethrfold.com` | `/` | `showcase/index.html` |
| `not-a-site.ethrfold.com` | `/` | 404, because `sites/not-a-site/index.html` does not exist |

Niki's pages are relative (`theme.css`, `assets/...`, `js/framer-runtime.js`), not root-absolute (`/theme.css`). Both forms land in the same site folder, because the browser requests them on the site's own host and the rewrite prefixes that host's folder.

Page paths with no file extension return the site's own `index.html` so a one-page site can answer `/about` itself. A missing stylesheet or image returns 404 instead of HTML.

The copied Niki folder does not include its own `vercel.json`. Vercel only reads the one at the repository root, and the site copy would have sent every path to `/index.html` at the root.

## 7. Limits

- `ethrfold.com/sites/nikidesignstudio/theme.css` still works. The file is on disk, and Vercel serves files before rewrites, so a rewrite cannot hide it. The same is true on the `*.vercel.app` deployment URL. A subdomain only rewrites into its own folder, so `other.ethrfold.com` cannot be routed at Niki's files, but anyone who can guess `/sites/<slug>/` can open them. Wildcard previews are public.
- A path that contains a dot and is not a real file 404s. A path with no dot falls back to `index.html`.
- `www` is not a site. It redirects to the apex.

## 8. Troubleshooting

- The `*.vercel.app` address is one host. Open `/sites/<slug>/` there. `name.ethrfold.com` works after the domain and `*.ethrfold.com` are added. If every path redirects to `vercel.com/sso-api`, Deployment Protection is on: the project setting Vercel Authentication must be off for a client to open the link.
- Subdomain shows the directory page: a root `index.html` was added. Remove it. The directory belongs in `showcase/index.html`.
- Styles 404 on the subdomain: the rewrite for paths that contain a dot is missing or the file is not under `sites/<slug>/`. Check with `curl -sI` on `/theme.css`.
- New site 404s: the folder name, `site.json` slug and subdomain must be the same, and `npm run build` must have passed.
- Showcase lists nothing: run `npm run build` and commit `showcase/index.html`.
- Vercel build fails: the build command runs `npm run validate` first. Read the printed site error.
