"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@aakansha/shared";

export function WhatsAppFloat() {
  return (
    <a
      href={buildWhatsAppEnquiryUrl({})}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Store Enquiry"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-luxe transition hover:scale-105 hover:bg-[#1FB857]"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
