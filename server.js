const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const TEMPLATE = path.join(ROOT, "site.template.html");
const DATA = path.join(ROOT, "data.json");
const BACKUP = path.join(ROOT, "data.backup.json");
const ADMIN = path.join(ROOT, "admin.html");
const PORT = Number(process.env.PORT || 8000);

function findNavDataBlock(src) {
  const start = src.indexOf("const NAV_DATA =");
  if (start < 0) throw new Error("template missing NAV_DATA");
  const brace = src.indexOf("{", start);
  let depth = 0, inStr = null, esc = false, end = -1;
  for (let i = brace; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end < 0) throw new Error("template NAV_DATA block not closed");
  return { brace, end };
}

function readData() {
  return JSON.parse(fs.readFileSync(DATA, "utf8"));
}

function writeData(obj) {
  const text = JSON.stringify(obj, null, 2);
  try {
    if (fs.existsSync(DATA)) fs.copyFileSync(DATA, BACKUP);
  } catch (e) {}
  const tmp = DATA + ".tmp";
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, DATA);
}

function renderSite() {
  const src = fs.readFileSync(TEMPLATE, "utf8");
  const { brace, end } = findNavDataBlock(src);
  const data = readData();
  const literal = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
  return src.slice(0, brace) + literal + src.slice(end + 1);
}

function validate(data) {
  if (!data || typeof data !== "object") return "数据必须是对象";
  if (!data.site || typeof data.site !== "object") return "缺少 site";
  if (typeof data.site.title !== "string") return "site.title 必须是字符串";
  if (!Array.isArray(data.categories)) return "categories 必须是数组";
  for (const c of data.categories) {
    if (!c || typeof c !== "object") return "分类必须是对象";
    if (typeof c.id !== "string" || !c.id.trim()) return "分类 id 不能为空";
    if (typeof c.title !== "string") return "分类 title 必须是字符串";
    if (c.links != null && !Array.isArray(c.links)) return "分类 " + c.id + " 的 links 必须是数组";
    for (const l of c.links || []) {
      if (!l || typeof l !== "object") return "链接必须是对象";
      if (l.actions != null && !Array.isArray(l.actions)) return "链接 actions 必须是数组";
    }
  }
  return null;
}

function send(res, code, type, body) {
  res.writeHead(code, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(body);
}

function sendJson(res, code, obj) {
  send(res, code, "application/json; charset=utf-8", JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;

  if (req.method === "GET" && (p === "/" || p === "/index.html")) {
    try {
      send(res, 200, "text/html; charset=utf-8", renderSite());
    } catch (e) {
      send(res, 500, "text/plain; charset=utf-8", "渲染失败: " + e.message);
    }
    return;
  }

  if (req.method === "GET" && (p === "/admin" || p === "/admin.html")) {
    send(res, 200, "text/html; charset=utf-8", fs.readFileSync(ADMIN, "utf8"));
    return;
  }

  if (p === "/api/data") {
    if (req.method === "GET") {
      try {
        sendJson(res, 200, readData());
      } catch (e) {
        sendJson(res, 500, { ok: false, error: e.message });
      }
      return;
    }
    if (req.method === "POST" || req.method === "PUT") {
      let body = "";
      let tooBig = false;
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 2 * 1024 * 1024) { tooBig = true; req.destroy(); }
      });
      req.on("end", () => {
        if (tooBig) return sendJson(res, 413, { ok: false, error: "数据过大" });
        let data;
        try {
          data = JSON.parse(body);
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: "JSON 解析失败: " + e.message });
        }
        const err = validate(data);
        if (err) return sendJson(res, 400, { ok: false, error: err });
        try {
          writeData(data);
          sendJson(res, 200, { ok: true });
        } catch (e) {
          sendJson(res, 500, { ok: false, error: e.message });
        }
      });
      return;
    }
    sendJson(res, 405, { ok: false, error: "method not allowed" });
    return;
  }

  if (req.method === "POST" && p === "/api/reset") {
    try {
      if (fs.existsSync(BACKUP)) {
        const bak = fs.readFileSync(BACKUP, "utf8");
        if (!validate(JSON.parse(bak))) {
          writeData(JSON.parse(bak));
          return sendJson(res, 200, { ok: true });
        }
      }
      sendJson(res, 400, { ok: false, error: "没有可用的备份" });
    } catch (e) {
      sendJson(res, 500, { ok: false, error: e.message });
    }
    return;
  }

  send(res, 404, "text/plain; charset=utf-8", "Not Found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("server listening on http://0.0.0.0:" + PORT);
  console.log("site  : http://localhost:" + PORT + "/");
  console.log("admin : http://localhost:" + PORT + "/admin");
});
