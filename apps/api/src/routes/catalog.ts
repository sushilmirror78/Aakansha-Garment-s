import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { newsletterSchema, reviewSchema } from "@aakansha/validation";
import { requireAuth } from "../middleware/auth";
import { asyncHandler, HttpError, validateBody } from "../middleware/security";
import { prisma } from "../prisma";

export const catalogRouter = Router();

catalogRouter.get(
  "/products",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page || "1"), 10));
    const limit = Math.min(48, Math.max(1, Number.parseInt(String(req.query.limit || "12"), 10)));
    const search = String(req.query.q || req.query.search || "").trim();
    const categorySlug = String(req.query.category || "").trim();
    const brandSlug = String(req.query.brand || "").trim();
    const gender = String(req.query.gender || "").trim().toUpperCase();
    const size = String(req.query.size || "").trim();
    const color = String(req.query.color || "").trim();
    const collection = String(req.query.collection || "").trim();
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const inStock = req.query.inStock === "true";
    const featured = req.query.featured === "true";
    const bestSeller = req.query.bestSeller === "true";
    const newArrival = req.query.newArrival === "true";
    const trending = req.query.trending === "true";
    const sort = String(req.query.sort || "newest");

    const where: Prisma.ProductWhereInput = {
      status: "PUBLISHED",
      NOT: [
        { category: { slug: "accessories" } },
        { category: { parent: { slug: "accessories" } } },
      ],
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { nameHi: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { fabric: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categorySlug) {
      where.category = {
        OR: [{ slug: categorySlug }, { parent: { slug: categorySlug } }],
      };
    }
    if (brandSlug) where.brand = { slug: brandSlug };
    if (["MEN", "WOMEN", "KIDS", "UNISEX"].includes(gender)) {
      where.gender = gender as Prisma.EnumGenderFilter["equals"];
    }
    if (collection) where.collectionTags = { has: collection };
    if (featured) where.isFeatured = true;
    if (bestSeller) where.isBestSeller = true;
    if (newArrival) where.isNewArrival = true;
    if (trending) where.isTrending = true;

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.regularPrice = {};
      if (minPrice !== undefined && Number.isFinite(minPrice)) where.regularPrice.gte = minPrice;
      if (maxPrice !== undefined && Number.isFinite(maxPrice)) where.regularPrice.lte = maxPrice;
    }

    if (size || color || inStock) {
      where.variants = {
        some: {
          isActive: true,
          ...(size ? { size: { equals: size, mode: "insensitive" } } : {}),
          ...(color ? { color: { contains: color, mode: "insensitive" } } : {}),
          ...(inStock ? { stockQty: { gt: 0 } } : {}),
        },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { regularPrice: "asc" };
    else if (sort === "price_desc") orderBy = { regularPrice: "desc" };
    else if (sort === "rating") orderBy = { avgRating: "desc" };
    else if (sort === "popular") orderBy = { reviewCount: "desc" };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, name: true, nameHi: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 2 },
          variants: { where: { isActive: true }, orderBy: { size: "asc" } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  })
);

catalogRouter.get(
  "/products/:slug",
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: { include: { parent: true } },
        brand: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { where: { isActive: true }, orderBy: [{ color: "asc" }, { size: "asc" }] },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: "desc" },
          include: { customer: { include: { user: { select: { fullName: true } } } } },
          take: 20,
        },
      },
    });
    if (!product || product.status !== "PUBLISHED") {
      throw new HttpError(404, "Product not found");
    }

    const related = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: product.id },
        OR: [{ categoryId: product.categoryId }, { gender: product.gender }],
      },
      take: 4,
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
        variants: { where: { isActive: true } },
      },
    });

    res.json({ product, related });
  })
);

