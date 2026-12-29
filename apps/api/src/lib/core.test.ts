import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  buildWhatsAppEnquiryUrl,
  calculateDiscountPercent,
  calculateGST,
  formatINR,
  hasPermission,
  isStaffRole,
} from "@aakansha/shared";
import { registerSchema, createOrderSchema } from "@aakansha/validation";
import { verifyRazorpaySignature, verifyRazorpayWebhookSignature } from "./paymentVerify";

describe("GST Billing Calculations", () => {
  it("splits intra-state Chhattisgarh GST equally into CGST and SGST", () => {
    const res = calculateGST({ taxableAmount: 1000, gstRatePercent: 5, sellerStateCode: "22", buyerStateCode: "22" });
    assert.equal(res.isIntraState, true);
    assert.equal(res.cgstAmount, 25);
    assert.equal(res.sgstAmount, 25);
    assert.equal(res.igstAmount, 0);
    assert.equal(res.totalTax, 50);
    assert.equal(res.totalAmount, 1050);
  });

  it("charges full IGST for inter-state orders", () => {
    const res = calculateGST({ taxableAmount: 2000, gstRatePercent: 12, sellerStateCode: "22", buyerStateCode: "27" });
    assert.equal(res.isIntraState, false);
    assert.equal(res.cgstAmount, 0);
    assert.equal(res.sgstAmount, 0);
    assert.equal(res.igstAmount, 240);
    assert.equal(res.totalAmount, 2240);
  });

  it("handles odd paise splitting without losing a paisa", () => {
    const res = calculateGST({ taxableAmount: 999, gstRatePercent: 5, sellerStateCode: "22", buyerStateCode: "22" });
    assert.equal(Math.round((res.cgstAmount + res.sgstAmount) * 100), Math.round(res.totalTax * 100));
  });
});

describe("Razorpay Payment Signature Verification", () => {
  it("accepts a valid HMAC-SHA256 payment signature", () => {
    const secret = "test_secret_123";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const sig = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
    assert.equal(verifyRazorpaySignature({ razorpayOrderId: orderId, razorpayPaymentId: paymentId, razorpaySignature: sig, secret }), true);
  });

  it("rejects a tampered signature", () => {
    assert.equal(
      verifyRazorpaySignature({
        razorpayOrderId: "order_1",
        razorpayPaymentId: "pay_1",
        razorpaySignature: "bad_signature",
        secret: "test_secret_123",
      }),
      false
    );
  });

  it("verifies raw webhook body signatures", () => {
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const secret = "webhook_sec";
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: sig, webhookSecret: secret }), true);
    assert.equal(verifyRazorpayWebhookSignature({ rawBody: rawBody + " ", signature: sig, webhookSecret: secret }), false);
  });
});

describe("RBAC Permissions & Shared Helpers", () => {
  it("enforces role permissions properly", () => {
    assert.equal(hasPermission(["SUPER_ADMIN"], "anything:delete"), true);
    assert.equal(hasPermission(["PRODUCT_MANAGER"], "products:create"), true);
    assert.equal(hasPermission(["PRODUCT_MANAGER"], "orders:delete"), false);
    assert.equal(isStaffRole(["CUSTOMER"]), false);
    assert.equal(isStaffRole(["ORDER_MANAGER"]), true);
  });

  it("formats INR currency and discount percentages", () => {
    assert.equal(formatINR(1999), "₹1,999");
    assert.equal(calculateDiscountPercent(2000, 1500), 25);
    assert.equal(calculateDiscountPercent(2000, 2200), 0);
  });

  it("builds safe WhatsApp enquiry links with product details", () => {
    const url = buildWhatsAppEnquiryUrl({ productName: "Kosa Saree", size: "Free Size", color: "Burgundy", quantity: 2 });
    assert.ok(url.startsWith("https://wa.me/916261778522?text="));
    assert.ok(decodeURIComponent(url).includes("Kosa Saree"));
  });

  it("validates Indian mobile numbers and orders with Zod", () => {
    const ok = registerSchema.safeParse({ fullName: "Asha Verma", email: "asha@example.com", phone: "9876543210", password: "StrongPassword1!" });
    assert.equal(ok.success, true);
    const bad = registerSchema.safeParse({ fullName: "A", email: "bad", phone: "12345", password: "short" });
    assert.equal(bad.success, false);
    const ord = createOrderSchema.safeParse({ shippingMethod: "STANDARD", paymentMethod: "COD" });
    assert.equal(ord.success, true);
  });
});
