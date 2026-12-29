import Link from "next/link";
import { ChevronDown, MessageCircle, PackageCheck, RefreshCcw, Ruler, Truck } from "lucide-react";

const questions = [
  { icon: Truck, question: "How long does delivery take?", answer: "Delivery time depends on your PIN code and the shipping option selected at checkout. You can check delivery availability on a product page and follow your order from Track Order." },
  { icon: PackageCheck, question: "Can I pay cash on delivery?", answer: "Cash on Delivery is available for eligible orders. Choose COD at checkout to see whether it is available for your delivery address." },
  { icon: RefreshCcw, question: "How do returns and exchanges work?", answer: "Eligible delivered orders can request a return from My Account → My Orders. Review the store return policy for the applicable return window and item conditions." },
  { icon: Ruler, question: "How do I choose the right clothing size?", answer: "Check the size and fit details on the product page before adding an item to your bag. If a garment has multiple sizes, select the size variant that suits you." },
  { icon: PackageCheck, question: "Where can I see my order status?", answer: "Open Track Order and enter your order number with the phone number or email used for the purchase. Signed-in customers can also see orders in My Account." },
  { icon: MessageCircle, question: "Can I ask about a garment before ordering?", answer: "Use the WhatsApp enquiry link on a product page to ask about the garment, size, color, or availability." },
];

export default function FAQPage() {
  return <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><nav className="mb-5 text-xs text-charcoal-500"><Link href="/">Home</Link> / Help &amp; FAQs</nav><div className="text-center"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">Here to help</p><h1 className="mt-2 font-serif text-4xl font-bold text-burgundy-900">Frequently Asked Questions</h1><p className="mt-3 text-sm text-charcoal-600">Answers about clothing, orders, delivery, payment, and returns.</p></div><div className="mt-8 space-y-3">{questions.map(({icon:Icon,question,answer})=><details key={question} className="card-luxe group p-5"><summary className="flex cursor-pointer list-none items-center gap-3 font-semibold text-charcoal-900"><Icon className="h-5 w-5 shrink-0 text-burgundy-700"/>{question}<ChevronDown className="ml-auto h-4 w-4 transition group-open:rotate-180"/></summary><p className="ml-8 mt-3 text-sm leading-6 text-charcoal-600">{answer}</p></details>)}</div><div className="mt-8 rounded-2xl bg-burgundy-900 p-6 text-center text-white"><h2 className="font-serif text-xl font-bold">Need more help?</h2><p className="mt-1 text-sm text-cream-100">Our team can help with your clothing order.</p><Link href="/pages/contact-us" className="btn-gold mt-4">Contact Us</Link></div></main>;
}
