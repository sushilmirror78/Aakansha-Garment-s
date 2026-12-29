import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { STORE_INFO } from "@aakansha/shared";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${STORE_INFO.name} — Premium Clothing Store | Geedam, Chhattisgarh`,
    template: `%s | ${STORE_INFO.name}`,
  },
  description:
    "Shop Men's, Women's, Kids & Baby clothing, Kosa silk sarees, kurtis, kurta pajamas, jeans, and shirts from Aakansha Garment's, Main Market, Geedam, Dantewada. Pan-India delivery.",
  keywords: [
    "Aakansha Garments",
    "Geedam clothing store",
    "Dantewada garments",
    "Chhattisgarh Kosa silk saree",
    "Indian ethnic wear online",
    "mens kurta pajama",
    "kids wear India",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: STORE_INFO.name,
    title: `${STORE_INFO.name} — Complete Family Fashion Store`,
    description: "Premium Indian ethnic, western, casual & festive wear delivered Pan India.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Providers>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppFloat />
        </Providers>
      </body>
    </html>
  );
}
