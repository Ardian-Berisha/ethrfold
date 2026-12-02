const { readSites, loadSite, checkAssets } = require("./sites");

function validate() {
  const names = readSites();
  const errors = [];
  const slugs = new Map();
  if (names.length === 0) errors.push("sites/ has no websites");
  for (const name of names) {
    const site = loadSite(name);
    errors.push(...site.errors);
    if (site.meta && typeof site.meta.slug === "string") {
      if (slugs.has(site.meta.slug)) {
        errors.push(`${name}: duplicate slug "${site.meta.slug}" (also ${slugs.get(site.meta.slug)})`);
      }
      slugs.set(site.meta.slug, name);
    }
    if (site.errors.length === 0) errors.push(...checkAssets(site));
  }
  return errors;
}

function main() {
  const errors = validate();
  if (errors.length) {
    for (const error of errors) console.error(error);
    console.error(`\n${errors.length} problem${errors.length === 1 ? "" : "s"}`);
    process.exit(1);
  }
  const count = readSites().length;
  console.log(`${count} site${count === 1 ? "" : "s"} ok`);
}

if (require.main === module) main();

module.exports = { validate };