catalogRouter.post(
  "/products/:productId/reviews",
  requireAuth,
  validateBody(reviewSchema),
  asyncHandler(async (req, res) => {
    if (!req.user?.customerId) {
      throw new HttpError(403, "Only customer accounts can post product reviews");
    }
    const { productId } = req.params;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new HttpError(404, "Product not found");

    const verifiedPurchase = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { customerId: req.user.customerId, status: "DELIVERED" },
      },
    });

    const review = await prisma.review.create({
      data: {
        productId,
        customerId: req.user.customerId,
        rating: req.body.rating,
        title: req.body.title,
        comment: req.body.comment,
        isVerifiedPurchase: Boolean(verifiedPurchase),
      },
    });

    const stats = await prisma.review.aggregate({
      where: { productId, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.product.update({
      where: { id: productId },
      data: {
        avgRating: stats._avg.rating ?? 0,
        reviewCount: stats._count.rating,
      },
    });

    res.status(201).json({ review });
  })
);

catalogRouter.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null, slug: { not: "accessories" } },
      orderBy: { displayOrder: "asc" },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
        },
      },
    });
    res.json({ categories });
  })
);

catalogRouter.get(
  "/brands",
  asyncHandler(async (_req, res) => {
    const brands = await prisma.brand.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
    res.json({ brands });
  })
);

catalogRouter.get(
  "/home",
  asyncHandler(async (_req, res) => {
    const [banners, sections, categories, brands, newArrivals, bestSellers, trending, storeSetting] =
      await Promise.all([
        prisma.banner.findMany({ where: { isActive: true }, orderBy: { displayOrder: "asc" } }),
        prisma.homepageSection.findMany({ where: { isVisible: true }, orderBy: { displayOrder: "asc" } }),
        prisma.category.findMany({
          where: { isActive: true, parentId: null },
          orderBy: { displayOrder: "asc" },
          include: { children: { where: { isActive: true }, take: 8, orderBy: { displayOrder: "asc" } } },
        }),
        prisma.brand.findMany({ where: { isActive: true, isFeatured: true }, orderBy: { name: "asc" } }),
        prisma.product.findMany({
          where: { status: "PUBLISHED", isNewArrival: true },
          take: 8,
          orderBy: { createdAt: "desc" },
          include: { images: { orderBy: { isPrimary: "desc" }, take: 1 }, variants: true },
        }),
        prisma.product.findMany({
          where: { status: "PUBLISHED", isBestSeller: true },
          take: 8,
          include: { images: { orderBy: { isPrimary: "desc" }, take: 1 }, variants: true },
        }),
        prisma.product.findMany({
          where: { status: "PUBLISHED", isTrending: true },
          take: 8,
          include: { images: { orderBy: { isPrimary: "desc" }, take: 1 }, variants: true },
        }),
        prisma.setting.findUnique({ where: { key: "store_info" } }),
      ]);

    res.json({
      banners,
      sections,
      categories,
      brands,
      newArrivals,
      bestSellers,
      trending,
      storeInfo: storeSetting?.value ?? null,
    });
  })
);

catalogRouter.get(
  "/pages/:slug",
  asyncHandler(async (req, res) => {
    const page = await prisma.page.findUnique({ where: { slug: req.params.slug } });
    if (!page || !page.isPublished) throw new HttpError(404, "Page not found");
    res.json({ page });
  })
);

catalogRouter.get(
  "/pincode/:code",
  asyncHandler(async (req, res) => {
    const code = req.params.code.trim();
    if (!/^[1-9]\d{5}$/.test(code)) {
      throw new HttpError(400, "Please enter a valid 6-digit Indian PIN code");
    }
    const isLocalChhattisgarh = code.startsWith("49");
    const isGeedam = code === "494441";
    res.json({
      pincode: code,
      serviceable: true,
      codAvailable: true,
      estimatedDays: isGeedam ? "Same-day / Next-day" : isLocalChhattisgarh ? "2-4 business days" : "4-7 business days",
      storePickupAvailable: isGeedam,
      message: isGeedam
        ? "Express local delivery & free Store Pickup at Main Market, Geedam available!"
        : `Pan-India delivery available to PIN ${code}.`,
    });
  })
);

catalogRouter.post(
  "/newsletter",
  validateBody(newsletterSchema),
  asyncHandler(async (req, res) => {
    await prisma.newsletterSubscriber.upsert({
      where: { email: req.body.email },
      update: {},
      create: { email: req.body.email },
    });
    res.status(201).json({ message: "Subscribed to Aakansha Garment's updates!" });
  })
);
