import type { FastifyRequest, FastifyReply, FastifyInstance } from "fastify";
import jwt from "jsonwebtoken";
import { UserPayload } from "@shared/types/fastify";

const PUBLIC_ROUTES = [
  "/api/v2/auth/sign-up",
  "/api/v2/auth/sign-in",
  "/api/v2/auth/refresh",
  "/api/v2/auth/logout",
  "/api/docs",
  "/__test__",
];

// We'll use a lazy getter for the sessions repository
let sessionsRepository: { findByToken: (token: string) => Promise<{ isValid: () => boolean; userId: string } | undefined> } | null = null;

export function setSessionsRepository(repo: typeof sessionsRepository) {
  sessionsRepository = repo;
}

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

  let decoded: UserPayload & { sub: string; role: string };
  try {
    decoded = jwt.verify(token, jwtSecret) as UserPayload & { sub: string; role: string };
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

  // Check if session exists and is valid in database
  if (sessionsRepository) {
    const session = await sessionsRepository.findByToken(token);

    if (!session || !session.isValid()) {
      return reply.status(401).send({ message: "Session invalid or expired. Please sign in again." });
    }

    // Verify the session belongs to the same user as the token
    if (session.userId !== decoded.sub) {
      return reply.status(401).send({ message: "Session user mismatch. Please sign in again." });
    }
  }

  request.user = {
    id: decoded.sub,
    name: `${decoded.firstName} ${decoded.lastName}`,
    email: decoded.email,
    role: decoded.role as "user" | "admin",
  };
}