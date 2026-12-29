import Link from "next/link";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { buildWhatsAppEnquiryUrl, STORE_INFO } from "@aakansha/shared";

export function Footer() {
  return (
    <footer className="store-footer mt-0 border-t border-gold-500/30 bg-burgundy-950 text-cream-100">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-7 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <h3 className="font-serif text-2xl font-bold text-cream-50">
            {STORE_INFO.name}
          </h3>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold-400">
            Owner: {STORE_INFO.owner}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-cream-200/80">
            Your trusted family fashion destination in Geedam, Dantewada. Offering curated Men&apos;s,
            Women&apos;s, Kids &amp; Baby apparel with Pan-India delivery.
          </p>
          <a
            href={buildWhatsAppEnquiryUrl({})}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold-500 px-4 py-2 text-xs font-semibold text-charcoal-900 transition hover:bg-gold-400"
          >
            Chat on WhatsApp • {STORE_INFO.phone}
          </a>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-gold-300">Shop Categories</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-200/80">
            <li><Link href="/shop?gender=MEN" className="hover:text-gold-300">Men&apos;s Fashion</Link></li>
            <li><Link href="/shop?gender=WOMEN" className="hover:text-gold-300">Women&apos;s Ethnic &amp; Western</Link></li>
            <li><Link href="/shop?gender=KIDS" className="hover:text-gold-300">Kids &amp; Baby Wear</Link></li>
            <li><Link href="/shop?collection=wedding-collection" className="hover:text-gold-300">Wedding &amp; Festive Edit</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-gold-300">Customer Care</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-200/80">
            <li><Link href="/track-order" className="hover:text-gold-300">Track Your Order</Link></li>
            <li><Link href="/faq" className="hover:text-gold-300">FAQs &amp; Help</Link></li>
            <li><Link href="/pages/about-us" className="hover:text-gold-300">About Us</Link></li>
            <li><Link href="/pages/shipping-policy" className="hover:text-gold-300">Shipping Policy</Link></li>
            <li><Link href="/pages/return-policy" className="hover:text-gold-300">Returns &amp; Exchanges</Link></li>
            <li><Link href="/pages/privacy-policy" className="hover:text-gold-300">Privacy Policy</Link></li>
            <li><Link href="/pages/terms-and-conditions" className="hover:text-gold-300">Terms &amp; Conditions</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-gold-300">Visit Our Store</h4>
          <ul className="mt-4 space-y-3 text-sm text-cream-200/85">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <span>{STORE_INFO.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-gold-400" />
              <a href={`tel:+91${STORE_INFO.phone}`} className="hover:text-gold-300">
                +91 {STORE_INFO.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-gold-400" />
              <span>{STORE_INFO.email}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-gold-400" />
              <span>{STORE_INFO.hours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-cream-200/10 py-3 text-center text-xs text-cream-200/70">
        © {new Date().getFullYear()} {STORE_INFO.name} • All Rights Reserved. | Designed with ❤️ in India
      </div>
    </footer>
  );
}
