import { ports } from "@micro/config";
import type { Product, ServiceResponse } from "@micro/types";

const products = new Map<string, Product>();

function jsonResponse<T>(data: ServiceResponse<T>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function handleList(): Response {
  return jsonResponse({ success: true, data: Array.from(products.values()) });
}

async function handleCreate(req: Request): Promise<Response> {
  const body = await req.json<{ name: string; description: string; priceInCents: number; stock: number }>();

  if (!body.name || body.priceInCents == null) {
    return jsonResponse<never>({ success: false, error: "name and priceInCents required" }, 400);
  }

  const product: Product = {
    id: crypto.randomUUID(),
    name: body.name,
    description: body.description ?? "",
    priceInCents: body.priceInCents,
    stock: body.stock ?? 0,
    createdAt: new Date().toISOString(),
  };

  products.set(product.id, product);
  return jsonResponse({ success: true, data: product }, 201);
}

function handleGet(id: string): Response {
  const product = products.get(id);
  if (!product) {
    return jsonResponse<never>({ success: false, error: "product not found" }, 404);
  }
  return jsonResponse({ success: true, data: product });
}

async function handleUpdate(id: string, req: Request): Promise<Response> {
  const product = products.get(id);
  if (!product) {
    return jsonResponse<never>({ success: false, error: "product not found" }, 404);
  }

  const body = await req.json<Partial<Omit<Product, "id" | "createdAt">>>();
  const updated: Product = { ...product, ...body };
  products.set(id, updated);
  return jsonResponse({ success: true, data: updated });
}

function handleDelete(id: string): Response {
  if (!products.has(id)) {
    return jsonResponse<never>({ success: false, error: "product not found" }, 404);
  }
  products.delete(id);
  return jsonResponse({ success: true });
}

Bun.serve({
  port: ports.products,
  async fetch(req) {
    const url = new URL(req.url);
    const segments = url.pathname.split("/").filter(Boolean);

    if (segments[0] !== "products") {
      return jsonResponse<never>({ success: false, error: "not found" }, 404);
    }

    const id = segments[1];

    if (!id && req.method === "GET") return handleList();
    if (!id && req.method === "POST") return handleCreate(req);
    if (id && req.method === "GET") return handleGet(id);
    if (id && req.method === "PUT") return handleUpdate(id, req);
    if (id && req.method === "DELETE") return handleDelete(id);

    return jsonResponse<never>({ success: false, error: "not found" }, 404);
  },
});

console.log(`Products service running on port ${ports.products}`);
