// Vercel Routing Middleware.
//
// 1. Agents that ask for Markdown (Accept: text/markdown) get the Markdown home page instead of the HTML one.
//    The static index.html would otherwise win over a plain rewrite.
// 2. The client's existing dashboards and APIs keep working: when LEGACY_ORIGIN is set (the hostname of the
//    original Next.js deployment, e.g. https://xxxx.vercel.app), these paths are forwarded to it unchanged:
//      /cab-admin, /duties, /mcp, /api/mcp, /api/vendor-portal/*, /api/chat*, /api/agent/*, /api/og (social images),
//      /developers/*, /cli and /_next/* (the dashboards' scripts and the old optimised images)
//    Without LEGACY_ORIGIN nothing is proxied and those paths simply 404, as before.
export const config = {
  matcher: ["/", "/cab-admin/:path*", "/duties/:path*", "/mcp/:path*", "/api/mcp/:path*", "/api/vendor-portal/:path*", "/api/chat/:path*", "/api/agent/:path*", "/api/og/:path*", "/developers/:path*", "/cli/:path*", "/_next/:path*"],
};

const HOP = new Set(["host", "connection", "content-length", "transfer-encoding", "keep-alive", "upgrade", "te", "trailer", "proxy-authorization", "x-forwarded-host"]);

export default async function middleware(request) {
  const url = new URL(request.url);

  if (url.pathname === "/") {
    if (!/text\/markdown/i.test(request.headers.get("accept") || "")) return; // everyone else gets the normal page
    const md = await fetch(new URL("/index.md", request.url));
    if (!md.ok) return;
    return new Response(await md.text(), { headers: { "content-type": "text/markdown; charset=utf-8", vary: "Accept", "cache-control": "public, max-age=300" } });
  }

  const origin = (process.env.LEGACY_ORIGIN || "").replace(/\/+$/, "");
  if (!/^https:\/\/[^/]+$/.test(origin)) return; // not configured: leave the request alone
  const headers = new Headers();
  for (const [k, v] of request.headers) if (!HOP.has(k.toLowerCase())) headers.set(k, v);
  headers.set("x-forwarded-host", url.host);
  const init = { method: request.method, headers, redirect: "manual" };
  if (!["GET", "HEAD"].includes(request.method)) init.body = request.body, init.duplex = "half";
  const res = await fetch(origin + url.pathname + url.search, init);
  const out = new Headers(res.headers);
  out.delete("content-encoding"); out.delete("content-length");
  const loc = out.get("location"); // keep redirects on this domain
  if (loc && loc.startsWith(origin)) out.set("location", loc.slice(origin.length) || "/");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}
