import { Router } from "express";
import { addressSchema } from "@aakansha/validation";
import { requireAuth } from "../middleware/auth";
import { asyncHandler, HttpError, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const customersRouter = Router();
customersRouter.use(requireAuth);

customersRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(404, "Customer profile not found");
    const customer = await prisma.customer.findUnique({
      where: { id: req.user.customerId },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true, createdAt: true } },
        addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
        wishlist: {
          include: {
            items: {
              include: {
                product: { include: { images: { orderBy: { isPrimary: "desc" }, take: 1 }, variants: true } },
              },
            },
          },
        },
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { product: { select: { name: true, slug: true } } },
        },
      },
    });
    res.json({ customer });
  })
);

customersRouter.patch(
  "/me",
  asyncHandler(async (req, res) => {
    const { fullName, phone, preferredLanguage } = req.body as {
      fullName?: string;
      phone?: string;
      preferredLanguage?: "en" | "hi";
    };
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(fullName ? { fullName: String(fullName).trim() } : {}),
        ...(phone !== undefined ? { phone: phone ? String(phone).trim() : null } : {}),
        ...(preferredLanguage === "en" || preferredLanguage === "hi" ? { preferredLanguage } : {}),
      },
      select: { id: true, fullName: true, email: true, phone: true, preferredLanguage: true },
    });
    res.json({ user: updated });
  })
);

customersRouter.get(
  "/me/orders",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(404, "Customer profile not found");
    const orders = await prisma.order.findMany({
      where: { customerId: req.user.customerId },
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        address: true,
        shipment: { include: { events: { orderBy: { eventTime: "desc" } } } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        invoice: true,
      },
    });
    res.json({ orders });
  })
);

customersRouter.post(
  "/me/addresses",
  validateBody(addressSchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(404, "Customer profile not found");
    if (req.body.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId: req.user.customerId },
        data: { isDefault: false },
      });
    }
    const address = await prisma.customerAddress.create({
      data: { ...req.body, customerId: req.user.customerId },
    });
    res.status(201).json({ address });
  })
);

customersRouter.delete(
  "/me/addresses/:id",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(404, "Customer profile not found");
    await prisma.customerAddress.deleteMany({
      where: { id: req.params.id, customerId: req.user.customerId },
    });
    res.json({ message: "Address removed" });
  })
);

customersRouter.post(
  "/me/wishlist/:productId",
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) throw new HttpError(404, "Customer profile not found");
    const wishlist =
      (await prisma.wishlist.findUnique({ where: { customerId: req.user.customerId } })) ??
      (await prisma.wishlist.create({ data: { customerId: req.user.customerId } }));

    const existing = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId: req.params.productId } },
    });
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      res.json({ saved: false, message: "Removed from wishlist" });
    } else {
      await prisma.wishlistItem.create({
        data: { wishlistId: wishlist.id, productId: req.params.productId },
      });
      res.status(201).json({ saved: true, message: "Saved to wishlist" });
    }
  })
);
