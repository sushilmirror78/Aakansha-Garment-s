import { Router } from "express";
import { paymentVerifySchema } from "@aakansha/validation";
import { config } from "../config";
import {
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from "../lib/paymentVerify";
import { requireAuth } from "../middleware/auth";
import { asyncHandler, HttpError, logAudit, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const paymentsRouter = Router();

/**
 * Creates a Razorpay order server-side from the real Order record in DB.
 * Requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment.
 */
paymentsRouter.post(
  "/create-order",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { orderId } = req.body as { orderId?: string };
    if (!orderId) throw new HttpError(400, "orderId is required");

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customerId !== req.user?.customerId) {
      throw new HttpError(403, "Not authorized to pay for this order");
    }

    if (!config.razorpayKeyId || !config.razorpayKeySecret) {
      throw new HttpError(
        503,
        "Razorpay credentials are not configured yet. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET or choose Cash on Delivery."
      );
    }

    const amountPaise = Math.round(Number(order.grandTotal) * 100);
    const authHeader = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: order.orderNumber,
        notes: { orderId: order.id, orderNumber: order.orderNumber },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Razorpay order creation failed:", errBody);
      throw new HttpError(502, "Failed to initiate payment gateway order");
    }

    const rpOrder = (await response.json()) as { id: string; amount: number; currency: string };
    await prisma.payment.create({
      data: {
        orderId: order.id,
        method: order.paymentMethod,
        status: "PENDING",
        amount: order.grandTotal,
        currency: "INR",
        providerOrderId: rpOrder.id,
      },
    });

    res.json({
      razorpayKeyId: config.razorpayKeyId,
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      orderNumber: order.orderNumber,
    });
  })
);

/**
 * Verifies Razorpay HMAC signature server-side.
 * Never marks payment successful without cryptographic verification.
 */
paymentsRouter.post(
  "/verify",
  requireAuth,
  validateBody(paymentVerifySchema),
  asyncHandler(async (req, res) => {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new HttpError(404, "Order not found");
    if (order.customerId !== req.user?.customerId) {
      throw new HttpError(403, "Forbidden");
    }

    if (!config.razorpayKeySecret) {
      throw new HttpError(503, "Razorpay secret not configured on server");
    }

    const valid = verifyRazorpaySignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      secret: config.razorpayKeySecret,
    });

    if (!valid) {
      await prisma.payment.updateMany({
        where: { orderId, providerOrderId: razorpayOrderId },
        data: { status: "FAILED" },
      });
      throw new HttpError(400, "Invalid payment signature. Payment verification failed.");
    }

    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { orderId, providerOrderId: razorpayOrderId },
        data: {
          status: "CAPTURED",
          providerPaymentId: razorpayPaymentId,
          signatureVerified: true,
        },
      }),
      prisma.order.update({
        where: { id: orderId },
        data: { paymentStatus: "CAPTURED", status: "CONFIRMED" },
      }),
      prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: "CONFIRMED",
          note: `Online payment verified (${razorpayPaymentId})`,
          changedBy: req.user!.id,
        },
      }),
    ]);

    await logAudit({
      userId: req.user!.id,
      action: "PAYMENT_VERIFIED",
      entityType: "Order",
      entityId: orderId,
      metadata: { razorpayOrderId, razorpayPaymentId },
    });

    res.json({ verified: true, message: "Payment verified and order confirmed." });
  })
);

/**
 * Razorpay Webhook endpoint with raw-body HMAC verification.
 */
paymentsRouter.post(
  "/webhook",
  asyncHandler(async (req, res) => {
    const signature = String(req.headers["x-razorpay-signature"] || "");
    const rawBody = req.rawBody || JSON.stringify(req.body);
    if (!config.razorpayWebhookSecret) {
      throw new HttpError(503, "Webhook secret is not configured");
    }

    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
      webhookSecret: config.razorpayWebhookSecret,
    });
    if (!valid) {
      throw new HttpError(400, "Invalid webhook signature");
    }

    const event = req.body as {
      event?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
    };
    const entity = event.payload?.payment?.entity;

    if (event.event === "payment.captured" && entity?.order_id && entity?.id) {
      const payment = await prisma.payment.findFirst({ where: { providerOrderId: entity.order_id } });
      if (payment) {
        await prisma.$transaction([
          prisma.payment.update({
            where: { id: payment.id },
            data: { status: "CAPTURED", providerPaymentId: entity.id, signatureVerified: true, rawPayload: event as object },
          }),
          prisma.order.update({
            where: { id: payment.orderId },
            data: { paymentStatus: "CAPTURED", status: "CONFIRMED" },
          }),
        ]);
      }
    } else if (event.event === "payment.failed" && entity?.order_id) {
      await prisma.payment.updateMany({
        where: { providerOrderId: entity.order_id },
        data: { status: "FAILED", rawPayload: event as object },
      });
    }

    res.json({ received: true });
  })
);
