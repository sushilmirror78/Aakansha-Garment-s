import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@aakansha/validation";
import { config } from "../config";
import { hashToken, requireAuth, signSessionToken } from "../middleware/auth";
import { asyncHandler, HttpError, logAudit, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const authRouter = Router();

function setSessionCookie(res: import("express").Response, token: string) {
  res.cookie(config.sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.env === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

authRouter.post(
  "/register",
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, phone, password, preferredLanguage } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new HttpError(409, "An account with this email already exists");

    const customerRole = await prisma.role.upsert({
      where: { key: "CUSTOMER" },
      update: {},
      create: { key: "CUSTOMER", name: "Customer", description: "Storefront shopper" },
    });

    const passwordHash = await bcrypt.hash(password, 12);
    const customerCode = `AG-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone: phone || null,
        passwordHash,
        preferredLanguage,
        roles: { create: { roleId: customerRole.id } },
        customer: {
          create: {
            customerCode,
            cart: { create: {} },
            wishlist: { create: {} },
          },
        },
      },
      include: {
        roles: { include: { role: true } },
        customer: true,
      },
    });

    const roles = user.roles.map((r) => r.role.key);
    const token = signSessionToken(user.id, roles);
    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    setSessionCookie(res, token);
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        preferredLanguage: user.preferredLanguage,
        roles,
        customerId: user.customer?.id ?? null,
      },
    });
  })
);

authRouter.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        roles: { include: { role: true } },
        customer: true,
      },
    });
    if (!user || !user.isActive) {
      throw new HttpError(401, "Invalid email or password");
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new HttpError(401, "Invalid email or password");

    const roles = user.roles.map((r) => r.role.key);
    const token = signSessionToken(user.id, roles);

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
      prisma.session.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(token),
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      }),
    ]);

    setSessionCookie(res, token);
    await logAudit({ userId: user.id, action: "AUTH_LOGIN", entityType: "User", entityId: user.id, ipAddress: req.ip });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        preferredLanguage: user.preferredLanguage,
        roles,
        customerId: user.customer?.id ?? null,
      },
    });
  })
);

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : req.cookies?.[config.sessionCookieName];
    if (token) {
      await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    }
    res.clearCookie(config.sessionCookieName, { path: "/" });
    res.json({ message: "Logged out successfully" });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

authRouter.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      // In production, send via Resend using RESEND_API_KEY
      if (config.env !== "production") {
        console.log(`[DEV] Password reset token for ${email}: ${rawToken}`);
      }
    }
    res.json({
      message: "If an account exists with that email, a password reset link has been sent.",
    });
  })
);

authRouter.post(
  "/reset-password",
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body;
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new HttpError(400, "Invalid or expired reset token");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.session.deleteMany({ where: { userId: record.userId } }),
    ]);

    res.json({ message: "Password updated successfully. Please log in." });
  })
);

authRouter.post(
  "/change-password",
  requireAuth,
  validateBody(changePasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new HttpError(404, "User not found");

    const ok = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!ok) throw new HttpError(400, "Current password is incorrect");

    const passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json({ message: "Password changed successfully" });
  })
);
