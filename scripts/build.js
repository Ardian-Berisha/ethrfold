const fs = require("fs");
const path = require("path");
const { root, domain, readSites, loadSite } = require("./sites");
const { validate } = require("./validate-sites");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function page(sites) {
  const cards = sites
    .map((site) => {
      const meta = site.meta;
      return `    <article>
      <p class="status">${escapeHtml(meta.status)}</p>
      <h2>${escapeHtml(meta.name)}</h2>
      <p class="category">${escapeHtml(meta.category)}</p>
      <p>${escapeHtml(meta.description)}</p>
      <p><a href="/sites/${escapeHtml(meta.slug)}/" data-site="${escapeHtml(meta.slug)}">${escapeHtml(meta.slug)}.${domain}</a></p>
    </article>`;
    })
    .join("\n");
  const body = cards || "    <p>No sites registered.</p>";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Ethrfold previews</title>
  <style>
    body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: #1b2944; background: #f6f7f4; }
    main { max-width: 44rem; margin: 0 auto; padding: 3rem 1.25rem 4rem; }
    h1 { font-size: 1.75rem; margin: 0 0 0.25rem; }
    .lead { margin: 0 0 2rem; color: #3d4a63; }
    article { background: #fff; border: 1px solid #d9ddd4; border-radius: 8px; padding: 1.25rem 1.25rem 0.5rem; margin: 0 0 1rem; }
    h2 { font-size: 1.25rem; margin: 0.15rem 0; }
    .status { margin: 0; text-transform: uppercase; letter-spacing: 0.04em; font-size: 0.75rem; color: #3d6b4f; }
    .category { margin: 0; color: #3d4a63; }
    a { color: #1b2944; }
  </style>
</head>
<body>
  <main>
    <h1>Ethrfold previews</h1>
    <p class="lead">Internal directory of client preview sites. ${sites.length} registered.</p>
${body}
  </main>
  <script>
    if (/\\.ethrfold\\.com$/.test(location.hostname)) {
      document.querySelectorAll("[data-site]").forEach(function (link) {
        link.href = "https://" + link.getAttribute("data-site") + ".ethrfold.com/";
      });
    }
  </script>
</body>
</html>
`;
}

function main() {
  const errors = validate();
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  const sites = readSites().map(loadSite);
  const html = page(sites);
  const showcase = path.join(root, "showcase");
  fs.mkdirSync(showcase, { recursive: true });
  fs.writeFileSync(path.join(showcase, "index.html"), html);

  const pub = path.join(root, "public");
  fs.rmSync(pub, { recursive: true, force: true });
  fs.cpSync(path.join(root, "sites"), path.join(pub, "sites"), { recursive: true });
  fs.mkdirSync(path.join(pub, "showcase"), { recursive: true });
  fs.writeFileSync(path.join(pub, "showcase", "index.html"), html);
  fs.copyFileSync(path.join(root, "404.html"), path.join(pub, "404.html"));
  console.log(`wrote public/ (${sites.length} site${sites.length === 1 ? "" : "s"})`);
}

if (require.main === module) main();
