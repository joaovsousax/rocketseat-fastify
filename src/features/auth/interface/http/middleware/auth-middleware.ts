import type { FastifyRequest, FastifyReply } from "fastify";
import jwt from "jsonwebtoken";
import { UserPayload } from "@shared/types/fastify";

const PUBLIC_ROUTES = [
  "/api/v2/auth/sign-up",
  "/api/v2/auth/sign-in",
  "/api/v2/auth/refresh",
  "/api/docs",
  "/__test__",
];

export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const isPublicRoute = PUBLIC_ROUTES.some((route) => request.url.startsWith(route));

  if (isPublicRoute) {
    return;
  }

  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return reply.status(401).send({ message: "Missing or invalid authorization header." });
  }

  const token = authHeader.replace("Bearer ", "");
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    request.log.error("JWT_SECRET is not configured.");
    return reply.status(500).send({ message: "Internal server error." });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as UserPayload & { sub: string };

    request.user = {
      id: decoded.sub,
      name: `${decoded.firstName} ${decoded.lastName}`,
      email: decoded.email,
    };
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return reply.status(401).send({ message: "Token expired." });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return reply.status(401).send({ message: "Invalid token." });
    }

    request.log.error(error);
    return reply.status(500).send({ message: "Internal server error." });
  }
}