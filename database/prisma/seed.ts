import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Gender, DiscountType } from "@prisma/client";
import { ROLE_PERMISSIONS, STORE_INFO } from "@aakansha/shared";

const prisma = new PrismaClient();

const CATEGORY_TREE: Array<{
  name: string;
  nameHi: string;
  slug: string;
  gender: Gender;
  imageUrl: string;
  children: Array<{ name: string; nameHi: string; slug: string }>;
}> = [
  {
    name: "Men's Fashion",
    nameHi: "पुरुषों का फैशन",
    slug: "men",
    gender: "MEN",
    imageUrl: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80",
    children: [
      { name: "T-Shirts", nameHi: "टी-शर्ट", slug: "mens-t-shirts" },
      { name: "Polo T-Shirts", nameHi: "पोलो टी-शर्ट", slug: "mens-polo-t-shirts" },
      { name: "Shirts", nameHi: "शर्ट", slug: "mens-shirts" },
      { name: "Formal Shirts", nameHi: "फॉर्मल शर्ट", slug: "mens-formal-shirts" },
      { name: "Casual Shirts", nameHi: "कैजुअल शर्ट", slug: "mens-casual-shirts" },
      { name: "Jeans", nameHi: "जींस", slug: "mens-jeans" },
      { name: "Trousers", nameHi: "ट्राउजर", slug: "mens-trousers" },
      { name: "Formal Pants", nameHi: "फॉर्मल पैंट", slug: "mens-formal-pants" },
      { name: "Cargo Pants", nameHi: "कार्गो पैंट", slug: "mens-cargo-pants" },
      { name: "Shorts", nameHi: "शॉर्ट्स", slug: "mens-shorts" },
      { name: "Track Pants", nameHi: "ट्रैक पैंट", slug: "mens-track-pants" },
      { name: "Joggers", nameHi: "जॉगर्स", slug: "mens-joggers" },
      { name: "Hoodies", nameHi: "हुडीज़", slug: "mens-hoodies" },
      { name: "Sweatshirts", nameHi: "स्वेटशर्ट", slug: "mens-sweatshirts" },
      { name: "Jackets", nameHi: "जैकेट", slug: "mens-jackets" },
      { name: "Blazers", nameHi: "ब्लेज़र", slug: "mens-blazers" },
      { name: "Suits", nameHi: "सूट", slug: "mens-suits" },
      { name: "Kurta", nameHi: "कुर्ता", slug: "mens-kurta" },
      { name: "Kurta Pajama", nameHi: "कुर्ता पायजामा", slug: "mens-kurta-pajama" },
      { name: "Sherwani", nameHi: "शेरवानी", slug: "mens-sherwani" },
      { name: "Dhoti", nameHi: "धोती", slug: "mens-dhoti" },
      { name: "Nehru Jackets", nameHi: "नेहरू जैकेट", slug: "mens-nehru-jackets" },
      { name: "Innerwear", nameHi: "इनरवियर", slug: "mens-innerwear" },
      { name: "Vests", nameHi: "बनियान", slug: "mens-vests" },
      { name: "Boxers", nameHi: "बॉक्सर्स", slug: "mens-boxers" },
      { name: "Nightwear", nameHi: "नाइटवियर", slug: "mens-nightwear" },
      { name: "Sportswear", nameHi: "स्पोर्ट्सवियर", slug: "mens-sportswear" },
      { name: "Gym Wear", nameHi: "जिम वियर", slug: "mens-gym-wear" },
      { name: "Winter Wear", nameHi: "विंटर वियर", slug: "mens-winter-wear" },
      { name: "Rainwear", nameHi: "रेनवियर", slug: "mens-rainwear" },
    ],
  },
  {
    name: "Women's Fashion",
    nameHi: "महिलाओं का फैशन",
    slug: "women",
    gender: "WOMEN",
    imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80",
    children: [
      { name: "Sarees", nameHi: "साड़ियाँ", slug: "womens-sarees" },
      { name: "Silk Sarees", nameHi: "सिल्क साड़ी", slug: "womens-silk-sarees" },
      { name: "Cotton Sarees", nameHi: "कॉटन साड़ी", slug: "womens-cotton-sarees" },
      { name: "Designer Sarees", nameHi: "डिजाइनर साड़ी", slug: "womens-designer-sarees" },
      { name: "Salwar Suits", nameHi: "सलवार सूट", slug: "womens-salwar-suits" },
      { name: "Dress Materials", nameHi: "ड्रेस मटेरियल", slug: "womens-dress-materials" },
      { name: "Kurtis", nameHi: "कुर्ती", slug: "womens-kurtis" },
      { name: "Kurta Sets", nameHi: "कुर्ता सेट", slug: "womens-kurta-sets" },
      { name: "Leggings", nameHi: "लेगिंग्स", slug: "womens-leggings" },
      { name: "Palazzos", nameHi: "पलाज़ो", slug: "womens-palazzos" },
      { name: "Churidars", nameHi: "चूड़ीदार", slug: "womens-churidars" },
      { name: "Dupattas", nameHi: "दुपट्टा", slug: "womens-dupattas" },
      { name: "Lehengas", nameHi: "लहंगा", slug: "womens-lehengas" },
      { name: "Gowns", nameHi: "गाउन", slug: "womens-gowns" },
      { name: "Anarkali Suits", nameHi: "अनारकली सूट", slug: "womens-anarkali-suits" },
      { name: "Western Dresses", nameHi: "वेस्टर्न ड्रेस", slug: "womens-western-dresses" },
      { name: "Tops", nameHi: "टॉप्स", slug: "womens-tops" },
      { name: "T-Shirts", nameHi: "टी-शर्ट", slug: "womens-t-shirts" },
      { name: "Shirts", nameHi: "शर्ट", slug: "womens-shirts" },
      { name: "Jeans", nameHi: "जींस", slug: "womens-jeans" },
      { name: "Jeggings", nameHi: "जेगिंग्स", slug: "womens-jeggings" },
      { name: "Trousers", nameHi: "ट्राउजर", slug: "womens-trousers" },
      { name: "Skirts", nameHi: "स्कर्ट", slug: "womens-skirts" },
      { name: "Shorts", nameHi: "शॉर्ट्स", slug: "womens-shorts" },
      { name: "Jumpsuits", nameHi: "जंपसूट", slug: "womens-jumpsuits" },
      { name: "Co-ord Sets", nameHi: "को-ऑर्ड सेट", slug: "womens-coord-sets" },
      { name: "Blouses", nameHi: "ब्लाउज़", slug: "womens-blouses" },
      { name: "Nightwear", nameHi: "नाइटवियर", slug: "womens-nightwear" },
      { name: "Lingerie", nameHi: "लॉन्जरी", slug: "womens-lingerie" },
      { name: "Maternity Wear", nameHi: "मैटरनिटी वियर", slug: "womens-maternity-wear" },
      { name: "Sportswear", nameHi: "स्पोर्ट्सवियर", slug: "womens-sportswear" },
      { name: "Winter Wear", nameHi: "विंटर वियर", slug: "womens-winter-wear" },
    ],
  },
  {
    name: "Kids Fashion",
    nameHi: "बच्चों का फैशन",
    slug: "kids",
    gender: "KIDS",
    imageUrl: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80",
    children: [
      { name: "Boys Clothing", nameHi: "लड़कों के कपड़े", slug: "boys-clothing" },
      { name: "Girls Clothing", nameHi: "लड़कियों के कपड़े", slug: "girls-clothing" },
      { name: "Baby Boy Clothing", nameHi: "बेबी बॉय कपड़े", slug: "baby-boy-clothing" },
      { name: "Baby Girl Clothing", nameHi: "बेबी गर्ल कपड़े", slug: "baby-girl-clothing" },
      { name: "Newborn Clothing", nameHi: "नवजात के कपड़े", slug: "newborn-clothing" },
      { name: "Kids T-Shirts", nameHi: "किड्स टी-शर्ट", slug: "kids-t-shirts" },
      { name: "Kids Shirts", nameHi: "किड्स शर्ट", slug: "kids-shirts" },
      { name: "Kids Jeans", nameHi: "किड्स जींस", slug: "kids-jeans" },
      { name: "Kids Dresses", nameHi: "किड्स ड्रेस", slug: "kids-dresses" },
      { name: "Frocks", nameHi: "फ्रॉक", slug: "kids-frocks" },
      { name: "Kids Kurta Sets", nameHi: "किड्स कुर्ता सेट", slug: "kids-kurta-sets" },
      { name: "Ethnic Wear", nameHi: "एथनिक वियर", slug: "kids-ethnic-wear" },
      { name: "School Wear", nameHi: "स्कूल यूनिफॉर्म", slug: "kids-school-wear" },
      { name: "Party Wear", nameHi: "पार्टी वियर", slug: "kids-party-wear" },
      { name: "Nightwear", nameHi: "नाइटवियर", slug: "kids-nightwear" },
      { name: "Winter Wear", nameHi: "विंटर वियर", slug: "kids-winter-wear" },
      { name: "Kids Shorts", nameHi: "किड्स शॉर्ट्स", slug: "kids-shorts" },
      { name: "Kids Track Suits", nameHi: "किड्स ट्रैक सूट", slug: "kids-track-suits" },
      { name: "Baby Rompers", nameHi: "बेबी रॉम्पर्स", slug: "baby-rompers" },
      { name: "Baby Sets", nameHi: "बेबी सेट", slug: "baby-sets" },
    ],
  },
  {
    name: "Special Collections",
    nameHi: "स्पेशल कलेक्शन",
    slug: "collections",
    gender: "UNISEX",
    imageUrl: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80",
    children: [
      { name: "Wedding Collection", nameHi: "वेडिंग कलेक्शन", slug: "wedding-collection" },
      { name: "Festival Collection", nameHi: "फेस्टिवल कलेक्शन", slug: "festival-collection" },
      { name: "Party Wear", nameHi: "पार्टी वियर", slug: "party-wear" },
      { name: "Office Wear", nameHi: "ऑफिस वियर", slug: "office-wear" },
      { name: "Daily Wear", nameHi: "डेली वियर", slug: "daily-wear" },
      { name: "Casual Collection", nameHi: "कैजुअल कलेक्शन", slug: "casual-collection" },
      { name: "Summer Collection", nameHi: "समर कलेक्शन", slug: "summer-collection" },
      { name: "Winter Collection", nameHi: "विंटर कलेक्शन", slug: "winter-collection" },
      { name: "Monsoon Collection", nameHi: "मॉनसून कलेक्शन", slug: "monsoon-collection" },
      { name: "New Arrivals", nameHi: "नए उत्पाद", slug: "new-arrivals" },
      { name: "Best Sellers", nameHi: "बेस्ट सेलर्स", slug: "best-sellers" },
      { name: "Trending Products", nameHi: "ट्रेंडिंग उत्पाद", slug: "trending-products" },
      { name: "Discount Collection", nameHi: "छूट कलेक्शन", slug: "discount-collection" },
      { name: "Premium Collection", nameHi: "प्रीमियम कलेक्शन", slug: "premium-collection" },
    ],
  },
];

