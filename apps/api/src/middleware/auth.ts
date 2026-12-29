import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { hasPermission, isStaffRole } from "@aakansha/shared";
import { config } from "../config";
import { prisma } from "../prisma";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  preferredLanguage: string;
  roles: string[];
  customerId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      rawBody?: string;
    }
  }
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signSessionToken(userId: string, roles: string[]): string {
  return jwt.sign({ sub: userId, roles }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = req.cookies?.[config.sessionCookieName];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }
  return null;
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const payload = jwt.verify(token, config.jwtSecret) as { sub?: string };
    if (!payload.sub) return next();

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: {
        user: {
          include: {
            roles: { include: { role: true } },
            customer: { select: { id: true } },
          },
        },
      },
    });

    if (!session || session.expiresAt < new Date() || !session.user.isActive) {
      return next();
    }

    req.user = {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      phone: session.user.phone,
      preferredLanguage: session.user.preferredLanguage,
      roles: session.user.roles.map((r) => r.role.key),
      customerId: session.user.customer?.id ?? null,
    };
  } catch {
    // Ignore invalid/expired tokens for optional auth
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  await optionalAuth(req, res, () => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    next();
  });
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !isStaffRole(req.user.roles)) {
    res.status(403).json({ error: "Staff access required" });
    return;
  }
  next();
}

export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!hasPermission(req.user.roles, permission)) {
      res.status(403).json({ error: `Missing permission: ${permission}` });
      return;
    }
    next();
  };
}
