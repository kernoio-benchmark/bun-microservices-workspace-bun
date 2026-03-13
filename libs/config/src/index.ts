export const ports = {
  gateway: parseInt(Bun.env.GATEWAY_PORT ?? "3000"),
  auth: parseInt(Bun.env.AUTH_PORT ?? "3001"),
  products: parseInt(Bun.env.PRODUCTS_PORT ?? "3002"),
} as const;

export const serviceUrls = {
  auth: Bun.env.AUTH_URL ?? `http://localhost:${ports.auth}`,
  products: Bun.env.PRODUCTS_URL ?? `http://localhost:${ports.products}`,
} as const;

export function requireEnv(key: string): string {
  const value = Bun.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const jwtSecret = Bun.env.JWT_SECRET ?? "dev-secret-change-in-production";
