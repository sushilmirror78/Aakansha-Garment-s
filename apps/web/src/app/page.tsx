"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck, Truck, RefreshCcw, Headphones, Tag, Star, Sparkles } from "lucide-react";
import { STORE_INFO } from "@aakansha/shared";
import { ProductCard } from "@/components/ProductCard";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/lib/storeContext";
import type { BannerItem, CategoryItem, ProductItem } from "@/lib/types";

interface HomePayload { banners: BannerItem[]; categories: CategoryItem[]; brands: Array<{ id: string; name: string; slug: string }>; newArrivals: ProductItem[]; bestSellers: ProductItem[]; trending: ProductItem[] }
const heroBanners: BannerItem[] = [
  { id: "sarees", title: "Elegant Sarees", titleHi: "खूबसूरत साड़ियाँ", subtitle: "Timeless styles for celebrations and everyday moments.", imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Sarees", ctaHref: "/shop?category=womens-sarees" },
  { id: "menswear", title: "Everyday Men's Style", titleHi: "हर दिन का शानदार अंदाज़", subtitle: "Fresh shirts, tees and comfortable everyday essentials.", imageUrl: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Men's Wear", ctaHref: "/shop?gender=MEN" },
  { id: "kidswear", title: "Little Looks, Big Smiles", titleHi: "नन्हे अंदाज़, बड़ी मुस्कान", subtitle: "Comfortable and colorful outfits for little ones.", imageUrl: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Kids Wear", ctaHref: "/shop?gender=KIDS" },
  { id: "dresses", title: "Dresses for Every Occasion", titleHi: "हर मौके के लिए खूबसूरत ड्रेस", subtitle: "Find a look for celebrations, outings and every day.", imageUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Dresses", ctaHref: "/shop?category=womens-western-dresses" },
  { id: "kurtis", title: "Kurti Collection", titleHi: "कुर्ती कलेक्शन", subtitle: "Easy comfort with a touch of tradition.", imageUrl: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Kurtis", ctaHref: "/shop?category=womens-kurtis" },
  { id: "shirts", title: "Shirts Made to Move", titleHi: "हर अंदाज़ के लिए शर्ट", subtitle: "Smart and casual picks for workdays and weekends.", imageUrl: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Shirts", ctaHref: "/shop?category=mens-shirts" },
  { id: "denim", title: "Denim Days", titleHi: "डेनिम वाला अंदाज़", subtitle: "Find your favorite fit for wherever the day takes you.", imageUrl: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Denim", ctaHref: "/shop?category=mens-jeans" },
  { id: "winterwear", title: "Layer Up in Style", titleHi: "सर्दियों का स्टाइलिश कलेक्शन", subtitle: "Cozy layers and winter-ready favorites for the season.", imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Winter Wear", ctaHref: "/shop?category=mens-winter-wear" },
  { id: "babywear", title: "Soft Styles for Baby", titleHi: "नन्हों के लिए मुलायम कपड़े", subtitle: "Gentle, comfy clothing for your newest arrival.", imageUrl: "https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Baby Wear", ctaHref: "/shop?category=baby-boy-clothing" },
  { id: "ethnic", title: "Festive Ethnic Wear", titleHi: "त्योहारों के लिए एथनिक वियर", subtitle: "Dress up for family gatherings and special occasions.", imageUrl: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Explore Ethnic Wear", ctaHref: "/shop?collection=festival-collection" },
  { id: "tees", title: "T-Shirts for Every Day", titleHi: "हर दिन के लिए टी-शर्ट", subtitle: "Easygoing favorites for all-day comfort.", imageUrl: "https://images.unsplash.com/photo-1627225924765-552d49cf47ad?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop T-Shirts", ctaHref: "/shop?category=mens-t-shirts" },
  { id: "sportswear", title: "Move Your Way", titleHi: "फिटनेस का नया अंदाज़", subtitle: "Comfortable activewear for your everyday movement.", imageUrl: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1800&q=90", ctaLabel: "Shop Sportswear", ctaHref: "/shop?category=mens-sportswear" },
];
const categories = [
  ["Men's Fashion", "MEN", "photo-1617137968427-85924c800a22"], ["Women's Fashion", "WOMEN", "photo-1610030469983-98e550d6193c"], ["Kids Fashion", "KIDS", "photo-1519238263530-99bdd11df2ea"], ["Baby Wear", "KIDS", "photo-1519689680058-324335c77eba"], ["Ethnic Wear", "WOMEN", "photo-1595777457583-95e059d581b8"], ["Sports Wear", "MEN", "photo-1523398002811-999ca8dec234"], ["Winter Wear", "MEN", "photo-1539533018447-63fcce2678e3"],
].map(([title, q, photo]) => ({ title, href: q === "MEN" || q === "WOMEN" || q === "KIDS" ? `/shop?gender=${q}` : `/shop?category=${q}`, img: `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=500&q=80` }));
const demoProducts = [
  ["Men's Polo T-Shirt", "₹499", "photo-1627225924765-552d49cf47ad"], ["Women's Dress", "₹799", "photo-1595777457583-95e059d581b8"], ["Kids Hoodie", "₹599", "photo-1519238263530-99bdd11df2ea"], ["Men's Jeans", "₹1,099", "photo-1542272604-787c3835535d"],
];
const brands = ["Peter England", "Raymond", "Levi's", "Van Heusen", "Allen Solly", "fastrack", "aurelia", "max"];

export default function HomePage() {
  const { lang, showToast } = useStore();
  const [data, setData] = useState<HomePayload | null>(null); const [slide, setSlide] = useState(0); const [email, setEmail] = useState(""); const [subscribing, setSubscribing] = useState(false);
  useEffect(() => { apiFetch<HomePayload>("/home").then(setData).catch(() => setData(null)); }, []);
  const banners = heroBanners; const active = banners[slide % banners.length];
  useEffect(() => { const timer = setInterval(() => setSlide(s => (s + 1) % banners.length), 6000); return () => clearInterval(timer); }, [banners.length]);
  const subscribe = async (e: React.FormEvent) => { e.preventDefault(); if (!email.trim()) return; setSubscribing(true); try { const res = await apiFetch<{message:string}>("/newsletter", { method:"POST", body:JSON.stringify({email}) }); showToast(res.message); setEmail(""); } catch(err) { showToast(err instanceof Error ? err.message : "Could not subscribe right now"); } finally { setSubscribing(false); } };
  const heading = (title: string, href: string, badge?: string) => <div className="home-section-heading"><h2>{badge && <span>{badge}</span>}{title}</h2><Link href={href}>View All <ArrowRight size={15}/></Link></div>;
  return <div className="home-page">
    <section className="home-hero" style={{ backgroundImage: `linear-gradient(90deg,rgba(255,250,240,.96) 0%,rgba(255,250,240,.8) 40%,rgba(255,250,240,.04) 76%),url('${active.imageUrl}')` }}>
      <div className="hero-copy"><span className="hero-kicker"><Sparkles size={14}/> AAKANSHA GARMENT&apos;S</span><h1>{lang === "hi" && active.titleHi ? active.titleHi : active.title}</h1><p>{active.subtitle}</p><Link className="hero-button" href={active.ctaHref || "/shop"}>{active.ctaLabel || "Shop Now"}<ArrowRight size={18}/></Link></div>
      <button className="hero-arrow left" aria-label="Previous banner" onClick={() => setSlide((slide - 1 + banners.length) % banners.length)}><ChevronLeft/></button><button className="hero-arrow right" aria-label="Next banner" onClick={() => setSlide((slide + 1) % banners.length)}><ChevronRight/></button><div className="hero-dots">{banners.map((b,i)=><button key={b.id} aria-label={`Slide ${i+1}`} className={i===slide?"active":""} onClick={()=>setSlide(i)}/>)}</div>
    </section>
    <section className="home-categories"><div className="center-heading"><span/> <h2>{lang === "hi" ? "श्रेणी के अनुसार खरीदें" : "Shop By Category"}</h2><span/></div><div className="category-strip">{categories.map(c=><Link href={c.href} key={c.title} className="category-tile"><img src={c.img} alt=""/><b>{c.title}</b></Link>)}</div></section>
    <div className="home-products">
      <section className="product-panel">{heading("New Arrivals","/shop?newArrival=true","✨")}<div className="home-product-grid">{data?.newArrivals?.length ? data.newArrivals.slice(0,4).map(p=><ProductCard key={p.id} product={p}/>) : demoProducts.map(([name,price,img])=><Link href="/shop" className="demo-product" key={name}><img src={`https://images.unsplash.com/${img}?auto=format&fit=crop&w=600&q=85`} alt={name}/><b>{name}</b><strong>{price} <del>₹999</del></strong><span>★★★★★ <small>(4.8)</small></span><i>♧ &nbsp; Add to Cart</i></Link>)}</div></section>
      <section className="product-panel">{heading("Best Sellers","/shop?bestSeller=true","🔥")}<div className="home-product-grid">{data?.bestSellers?.length ? data.bestSellers.slice(0,4).map(p=><ProductCard key={p.id} product={p}/>) : [["Saree","₹899","photo-1610030469983-98e550d6193c"],["Kurti","₹699","photo-1594633312681-425c7b97ccd1"],["Shirt","₹599","photo-1602810318383-e386cc2a3ccf"],["Girls Frock","₹649","photo-1519238263530-99bdd11df2ea"]].map(([name,price,img])=><Link href="/shop" className="demo-product" key={name}><img src={`https://images.unsplash.com/${img}?auto=format&fit=crop&w=600&q=85`} alt={name}/><b>{name}</b><strong>{price} <del>₹999</del></strong><span>★★★★★ <small>(4.8)</small></span><i>♧ &nbsp; Add to Cart</i></Link>)}</div></section>
    </div>
    <section className="promo-row">{[["Men’s Fashion","photo-1617137968427-85924c800a22","/shop?gender=MEN"],["Women’s Collection","photo-1610030469983-98e550d6193c","/shop?gender=WOMEN"],["Kids Fashion","photo-1519238263530-99bdd11df2ea","/shop?gender=KIDS"]].map(([title,img,href],i)=><Link href={href} key={title} className={`promo-card promo-${i}`} style={{backgroundImage:`linear-gradient(90deg,rgba(20,20,20,.78),transparent),url(https://images.unsplash.com/${img}?auto=format&fit=crop&w=900&q=85)`}}><b>{title}<br/>UP TO <em>50% OFF</em></b><span>Shop Now →</span></Link>)}</section>
    <section className="brands"><div className="center-heading"><span/><h2>Our Trusted Brands</h2><span/></div><div>{(data?.brands?.length ? data.brands.map(b=>b.name) : brands).map((name,i)=><Link href="/shop" key={name} className={`brand brand-${i}`}>{name}</Link>)}</div></section>
    <section className="service-strip">{[{Icon:Truck,title:"Free Shipping",sub:"On All Orders"},{Icon:ShieldCheck,title:"Secure Payments",sub:"100% Secure"},{Icon:RefreshCcw,title:"Easy Returns",sub:"7 Days Return"},{Icon:Headphones,title:"24/7 Support",sub:"Always Here"},{Icon:Tag,title:"Best Prices",sub:"Guaranteed"}].map(({Icon,title,sub})=><div key={title}><Icon/><b>{title}<small>{sub}</small></b></div>)}</section>
    <section className="newsletter"><div><h2>Stay Connected</h2><p>Subscribe for latest offers and new arrivals.</p></div><form onSubmit={subscribe}><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your email..."/><button disabled={subscribing}>{subscribing?"Subscribing...":"Subscribe"}</button></form></section>
  </div>;
}
