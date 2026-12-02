const { domain, readSites, loadSite } = require("./sites");

function describe(site) {
  const meta = site.meta || {};
  const slug = meta.slug || site.dirName;
  return [
    meta.name || site.dirName,
    `  folder:   sites/${site.dirName}`,
    `  slug:     ${slug}`,
    `  category: ${meta.category || "-"}`,
    `  status:   ${meta.status || "-"}`,
    `  preview:  https://${slug}.${domain}`,
  ].join("\n");
}

function main() {
  const sites = readSites().map(loadSite);
  if (!sites.length) {
    console.log("No sites registered.");
    return;
  }
  console.log(sites.map(describe).join("\n\n"));
}

if (require.main === module) main();
