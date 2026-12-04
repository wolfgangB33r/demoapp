"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
};

function send(res, status, headers, body) {
  res.writeHead(status, Object.assign({}, SECURITY_HEADERS, headers));
  res.end(body);
}

const server = http.createServer(function (req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(res, 405, { Allow: "GET, HEAD" }, "Method not allowed");
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch (e) {
    return send(res, 400, { "Content-Type": "text/plain" }, "Bad request");
  }

  if (pathname === "/healthz") {
    return send(res, 200, { "Content-Type": "application/json" }, JSON.stringify({ status: "ok" }));
  }

  if (pathname.endsWith("/")) pathname += "index.html";

  // Resolve and ensure the file stays inside PUBLIC_DIR (no path traversal).
  const filePath = path.join(PUBLIC_DIR, path.normalize(pathname));
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return send(res, 403, { "Content-Type": "text/plain" }, "Forbidden");
  }

  fs.readFile(filePath, function (err, data) {
    if (err) {
      return send(res, 404, { "Content-Type": "text/plain" }, "Not found");
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    send(res, 200, { "Content-Type": type, "Cache-Control": "public, max-age=300" }, req.method === "HEAD" ? undefined : data);
  });
});

server.listen(PORT, "0.0.0.0", function () {
  console.log("AI autocoding site listening on http://0.0.0.0:" + PORT);
});

function shutdown() {
  server.close(function () { process.exit(0); });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
