import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

const gzipAsync = promisify(gzip);

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};
const compressible = new Set([".html", ".css", ".js", ".mjs", ".json", ".svg"]);
const ALLOWED_FILES = new Set(["index.html"]);
const ALLOWED_PREFIXES = ["assets/", "src/"];
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'sha256-mWqkpQHrTxPM5HheZoIYc590arLv11X5eO7kf0EVH1Q='; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"
};

function resolveRequestPath(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(urlPath, `http://${host}:${port}`).pathname);
  } catch {
    return null;
  }
  if (pathname === "/") return path.join(root, "index.html");
  if (pathname.includes("\0")) return null;
  const requested = pathname.replace(/^\/+/, "");
  const isAllowed = ALLOWED_FILES.has(requested) || ALLOWED_PREFIXES.some((prefix) => requested.startsWith(prefix));
  if (!isAllowed) return null;
  if (requested.split("/").some((segment) => segment.startsWith(".") || segment === "..")) return null;
  const resolved = path.resolve(root, requested);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return null;
  return resolved;
}

const makeEtag = (info) => `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;

const server = http.createServer(async (request, response) => {
  const method = (request.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    response.writeHead(405, { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    response.end("Method Not Allowed");
    return;
  }

  const target = resolveRequestPath(request.url || "/");
  if (!target) {
    response.writeHead(403, { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8" });
    response.end(method === "HEAD" ? undefined : "Forbidden");
    return;
  }

  try {
    const info = await stat(target);
    if (!info.isFile()) throw new Error("Not a file");
    const ext = path.extname(target).toLowerCase();
    const etag = makeEtag(info);
    const headers = {
      ...securityHeaders,
      "Content-Type": types[ext] || "application/octet-stream",
      "Cache-Control": "no-cache",
      ETag: etag,
      Vary: "Accept-Encoding"
    };

    const ifNoneMatch = String(request.headers["if-none-match"] || "");
    if (ifNoneMatch === "*" || ifNoneMatch.split(",").map((value) => value.trim()).includes(etag)) {
      response.writeHead(304, headers);
      response.end();
      return;
    }

    const content = await readFile(target);
    if (compressible.has(ext) && /\bgzip\b/.test(String(request.headers["accept-encoding"] || ""))) {
      const compressed = await gzipAsync(content);
      response.writeHead(200, { ...headers, "Content-Encoding": "gzip", "Content-Length": compressed.length });
      response.end(method === "HEAD" ? undefined : compressed);
      return;
    }
    response.writeHead(200, { ...headers, "Content-Length": content.length });
    response.end(method === "HEAD" ? undefined : content);
  } catch {
    response.writeHead(404, { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8" });
    response.end(method === "HEAD" ? undefined : "Not found");
  }
});

server.listen(port, host, () => {
  console.log(`小印练习已启动：http://${host}:${port}`);
});
