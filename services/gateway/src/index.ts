import { ports, serviceUrls } from "@micro/config";
import type { ServiceResponse } from "@micro/types";

function errorResponse(message: string, status: number): Response {
  const body: ServiceResponse<never> = { success: false, error: message };
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function rewriteUrl(incomingUrl: URL, targetBase: string, stripPrefix: string): string {
  const downstream = incomingUrl.pathname.slice(stripPrefix.length) || "/";
  return `${targetBase}${downstream}${incomingUrl.search}`;
}

async function proxy(req: Request, targetUrl: string): Promise<Response> {
  const upstream = new Request(targetUrl, {
    method: req.method,
    headers: req.headers,
    body: req.method !== "GET" && req.method !== "HEAD" ? req.body : undefined,
  });

  try {
    return await fetch(upstream);
  } catch {
    return errorResponse("upstream service unavailable", 502);
  }
}

Bun.serve({
  port: ports.gateway,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname.startsWith("/auth")) {
      const target = rewriteUrl(url, serviceUrls.auth, "/auth");
      return proxy(req, target);
    }

    if (url.pathname.startsWith("/products")) {
      const target = rewriteUrl(url, serviceUrls.products, "");
      return proxy(req, target);
    }

    return errorResponse("not found", 404);
  },
});

console.log(`Gateway running on port ${ports.gateway}`);
