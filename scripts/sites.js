const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const sitesDir = path.join(root, "sites");
const domain = "ethrfold.com";
const required = ["name", "slug", "category", "description", "status"];
const statuses = new Set(["preview", "published"]);
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const reserved = new Set(["www", "showcase", "sites", "shared", "scripts"]);

function readSites() {
  if (!fs.existsSync(sitesDir)) return [];
  return fs
    .readdirSync(sitesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function loadSite(dirName) {
  const dir = path.join(sitesDir, dirName);
  const metaPath = path.join(dir, "site.json");
  const errors = [];
  if (!fs.existsSync(metaPath)) {
    return { dirName, dir, meta: null, errors: [`${dirName}: missing site.json`] };
  }
  let meta;
  try {
    meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
  } catch (error) {
    return { dirName, dir, meta: null, errors: [`${dirName}: site.json is not valid JSON (${error.message})`] };
  }
  if (meta === null || typeof meta !== "object" || Array.isArray(meta)) {
    errors.push(`${dirName}: site.json must be an object`);
    meta = {};
  }
  for (const key of required) {
    if (typeof meta[key] !== "string" || !meta[key].trim()) {
      errors.push(`${dirName}: site.json ${key} must be a non-empty string`);
    }
  }
  if (typeof meta.slug === "string") {
    if (!slugPattern.test(meta.slug)) {
      errors.push(`${dirName}: slug must be lowercase letters, numbers and hyphens`);
    }
    if (meta.slug !== dirName) errors.push(`${dirName}: slug "${meta.slug}" does not match the folder`);
    if (reserved.has(meta.slug)) errors.push(`${dirName}: slug "${meta.slug}" is reserved`);
  }
  if (typeof meta.status === "string" && !statuses.has(meta.status)) {
    errors.push(`${dirName}: status must be "preview" or "published"`);
  }
  if (!fs.existsSync(path.join(dir, "index.html"))) errors.push(`${dirName}: missing index.html`);
  return { dirName, dir, meta, errors };
}

function localRefs(file) {
  const text = fs.readFileSync(file, "utf8");
  const refs = [];
  const cssFile = file.endsWith(".css");
  const pattern = cssFile
    ? /url\(\s*['"]?([^'")]+)['"]?\s*\)/gi
    : /(?:href|src|srcset)\s*=\s*"([^"]+)"/gi;
  let match;
  while ((match = pattern.exec(text))) {
    for (const part of match[1].split(",")) {
      const url = part.trim().split(/\s+/)[0];
      if (url) refs.push(url);
    }
  }
  return refs;
}

function checkAssets(site) {
  const errors = [];
  const files = [path.join(site.dir, "index.html")];
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".css")) files.push(full);
    }
  };
  walk(site.dir);
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    for (const ref of localRefs(file)) {
      if (!ref || ref.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith("//")) continue;
      const clean = ref.split(/[?#]/)[0];
      if (!clean || clean.endsWith("/")) continue;
      if (!path.posix.basename(clean).includes(".")) continue;
      const target = clean.startsWith("/")
        ? path.join(site.dir, clean.slice(1))
        : path.resolve(path.dirname(file), clean);
      if (!target.startsWith(site.dir)) {
        errors.push(`${site.dirName}: ${ref} points outside the site`);
      } else if (!fs.existsSync(target)) {
        errors.push(`${site.dirName}: missing ${ref} (from ${path.relative(site.dir, file)})`);
      }
    }
  }
  return errors;
}

module.exports = {
  root,
  sitesDir,
  domain,
  readSites,
  loadSite,
  checkAssets,
};