async function main() {
  console.log("Seeding Aakansha Garment's database...");

  // 1. Roles & Permissions
  const allPermKeys = new Set<string>();
  Object.values(ROLE_PERMISSIONS).forEach((perms) => perms.forEach((p) => allPermKeys.add(p)));
  for (const key of allPermKeys) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: `Permission for ${key}` },
    });
  }

  for (const [roleKey, perms] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await prisma.role.upsert({
      where: { key: roleKey },
      update: {},
      create: {
        key: roleKey,
        name: roleKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        description: `Built-in ${roleKey} role`,
      },
    });
    for (const permKey of perms) {
      const perm = await prisma.permission.findUnique({ where: { key: permKey } });
      if (perm) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
          update: {},
          create: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
  }

  // 2. Seed Admin User (only if env vars provided — never hardcode production passwords)
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const superRole = await prisma.role.findUniqueOrThrow({ where: { key: "SUPER_ADMIN" } });
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      const user = await prisma.user.create({
        data: {
          email: adminEmail,
          phone: STORE_INFO.phone,
          fullName: process.env.SEED_ADMIN_NAME || STORE_INFO.owner,
          passwordHash,
          emailVerified: true,
          roles: { create: { roleId: superRole.id } },
        },
      });
      console.log(`Created SUPER_ADMIN user: ${user.email}`);
    } else {
      console.log(`Admin user ${adminEmail} already exists — skipping.`);
    }
  } else {
    console.log("SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD not set — skipping admin seed.");
  }

  // 3. Default Warehouse / Store Location
  const mainStore = await prisma.warehouseOrStoreLocation.upsert({
    where: { name: "Aakansha Garment's Main Store" },
    update: {},
    create: {
      name: "Aakansha Garment's Main Store",
      address: STORE_INFO.address,
      city: STORE_INFO.city,
      state: STORE_INFO.state,
      pincode: STORE_INFO.pincode,
      isDefault: true,
    },
  });

  // 4. Tax Rates (Configurable Indian GST)
  const taxRates = [
    { name: "GST 5% - Apparel ≤ ₹1000", hsnCode: "6205", ratePercent: 5, description: "Standard GST for garments priced up to ₹1,000 per piece" },
    { name: "GST 12% - Apparel > ₹1000", hsnCode: "6204", ratePercent: 12, description: "Standard GST for garments priced above ₹1,000 per piece" },
    { name: "GST 5% - Sarees & Handloom", hsnCode: "5407", ratePercent: 5, description: "Silk and cotton sarees" },
    { name: "GST 18% - Accessories & Watches", hsnCode: "9102", ratePercent: 18, description: "Watches, belts, and premium fashion accessories" },
  ];
  for (const t of taxRates) {
    await prisma.taxRate.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
  }

  // 5. Shipping Providers
  const providers = [
    { name: "Standard Pan-India Delivery", code: "STANDARD", baseCharge: 69, freeAbove: 999, estimatedDays: "4-7 business days" },
    { name: "Express Priority Delivery", code: "EXPRESS", baseCharge: 149, freeAbove: 2499, estimatedDays: "2-3 business days" },
    { name: "Store Pickup (Geedam)", code: "STORE_PICKUP", baseCharge: 0, freeAbove: 0, estimatedDays: "Ready in 2 hours" },
  ];
  for (const p of providers) {
    await prisma.shippingProvider.upsert({
      where: { code: p.code },
      update: {},
      create: p,
    });
  }

  // 6. Brands
  const brandData = [
    { name: "Aakansha Heritage", slug: "aakansha-heritage", isFeatured: true },
    { name: "Bastariya Looms", slug: "bastariya-looms", isFeatured: true },
    { name: "Royal Utsav", slug: "royal-utsav", isFeatured: true },
    { name: "Urban Thread", slug: "urban-thread", isFeatured: true },
    { name: "Little Stars", slug: "little-stars", isFeatured: true },
    { name: "Kosa Royale", slug: "kosa-royale", isFeatured: true },
  ];
  const brandMap = new Map<string, string>();
  for (const b of brandData) {
    const brand = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {},
      create: b,
    });
    brandMap.set(b.slug, brand.id);
  }

  // 7. Categories (A–Z hierarchy)
  const categoryMap = new Map<string, string>();
  let topOrder = 1;
  for (const top of CATEGORY_TREE) {
    const parent = await prisma.category.upsert({
      where: { slug: top.slug },
      update: {},
      create: {
        name: top.name,
        nameHi: top.nameHi,
        slug: top.slug,
        gender: top.gender,
        imageUrl: top.imageUrl,
        displayOrder: topOrder++,
        isFeatured: true,
        isActive: true,
      },
    });
    categoryMap.set(top.slug, parent.id);
    let subOrder = 1;
    for (const child of top.children) {
      const sub = await prisma.category.upsert({
        where: { slug: child.slug },
        update: {},
        create: {
          name: child.name,
          nameHi: child.nameHi,
          slug: child.slug,
          parentId: parent.id,
          gender: top.gender,
          displayOrder: subOrder++,
          isActive: true,
        },
      });
      categoryMap.set(child.slug, sub.id);
    }
  }

  // 8. Sample Products (12 curated flagship garments)
  const sampleProducts = [
    {
      name: "Royal Kosa Silk Banarasi Saree",
      nameHi: "रॉयल कोसा सिल्क बनारसी साड़ी",
      slug: "royal-kosa-silk-banarasi-saree",
      sku: "AG-SAR-001",
      categorySlug: "womens-silk-sarees",
      brandSlug: "kosa-royale",
      gender: "WOMEN" as Gender,
      regularPrice: 4999,
      salePrice: 3499,
      costPrice: 2100,
      hsnCode: "5007",
      gstRatePercent: 5,
      fabric: "Chhattisgarhi Kosa Silk Blend",
      material: "Pure Silk Warp with Zari Border",
      fitType: "Free Size (6.3m with unstitched blouse)",
      careInstructions: "Dry clean only. Store in muslin cloth.",
      shortDescription: "Handwoven deep burgundy kosa silk saree with antique gold zari pallu.",
      description: "Celebrate weddings and festive occasions in our signature Royal Kosa Silk Banarasi Saree. Crafted with intricate gold zari borders inspired by Chhattisgarh heritage.",
      collectionTags: ["wedding-collection", "festival-collection", "premium-collection"],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80",
        "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-SAR-001-BRG", size: "Free Size", color: "Deep Burgundy", colorHex: "#6D1A2B", stockQty: 14 },
        { sku: "AG-SAR-001-GLD", size: "Free Size", color: "Antique Gold", colorHex: "#C9A24B", stockQty: 9 },
        { sku: "AG-SAR-001-EMR", size: "Free Size", color: "Emerald Green", colorHex: "#1E5641", stockQty: 6 },
      ],
    },
    {
      name: "Embroidered Silk Kurta Pajama Set",
      nameHi: "कढ़ाई वाला सिल्क कुर्ता पायजामा सेट",
      slug: "embroidered-silk-kurta-pajama-set",
      sku: "AG-MKP-002",
      categorySlug: "mens-kurta-pajama",
      brandSlug: "royal-utsav",
      gender: "MEN" as Gender,
      regularPrice: 2899,
      salePrice: 1999,
      costPrice: 1200,
      hsnCode: "6205",
      gstRatePercent: 12,
      fabric: "Art Silk with Resham Embroidery",
      material: "Silk Cotton Blend",
      fitType: "Regular Tailored Fit",
      careInstructions: "Dry clean recommended. Steam iron inside out.",
      shortDescription: "Classic festive kurta pajama with subtle gold collar detailing.",
      description: "Designed for Diwali, weddings, and family celebrations. Breathable silk-cotton blend tailored for all-day comfort.",
      collectionTags: ["wedding-collection", "festival-collection", "best-sellers"],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-MKP-002-IVR-M", size: "M", color: "Ivory Cream", colorHex: "#F5EFE2", stockQty: 12 },
        { sku: "AG-MKP-002-IVR-L", size: "L", color: "Ivory Cream", colorHex: "#F5EFE2", stockQty: 15 },
        { sku: "AG-MKP-002-IVR-XL", size: "XL", color: "Ivory Cream", colorHex: "#F5EFE2", stockQty: 10 },
        { sku: "AG-MKP-002-BRG-L", size: "L", color: "Burgundy", colorHex: "#6D1A2B", stockQty: 8 },
      ],
    },
    {
      name: "Slim Fit Oxford Formal Shirt",
      nameHi: "स्लिम फिट ऑक्सफोर्ड फॉर्मल शर्ट",
      slug: "slim-fit-oxford-formal-shirt",
      sku: "AG-MFS-003",
      categorySlug: "mens-formal-shirts",
      brandSlug: "urban-thread",
      gender: "MEN" as Gender,
      regularPrice: 1499,
      salePrice: 949,
      costPrice: 540,
      hsnCode: "6205",
      gstRatePercent: 5,
      fabric: "100% Combed Cotton Oxford",
      material: "Cotton",
      fitType: "Slim Fit",
      careInstructions: "Machine wash cold with similar colors.",
      shortDescription: "Crisp wrinkle-resistant office shirt with refined pearl buttons.",
      description: "An everyday wardrobe essential built for boardrooms and smart casual evenings.",
      collectionTags: ["office-wear", "daily-wear", "summer-collection"],
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isTrending: false,
      images: [
        "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-MFS-003-WHT-M", size: "M", color: "Crisp White", colorHex: "#FFFFFF", stockQty: 20 },
        { sku: "AG-MFS-003-WHT-L", size: "L", color: "Crisp White", colorHex: "#FFFFFF", stockQty: 18 },
        { sku: "AG-MFS-003-NVY-L", size: "L", color: "Midnight Navy", colorHex: "#1E293B", stockQty: 11 },
      ],
    },
    {
      name: "Chanderi Anarkali Kurta Set",
      nameHi: "चंदेरी अनारकली कुर्ता सेट",
      slug: "chanderi-anarkali-kurta-set",
      sku: "AG-WAN-004",
      categorySlug: "womens-anarkali-suits",
      brandSlug: "aakansha-heritage",
      gender: "WOMEN" as Gender,
      regularPrice: 3299,
      salePrice: 2399,
      costPrice: 1450,
      hsnCode: "6204",
      gstRatePercent: 12,
      fabric: "Chanderi Silk Cotton",
      material: "Chanderi with Organza Dupatta",
      fitType: "Flared Anarkali",
      careInstructions: "Dry clean only.",
      shortDescription: "Graceful floor-length Anarkali paired with trousers and organza dupatta.",
      description: "Delicate gota patti accents meet breezy Chanderi weave for effortless festive elegance.",
      collectionTags: ["festival-collection", "party-wear", "trending-products"],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-WAN-004-RS-S", size: "S", color: "Dusty Rose", colorHex: "#B76E79", stockQty: 9 },
        { sku: "AG-WAN-004-RS-M", size: "M", color: "Dusty Rose", colorHex: "#B76E79", stockQty: 12 },
        { sku: "AG-WAN-004-RS-L", size: "L", color: "Dusty Rose", colorHex: "#B76E79", stockQty: 7 },
      ],
    },
    {
      name: "Classic Stretch Denim Jeans",
      nameHi: "क्लासिक स्ट्रेच डेनिम जींस",
      slug: "classic-stretch-denim-jeans",
      sku: "AG-MJN-005",
      categorySlug: "mens-jeans",
      brandSlug: "urban-thread",
      gender: "MEN" as Gender,
      regularPrice: 1899,
      salePrice: 1299,
      costPrice: 780,
      hsnCode: "6203",
      gstRatePercent: 12,
      fabric: "98% Cotton, 2% Elastane Denim",
      material: "Stretch Denim",
      fitType: "Tapered Slim Fit",
      careInstructions: "Wash inside out in cold water.",
      shortDescription: "Mid-rise comfort stretch indigo denim built for daily movement.",
      description: "Reinforced stitching, brass rivets, and soft-washed indigo finish make these jeans your go-to everyday pair.",
      collectionTags: ["casual-collection", "daily-wear", "best-sellers"],
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-MJN-005-IND-30", size: "30", color: "Dark Indigo", colorHex: "#1B2A4A", stockQty: 15 },
        { sku: "AG-MJN-005-IND-32", size: "32", color: "Dark Indigo", colorHex: "#1B2A4A", stockQty: 22 },
        { sku: "AG-MJN-005-IND-34", size: "34", color: "Dark Indigo", colorHex: "#1B2A4A", stockQty: 14 },
      ],
    },
    {
      name: "Kids Festive Kurta Dhoti Set",
      nameHi: "बच्चों का फेस्टिव कुर्ता धोती सेट",
      slug: "kids-festive-kurta-dhoti-set",
      sku: "AG-KKD-006",
      categorySlug: "kids-kurta-sets",
      brandSlug: "little-stars",
      gender: "KIDS" as Gender,
      regularPrice: 1299,
      salePrice: 899,
      costPrice: 520,
      hsnCode: "6209",
      gstRatePercent: 5,
      fabric: "Soft Cotton Silk",
      material: "Cotton Blend",
      fitType: "Comfort Regular Fit",
      careInstructions: "Gentle hand wash recommended.",
      shortDescription: "Adorable festive kurta and pre-pleated dhoti with breathable lining.",
      description: "Keep little ones stylish and comfortable during pujas, weddings, and family gatherings.",
      collectionTags: ["festival-collection", "new-arrivals"],
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-KKD-006-GLD-2Y", size: "2-3Y", color: "Mustard Gold", colorHex: "#D4A017", stockQty: 10 },
        { sku: "AG-KKD-006-GLD-4Y", size: "4-5Y", color: "Mustard Gold", colorHex: "#D4A017", stockQty: 12 },
        { sku: "AG-KKD-006-GLD-6Y", size: "6-7Y", color: "Mustard Gold", colorHex: "#D4A017", stockQty: 8 },
      ],
    },
    {
      name: "Girls Party Floral Frock",
      nameHi: "गर्ल्स पार्टी फ्लोरल फ्रॉक",
      slug: "girls-party-floral-frock",
      sku: "AG-KFR-007",
      categorySlug: "kids-frocks",
      brandSlug: "little-stars",
      gender: "KIDS" as Gender,
      regularPrice: 1499,
      salePrice: 999,
      costPrice: 590,
      hsnCode: "6204",
      gstRatePercent: 5,
      fabric: "Satin & Soft Tulle Overlay",
      material: "Cotton Lined Satin",
      fitType: "A-Line Flared",
      careInstructions: "Gentle cold wash. Do not bleach.",
      shortDescription: "Soft cotton-lined birthday party frock with bow sash.",
      description: "Lightweight layers and gentle inner lining let girls dance and play all evening.",
      collectionTags: ["party-wear", "new-arrivals", "discount-collection"],
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      isTrending: false,
      images: [
        "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-KFR-007-PNK-3Y", size: "3-4Y", color: "Blush Pink", colorHex: "#F4C2C2", stockQty: 11 },
        { sku: "AG-KFR-007-PNK-5Y", size: "5-6Y", color: "Blush Pink", colorHex: "#F4C2C2", stockQty: 9 },
        { sku: "AG-KFR-007-PNK-7Y", size: "7-8Y", color: "Blush Pink", colorHex: "#F4C2C2", stockQty: 4 },
      ],
    },
    {
      name: "Handblock Cotton Straight Kurti",
      nameHi: "हैंडब्लॉक कॉटन स्ट्रेट कुर्ती",
      slug: "handblock-cotton-straight-kurti",
      sku: "AG-WKT-008",
      categorySlug: "womens-kurtis",
      brandSlug: "bastariya-looms",
      gender: "WOMEN" as Gender,
      regularPrice: 999,
      salePrice: 699,
      costPrice: 390,
      hsnCode: "6206",
      gstRatePercent: 5,
      fabric: "100% Pure Breathable Cotton",
      material: "Cotton",
      fitType: "Straight Fit",
      careInstructions: "Hand wash separately in cold water.",
      shortDescription: "Artisanal daily-wear kurti inspired by Bastar tribal motifs.",
      description: "Soft, sweat-friendly pure cotton designed for Chhattisgarh summers and effortless office styling.",
      collectionTags: ["daily-wear", "office-wear", "summer-collection"],
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-WKT-008-MRN-M", size: "M", color: "Maroon Print", colorHex: "#800020", stockQty: 18 },
        { sku: "AG-WKT-008-MRN-L", size: "L", color: "Maroon Print", colorHex: "#800020", stockQty: 14 },
        { sku: "AG-WKT-008-MRN-XL", size: "XL", color: "Maroon Print", colorHex: "#800020", stockQty: 10 },
      ],
    },
    {
      name: "Bridal Zardozi Velvet Lehenga",
      nameHi: "ब्राइडल ज़रदोज़ी वेलवेट लहंगा",
      slug: "bridal-zardozi-velvet-lehenga",
      sku: "AG-WLH-009",
      categorySlug: "womens-lehengas",
      brandSlug: "royal-utsav",
      gender: "WOMEN" as Gender,
      regularPrice: 12999,
      salePrice: 9499,
      costPrice: 5900,
      hsnCode: "6204",
      gstRatePercent: 12,
      fabric: "Micro Velvet with Net Dupatta",
      material: "Velvet & Heavy Zari",
      fitType: "Semi-Stitched Bridal Flare",
      careInstructions: "Professional dry clean only.",
      shortDescription: "Showstopping deep burgundy bridal lehenga with heirloom gold work.",
      description: "Crafted for unforgettable wedding moments. Includes flared lehenga skirt, unstitched designer blouse piece, and scalloped net dupatta.",
      collectionTags: ["wedding-collection", "premium-collection"],
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isTrending: true,
      images: [
        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-WLH-009-BRG-FS", size: "Free Size", color: "Royal Burgundy", colorHex: "#5C1124", stockQty: 3 },
      ],
    },
    {
      name: "Men's Quilted Winter Bomber Jacket",
      nameHi: "मेन्स क्विल्टेड विंटर बॉम्बर जैकेट",
      slug: "mens-quilted-winter-bomber-jacket",
      sku: "AG-MJK-010",
      categorySlug: "mens-jackets",
      brandSlug: "urban-thread",
      gender: "MEN" as Gender,
      regularPrice: 2799,
      salePrice: 1899,
      costPrice: 1120,
      hsnCode: "6201",
      gstRatePercent: 12,
      fabric: "Water-Resistant Nylon Shell",
      material: "Polyester Fleece Lined",
      fitType: "Regular Fit",
      careInstructions: "Machine wash cold gentle cycle.",
      shortDescription: "Warm insulated winter bomber jacket with ribbed cuffs.",
      description: "Stay snug during chilly Dantewada evenings without bulky layering.",
      collectionTags: ["winter-collection", "casual-collection"],
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      isTrending: false,
      images: [
        "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-MJK-010-OLV-M", size: "M", color: "Olive Green", colorHex: "#3D4F3B", stockQty: 9 },
        { sku: "AG-MJK-010-OLV-L", size: "L", color: "Olive Green", colorHex: "#3D4F3B", stockQty: 11 },
        { sku: "AG-MJK-010-BLK-XL", size: "XL", color: "Jet Black", colorHex: "#1A1A1A", stockQty: 6 },
      ],
    },
    {
      name: "Genuine Leather Formal Belt",
      nameHi: "असली लेदर फॉर्मल बेल्ट",
      slug: "genuine-leather-formal-belt",
      sku: "AG-ACC-011",
      categorySlug: "belts",
      brandSlug: "aakansha-heritage",
      gender: "UNISEX" as Gender,
      regularPrice: 799,
      salePrice: 549,
      costPrice: 290,
      hsnCode: "4203",
      gstRatePercent: 18,
      fabric: "Full-Grain Leather",
      material: "Leather & Brushed Metal Buckle",
      fitType: "Adjustable",
      careInstructions: "Wipe gently with dry cloth.",
      shortDescription: "Reversible black & tan leather belt for office and festive wear.",
      description: "Durable full-grain leather strap paired with a sleek scratch-resistant buckle.",
      collectionTags: ["office-wear", "daily-wear"],
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      isTrending: false,
      images: [
        "https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-ACC-011-BRN-34", size: "34", color: "Cognac Brown", colorHex: "#7A4426", stockQty: 16 },
        { sku: "AG-ACC-011-BLK-36", size: "36", color: "Classic Black", colorHex: "#181818", stockQty: 14 },
      ],
    },
    {
      name: "Premium Cotton Pique Polo T-Shirt",
      nameHi: "प्रीमियम कॉटन पिके पोलो टी-शर्ट",
      slug: "premium-cotton-pique-polo-t-shirt",
      sku: "AG-MPL-012",
      categorySlug: "mens-polo-t-shirts",
      brandSlug: "urban-thread",
      gender: "MEN" as Gender,
      regularPrice: 899,
      salePrice: 599,
      costPrice: 310,
      hsnCode: "6105",
      gstRatePercent: 5,
      fabric: "100% Cotton Pique 220 GSM",
      material: "Cotton",
      fitType: "Regular Comfort Fit",
      careInstructions: "Machine wash cold.",
      shortDescription: "Breathable everyday polo with structured collar and side vents.",
      description: "Smart, sporty, and ultra-comfortable for Geedam weather and weekend outings.",
      collectionTags: ["casual-collection", "summer-collection", "discount-collection"],
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: true,
      isTrending: false,
      images: [
        "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?auto=format&fit=crop&w=900&q=80",
      ],
      variants: [
        { sku: "AG-MPL-012-BRG-M", size: "M", color: "Burgundy", colorHex: "#6D1A2B", stockQty: 20 },
        { sku: "AG-MPL-012-BRG-L", size: "L", color: "Burgundy", colorHex: "#6D1A2B", stockQty: 16 },
        { sku: "AG-MPL-012-CRM-XL", size: "XL", color: "Warm Cream", colorHex: "#EFE6D5", stockQty: 12 },
      ],
    },
  ];

  for (const p of sampleProducts) {
    const categoryId = categoryMap.get(p.categorySlug) ?? categoryMap.get("collections")!;
    const brandId = brandMap.get(p.brandSlug) ?? null;
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    const created = await prisma.product.create({
      data: {
        name: p.name,
        nameHi: p.nameHi,
        slug: p.slug,
        sku: p.sku,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryId,
        brandId,
        gender: p.gender,
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        costPrice: p.costPrice,
        hsnCode: p.hsnCode,
        gstRatePercent: p.gstRatePercent,
        fabric: p.fabric,
        material: p.material,
        fitType: p.fitType,
        careInstructions: p.careInstructions,
        collectionTags: p.collectionTags,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        isTrending: p.isTrending,
        status: "PUBLISHED",
        images: {
          create: p.images.map((url, idx) => ({
            url,
            altText: p.name,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
        variants: {
          create: p.variants.map((v) => ({
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            stockQty: v.stockQty,
            lowStockThreshold: 5,
          })),
        },
      },
      include: { variants: true },
    });

    for (const variant of created.variants) {
      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: {},
        create: {
          variantId: variant.id,
          locationId: mainStore.id,
          availableQty: variant.stockQty,
          reservedQty: 0,
          reorderLevel: 5,
        },
      });
    }
  }

  // 9. Coupons
  const coupons = [
    { code: "WELCOME10", description: "10% off on your first order", discountType: DiscountType.PERCENTAGE, discountValue: 10, minOrderValue: 799, maxDiscount: 500 },
    { code: "FESTIVE200", description: "Flat ₹200 off on orders above ₹1,999", discountType: DiscountType.FIXED, discountValue: 200, minOrderValue: 1999, maxDiscount: 200 },
    { code: "GEEDAM15", description: "15% off special local celebration offer", discountType: DiscountType.PERCENTAGE, discountValue: 15, minOrderValue: 1499, maxDiscount: 750 },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }

  // 10. Homepage Banners
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: "Royal Festive & Wedding Edit 2026",
          titleHi: "शाही उत्सव और शादी कलेक्शन 2026",
          subtitle: "Handpicked Kosa Silk Sarees, Bridal Lehengas & Men's Ethnic Wear from Geedam's finest showroom.",
          imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85",
          ctaLabel: "Shop Festive Edit",
          ctaHref: "/shop?collection=festival-collection",
          placement: "HERO",
          displayOrder: 1,
        },
        {
          title: "Modern Men's Tailoring & Casuals",
          titleHi: "आधुनिक पुरुषों का स्टाइलिश कलेक्शन",
          subtitle: "Oxford formal shirts, stretch denim, polos, and royal kurta pajamas delivered Pan India.",
          imageUrl: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1600&q=85",
          ctaLabel: "Explore Men's",
          ctaHref: "/shop?gender=MEN",
          placement: "HERO",
          displayOrder: 2,
        },
        {
          title: "Little Stars Kids Collection",
          titleHi: "बच्चों का प्यारा और आरामदायक कलेक्शन",
          subtitle: "Soft cotton rompers, festive kurta sets, and party frocks for every little celebration.",
          imageUrl: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1600&q=85",
          ctaLabel: "Shop Kids",
          ctaHref: "/shop?gender=KIDS",
          placement: "HERO",
          displayOrder: 3,
        },
      ],
    });
  }

  // 11. Homepage Sections
  const sections = [
    { key: "shop_by_category", title: "Shop by Category", titleHi: "श्रेणी के अनुसार खरीदें", displayOrder: 1 },
    { key: "new_arrivals", title: "New Arrivals", titleHi: "नए उत्पाद", displayOrder: 2 },
    { key: "best_sellers", title: "Best Sellers", titleHi: "सर्वाधिक बिकने वाले", displayOrder: 3 },
    { key: "trending", title: "Trending Now", titleHi: "अभी ट्रेंडिंग", displayOrder: 4 },
    { key: "festival_collection", title: "Festival & Wedding Edit", titleHi: "उत्सव और शादी कलेक्शन", displayOrder: 5 },
    { key: "featured_brands", title: "Featured Brands", titleHi: "प्रमुख ब्रांड्स", displayOrder: 6 },
    { key: "reviews", title: "Customer Stories", titleHi: "ग्राहकों के विचार", displayOrder: 7 },
  ];
  for (const s of sections) {
    await prisma.homepageSection.upsert({
      where: { key: s.key },
      update: {},
      create: { ...s, isVisible: true },
    });
  }

  // 12. CMS Policy Pages
  const pages = [
    {
      slug: "about-us",
      title: "About Aakansha Garment's",
      titleHi: "आकांक्षा गारमेंट्स के बारे में",
      content: `Founded by ${STORE_INFO.owner} in the heart of ${STORE_INFO.address}, Aakansha Garment's brings together timeless Indian craftsmanship and contemporary everyday fashion for Men, Women, Kids, and Babies. From handwoven Kosa silk sarees to crisp office shirts and joyful kidswear, every piece is hand-selected for fabric quality, comfort, and honest pricing — now delivered across India.`,
    },
    {
      slug: "contact-us",
      title: "Contact Us",
      titleHi: "संपर्क करें",
      content: `Store: ${STORE_INFO.name}\nOwner: ${STORE_INFO.owner}\nAddress: ${STORE_INFO.address}\nPhone / WhatsApp: +91 ${STORE_INFO.phone}\nHours: ${STORE_INFO.hours}`,
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      titleHi: "गोपनीयता नीति",
      content: "We respect your privacy. Customer contact details, shipping addresses, and order history are strictly used to fulfill your orders, provide support, and generate GST invoices. We never sell personal data to third parties or expose private details in public links.",
    },
    {
      slug: "terms-and-conditions",
      title: "Terms & Conditions",
      titleHi: "नियम और शर्तें",
      content: "All prices listed on Aakansha Garment's are in Indian Rupees (INR). Orders are subject to stock availability and server-side payment verification for online transactions. GST invoices are issued with every confirmed order.",
    },
    {
      slug: "return-policy",
      title: "Return & Exchange Policy",
      titleHi: "रिटर्न और एक्सचेंज नीति",
      content: "Unused, unwashed garments with original tags may be returned or exchanged within 7 days of delivery. Innerwear, lingerie, and customized bridal alterations are non-returnable for hygiene reasons. Approved refunds are processed back to the original payment method within 5–7 business days.",
    },
    {
      slug: "shipping-policy",
      title: "Shipping & Delivery Policy",
      titleHi: "शिपिंग और डिलीवरी नीति",
      content: "We ship Pan India from Geedam, Dantewada (Chhattisgarh). Standard delivery takes 4–7 business days (Free on orders ₹999+). Express delivery takes 2–3 business days. Local Geedam customers can choose free Store Pickup ready within 2 hours.",
    },
  ];
  for (const pg of pages) {
    await prisma.page.upsert({
      where: { slug: pg.slug },
      update: {},
      create: pg,
    });
  }

  // 13. Store Settings
  await prisma.setting.upsert({
    where: { key: "store_info" },
    update: {},
    create: {
      key: "store_info",
      value: {
        name: STORE_INFO.name,
        owner: STORE_INFO.owner,
        phone: STORE_INFO.phone,
        whatsapp: STORE_INFO.whatsapp,
        address: STORE_INFO.address,
        state: STORE_INFO.state,
        stateCode: STORE_INFO.stateCode,
        gstin: process.env.STORE_GSTIN || "",
        announcement: "Pan-India Delivery • Free Shipping above ₹999 • Use code WELCOME10 for 10% OFF",
        announcementHi: "पूरे भारत में डिलीवरी • ₹999+ पर फ्री शिपिंग • कोड WELCOME10 पर 10% छूट",
        socialLinks: {
          instagram: "https://instagram.com",
          facebook: "https://facebook.com",
          whatsapp: `https://wa.me/${STORE_INFO.whatsapp}`,
        },
      },
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
