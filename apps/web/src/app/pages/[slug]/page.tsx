"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function CmsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<{ title: string; content: string } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiFetch<{ page: { title: string; content: string } }>(`/pages/${slug}`)
      .then((res) => setPage(res.page))
      .catch(() => setError(true));
  }, [slug]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-burgundy-900">Page Not Found</h1>
      </div>
    );
  }
  if (!page) {
    return <div className="p-16 text-center text-sm text-charcoal-600">Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="card-luxe p-8 sm:p-12">
        <h1 className="font-serif text-3xl font-bold text-burgundy-900 sm:text-4xl">
          {page.title}
        </h1>
        <div className="mt-6 whitespace-pre-line text-sm leading-7 text-charcoal-700">
          {page.content}
        </div>
      </div>
    </div>
  );
}
