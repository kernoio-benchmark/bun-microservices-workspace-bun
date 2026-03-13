import { ports } from "@micro/config";
import type { ServiceResponse, User } from "@micro/types";

const users = new Map<string, User>();

function jsonResponse<T>(data: ServiceResponse<T>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function handleRegister(req: Request): Promise<Response> {
  const body = await req.json<{ email: string; password: string }>();

  if (!body.email || !body.password) {
    return jsonResponse<never>({ success: false, error: "email and password required" }, 400);
  }

  if (users.has(body.email)) {
    return jsonResponse<never>({ success: false, error: "user already exists" }, 409);
  }

  const user: User = {
    id: crypto.randomUUID(),
    email: body.email,
    passwordHash: await Bun.password.hash(body.password),
    createdAt: new Date().toISOString(),
  };

  users.set(body.email, user);

  return jsonResponse<{ id: string; email: string }>(
    { success: true, data: { id: user.id, email: user.email } },
    201,
  );
}

async function handleLogin(req: Request): Promise<Response> {
  const body = await req.json<{ email: string; password: string }>();

  const user = users.get(body.email);
  if (!user) {
    return jsonResponse<never>({ success: false, error: "invalid credentials" }, 401);
  }

  const valid = await Bun.password.verify(body.password, user.passwordHash);
  if (!valid) {
    return jsonResponse<never>({ success: false, error: "invalid credentials" }, 401);
  }

  const token = btoa(JSON.stringify({ userId: user.id, email: user.email, expiresAt: Date.now() + 86400000 }));

  return jsonResponse<{ token: string }>({ success: true, data: { token } });
}

function handleVerify(req: Request): Response {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse<never>({ success: false, error: "missing token" }, 401);
  }

  try {
    const payload = JSON.parse(atob(authHeader.slice(7)));
    if (payload.expiresAt < Date.now()) {
      return jsonResponse<never>({ success: false, error: "token expired" }, 401);
    }
    return jsonResponse({ success: true, data: payload });
  } catch {
    return jsonResponse<never>({ success: false, error: "invalid token" }, 401);
  }
}

Bun.serve({
  port: ports.auth,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/register" && req.method === "POST") return handleRegister(req);
    if (url.pathname === "/login" && req.method === "POST") return handleLogin(req);
    if (url.pathname === "/verify" && req.method === "GET") return handleVerify(req);

    return jsonResponse<never>({ success: false, error: "not found" }, 404);
  },
});

console.log(`Auth service running on port ${ports.auth}`);
