import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler } from "./middleware/security";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { cartRouter } from "./routes/cart";
import { catalogRouter } from "./routes/catalog";
import { customersRouter } from "./routes/customers";
import { ordersRouter } from "./routes/orders";
import { paymentsRouter } from "./routes/payments";

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin.split(",").map((o) => o.trim()),
    credentials: true,
  })
);

app.use(cookieParser());

// Capture raw body for Razorpay webhook HMAC verification
app.use(
  express.json({
    limit: "5mb",
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf.toString("utf8");
    },
  })
);

// Rate limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: "Too many authentication attempts. Please try again later." },
});

app.use(globalLimiter);

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "aakansha-garments-api",
    timestamp: new Date().toISOString(),
  });
});

// Versioned REST API (/api/v1)
const v1 = express.Router();
v1.use("/auth", authLimiter, authRouter);
v1.use("/", catalogRouter);
v1.use("/cart", cartRouter);
v1.use("/orders", ordersRouter);
v1.use("/payments", paymentsRouter);
v1.use("/customers", customersRouter);
v1.use("/admin", adminRouter);

app.use("/api/v1", v1);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Global error handler
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Aakansha Garment's API running on http://localhost:${config.port}/api/v1`);
});

export default app;
