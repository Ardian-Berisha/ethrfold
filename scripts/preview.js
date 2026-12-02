const fs = require("fs");
const http = require("http");
const path = require("path");
const { root, sitesDir, domain } = require("./sites");

const port = Number(process.env.PORT || 8787);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};

function safeFile(base, requestPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(requestPath.split("?")[0]);
  } catch (error) {
    return null;
  }
  const relative = path.normalize(decoded.replace(/^[/\\]+/, ""));
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  const full = path.resolve(base, relative);
  const home = path.resolve(base);
  if (full !== home && !full.startsWith(home + path.sep)) return null;
  return full;
}

function sendFile(res, file, status) {
  const data = fs.readFileSync(file);
  res.writeHead(status, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream" });
  res.end(data);
}

function send(res, status, file) {
  if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
    sendFile(res, file, status);
    return;
  }
  const missing = path.join(root, "404.html");
  sendFile(res, missing, 404);
}

function resolve(host, requestPath) {
  const name = (host || "").split(":")[0].toLowerCase();
  const urlPath = requestPath.split("?")[0] || "/";
  const siteHost = name.match(/^([a-z0-9-]+)\.ethrfold\.com$/);

  if (name === `www.${domain}`) {
    return { redirect: `https://${domain}${urlPath}` };
  }
  if (siteHost) {
    const dir = path.join(sitesDir, siteHost[1]);
    if (!fs.existsSync(path.join(dir, "index.html"))) return { status: 404 };
    const relative = urlPath === "/" ? "/index.html" : urlPath;
    const file = safeFile(dir, relative);
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return { file, status: 200 };
    if (path.posix.basename(relative).includes(".")) return { status: 404 };
    return { file: path.join(dir, "index.html"), status: 200 };
  }
  if (urlPath === "/" || urlPath === "/index.html") {
    return { file: path.join(root, "showcase", "index.html"), status: 200 };
  }
  const direct = safeFile(root, urlPath);
  if (direct && fs.existsSync(direct) && fs.statSync(direct).isFile()) return { file: direct, status: 200 };
  if (!path.posix.basename(urlPath).includes(".")) {
    return { file: path.join(root, "showcase", "index.html"), status: 200 };
  }
  return { status: 404 };
}

const server = http.createServer((req, res) => {
  const result = resolve(req.headers.host, req.url || "/");
  if (result.redirect) {
    res.writeHead(308, { Location: result.redirect });
    res.end();
    return;
  }
  send(res, result.status, result.file);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`preview http://127.0.0.1:${port}`);
  console.log("send Host: nikidesignstudio.ethrfold.com to see a site");
});
