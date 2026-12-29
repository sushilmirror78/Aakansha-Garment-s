import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });

export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number.parseInt(process.env.API_PORT || process.env.PORT || "4000", 10),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === "production"
      ? (() => {
          throw new Error("JWT_SECRET must be set in production");
        })()
      : "dev-only-insecure-secret-change-in-env-32chars"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  sessionCookieName: process.env.SESSION_COOKIE_NAME || "ag_session",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  resendApiKey: process.env.RESEND_API_KEY || "",
  emailFrom: process.env.EMAIL_FROM || "Aakansha Garment's <orders@aakanshagarments.in>",
  storeGstin: process.env.STORE_GSTIN || "",
  storeStateCode: process.env.STORE_STATE_CODE || "22",
  storeState: process.env.STORE_STATE || "Chhattisgarh",
  storeName: process.env.STORE_NAME || "Aakansha Garment's",
  storeAddress:
    process.env.STORE_ADDRESS || "Main Market, Geedam, Dantewada, Chhattisgarh, India",
};
