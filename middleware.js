// Vercel Routing Middleware.
//
// 1. Agents that ask for Markdown (Accept: text/markdown) get the Markdown home page instead of the HTML one.
//    The static index.html would otherwise win over a plain rewrite.
// 2. The client's existing dashboards and APIs keep working: when LEGACY_ORIGIN is set (the hostname of the
//    original Next.js deployment, e.g. https://xxxx.vercel.app), these paths are forwarded to it unchanged:
//      /cab-admin, /duties, /mcp, /api/mcp, /api/vendor-portal/*, /api/chat*, /api/agent/*, /api/og (social images),
//      /developers/*, /cli and /_next/* (the dashboards' scripts and the old optimised images)
//    Fail closed when the original origin is absent or points back here.
export const config = {
  matcher: ["/", "/cab-admin/:path*", "/duties/:path*", "/mcp/:path*", "/api/mcp/:path*", "/api/vendor-portal/:path*", "/api/chat/:path*", "/api/agent/:path*", "/api/og/:path*", "/developers/:path*", "/cli/:path*", "/_next/:path*"],
};

const HOP = new Set(["host", "connection", "content-length", "transfer-encoding", "keep-alive", "upgrade", "te", "trailer", "proxy-authorization", "x-forwarded-host"]);

export function legacyOrigin(value, currentHost) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.pathname !== "/" || u.search || u.hash) return null;
    const host = u.hostname.replace(/\.$/, "");
    if ([currentHost, "uttarakhand.cab", "www.uttarakhand.cab", "uttarakhandcab.in", "www.uttarakhandcab.in",
      "uttarakhand-cab-247.shotlin.in", process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].includes(host)) return null;
    return u.origin;
  } catch { return null; }
}

export default async function middleware(request) {
  const url = new URL(request.url);

  if (url.pathname === "/") {
    if (!/text\/markdown/i.test(request.headers.get("accept") || "")) return; // everyone else gets the normal page
    const md = await fetch(new URL("/index.md", request.url));
    if (!md.ok) return;
    return new Response(await md.text(), { headers: { "content-type": "text/markdown; charset=utf-8", vary: "Accept", "cache-control": "public, max-age=300" } });
  }

  const unavailable = () => url.pathname === "/api/og"
    ? Response.redirect(new URL("/opengraph.jpg", url), 307)
    : Response.json({ error: "Service temporarily unavailable. Please contact the travel desk." },
      { status: 503, headers: { "cache-control": "no-store", "retry-after": "300", "x-robots-tag": "noindex" } });
  const origin = legacyOrigin(process.env.LEGACY_ORIGIN, url.hostname);
  if (!origin || request.headers.has("x-uc247-proxied")) return unavailable();
  const headers = new Headers();
  for (const [k, v] of request.headers) if (!HOP.has(k.toLowerCase())) headers.set(k, v);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-uc247-proxied", "1");
  const init = { method: request.method, headers, redirect: "manual" };
  if (!["GET", "HEAD"].includes(request.method)) init.body = request.body, init.duplex = "half";
  let res;
  try { res = await fetch(origin + url.pathname + url.search, init); }
  catch { return unavailable(); }
  if (url.pathname === "/api/og" && !res.ok) return unavailable();
  const out = new Headers(res.headers);
  out.delete("content-encoding"); out.delete("content-length");
  const loc = out.get("location"); // keep redirects on this domain
  if (loc) {
    const target = new URL(loc, origin + url.pathname);
    if (target.origin === origin) out.set("location", target.pathname + target.search + target.hash);
    if ([url.origin, origin].includes(target.origin) && target.pathname === url.pathname && target.search === url.search)
      return unavailable();
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}
