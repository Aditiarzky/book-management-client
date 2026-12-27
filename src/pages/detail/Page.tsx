import { useEffect } from "react";
import { useParams } from "@tanstack/react-router";
import useBookStore from "../../store/useBookStore";
import DetailComponent from "./Component";
import GuestLayout from "../layouts/GuestLayout";

import { setMetaTags } from "@/utils/meta";
import { bookSeo } from "@/lib/seo";

/* ── Detail page skeleton ── */
function DetailSkeleton() {
  return (
    <div className="min-h-dvh animate-pulse">
      <main className="mx-auto w-full max-w-3xl px-4">
        <section className="mb-4">
          <div className="-mx-4 h-40 w-[calc(100%+2rem)] bg-gray-200 sm:h-52 sm:rounded-b-lg dark:bg-white/8" />

          <div className="relative z-10 -mt-24 flex flex-col items-center gap-5 sm:-mt-28 sm:flex-row sm:items-end sm:gap-6">
            <div className="h-44 w-32 shrink-0 rounded-lg bg-gray-300 ring-4 ring-white sm:h-52 sm:w-36 dark:bg-white/10 dark:ring-gray-950" />

            <div className="flex flex-1 flex-col items-center sm:items-start">
              <div className="mb-3 h-5 w-20 rounded-md bg-gray-200 dark:bg-white/8" />
              <div className="mb-3 h-7 w-64 max-w-[70vw] rounded-md bg-gray-300 dark:bg-white/10" />
              <div className="mb-3 flex gap-2">
                <div className="h-7 w-24 rounded-md bg-gray-200 dark:bg-white/8" />
                <div className="h-7 w-20 rounded-md bg-gray-100 dark:bg-white/5" />
              </div>
              <div className="h-16 w-52 rounded-lg bg-gray-100 dark:bg-white/5 sm:w-64" />
            </div>
          </div>
        </section>

        <div className="mt-8">
          <div className="mb-6 flex justify-center border-b border-gray-100 dark:border-white/5 sm:justify-start">
            {[0, 1].map((item) => (
              <div key={item} className="mx-5 mb-3 h-5 w-24 rounded-md bg-gray-200 dark:bg-white/8" />
            ))}
          </div>

          <div className="mb-5 h-20 w-full rounded-lg border border-gray-100 bg-gray-100/60 dark:border-white/5 dark:bg-white/5" />

          <div className="mb-4 flex flex-col gap-3 rounded-lg border border-gray-200/80 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
              <div className="h-9 w-full rounded-md bg-gray-200 sm:max-w-xs dark:bg-white/8" />
              <div className="h-9 w-48 rounded-md bg-gray-200 dark:bg-white/8" />
            </div>
          </div>

          <div className="space-y-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex min-h-[4.5rem] items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/5 dark:bg-white/[0.03]"
              >
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-28 rounded-md bg-gray-200 dark:bg-white/8" />
                  <div className="h-3 w-20 rounded-md bg-gray-100 dark:bg-white/5" />
                </div>
                <div className="h-5 w-12 rounded-md bg-gray-200 dark:bg-white/8" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}


export default function Detail() {
  const { id } = useParams({ strict: false });
  const parseId = parseInt(id || '', 10);
  const { loading: loadingBook, detailBook } = useBookStore({ detailBookId: parseId });

  useEffect(() => {
    if (detailBook && !loadingBook) {
      setMetaTags({ ...bookSeo(detailBook), url: window.location.href });
    }
  }, [detailBook, loadingBook]);

  return (
    <GuestLayout>
      {loadingBook ? (
        <DetailSkeleton />
      ) : (
        <DetailComponent book={detailBook} />
      )}
    </GuestLayout>
  );
}
