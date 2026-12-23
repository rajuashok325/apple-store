const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const port = Number(process.env.FRONTEND_PORT || 8080);
const roots = {
  "/admin": path.join(__dirname, "..", "admin"),
  "/": path.join(__dirname, "..", "frontend")
};
const upstreams = [
  ["/api/auth", 3001],
  ["/api/users", 3002],
  ["/api/admin/users", 3002],
  ["/api/products", 3003],
  ["/api/categories", 3003],
  ["/api/admin", 3003],
  ["/api/cart", 3004],
  ["/api/orders", 3004],
  ["/api/admin/orders", 3004]
];

function proxy(req, res) {
  const upstream = upstreams
    .filter(([prefix]) => req.url === prefix || req.url.startsWith(`${prefix}/`) || req.url.startsWith(`${prefix}?`))
    .sort((a, b) => b[0].length - a[0].length)[0];
  if (!upstream) return false;

  const proxyRequest = http.request({
    hostname: "127.0.0.1",
    port: upstream[1],
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `127.0.0.1:${upstream[1]}` }
  }, proxyResponse => {
    res.writeHead(proxyResponse.statusCode || 502, proxyResponse.headers);
    proxyResponse.pipe(res);
  });
  proxyRequest.on("error", () => {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Backend service unavailable" }));
  });
  req.pipe(proxyRequest);
  return true;
}

function contentType(file) {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp"
  };
  return types[path.extname(file).toLowerCase()] || "application/octet-stream";
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/") && proxy(req, res)) return;

  let requested = decodeURIComponent((req.url || "/").split("?")[0]);
  if (requested === "/") requested = "/index.html";
  const root = requested.startsWith("/admin") ? roots["/admin"] : roots["/"];
  const relative = requested.startsWith("/admin") ? requested.slice("/admin".length) || "/index.html" : requested;
  let file = path.resolve(root, "." + relative);
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(file, (error, stats) => {
    if (error || !stats.isFile()) {
      file = path.join(roots["/"], "404.html");
    }
    fs.readFile(file, (readError, data) => {
      if (readError) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(file.endsWith("404.html") ? 404 : 200, {
        "Content-Type": contentType(file),
        "Cache-Control": file.includes("/assets/") ? "public, max-age=3600" : "no-cache"
      });
      res.end(data);
    });
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`TechStore local development server listening on http://127.0.0.1:${port}`);
});
