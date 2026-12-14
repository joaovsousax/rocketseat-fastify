import type { FastifyRequest, FastifyReply } from "fastify";

// HTTP methods that modify state and require admin role
const STATE_CHANGING_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

// Routes that are exempt from RBAC (public or read-only)
const RBAC_EXEMPT_ROUTES = [
  "/api/v2/auth/sign-up",
  "/api/v2/auth/sign-in",
  "/api/v2/auth/refresh",
  "/api/v2/auth/logout",
  "/api/docs",
  "/__test__",
];

// GET routes are always allowed for both user and admin
const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];

export async function rbacMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  // Skip RBAC for exempt routes
  const isExemptRoute = RBAC_EXEMPT_ROUTES.some((route) => request.url.startsWith(route));
  if (isExemptRoute) {
    return;
  }

  // Skip RBAC for read-only methods (GET, HEAD, OPTIONS)
  if (READ_ONLY_METHODS.includes(request.method)) {
    return;
  }

  // For state-changing methods, require admin role
  if (STATE_CHANGING_METHODS.includes(request.method)) {
    const user = request.user;

    if (!user || user.role !== "admin") {
      return reply.status(403).send({
        message: "Forbidden. Admin role required for this operation.",
      });
    }
  }
}