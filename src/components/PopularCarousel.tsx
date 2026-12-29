import { imgSize } from "@/lib/img";
import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DETAIL_PAGE } from "@/routes/constants";
import usePopularStore from "@/store/usePopularStore";
import type { IBook } from "@/types/core.types";
import noImage from "@/placeholder.gif";
import { slugify } from "@/utils/format";
import { toPlainText } from "@/lib/seo";

/* ── Skeleton ── */
const HeroSkeleton = () => (
  <div>
    <div className="mb-5 flex items-end gap-3">
      <div className="h-7 w-28 rounded-md bg-gray-200 dark:bg-white/8" />
      <div className="mb-2 h-px flex-1 bg-gray-200 dark:bg-white/10" />
    </div>
    <div className="relative h-[220px] w-full animate-pulse overflow-hidden rounded-lg bg-gray-200 p-3 sm:h-[300px] sm:p-6 dark:bg-gray-900">
      <div className="flex h-full items-center gap-3 sm:gap-6">
        <div className="h-[170px] w-[113px] shrink-0 rounded-md bg-gray-300 sm:h-[252px] sm:w-[168px] dark:bg-white/10" />
        <div className="flex-1 space-y-3">
          <div className="h-8 w-16 rounded-md bg-gray-300 dark:bg-white/10" />
          <div className="h-5 w-48 max-w-[70%] rounded-md bg-gray-300 dark:bg-white/10" />
          <div className="h-3 w-32 rounded-md bg-gray-300 dark:bg-white/10" />
          <div className="mt-4 h-9 w-24 rounded-md bg-gray-300 dark:bg-white/10" />
        </div>
      </div>
    </div>
  </div>
);

/* ── Main component ── */
export default function PopularCarousel() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const { popularBooks, loading } = usePopularStore(10);
  const books: (IBook & { likeCount?: number })[] = popularBooks;

  if (loading) return <HeroSkeleton />;
  if (books.length === 0) return null;

  const arrow =
    "grid h-9 w-9 shrink-0 place-items-center rounded-md border border-gray-200 hover:bg-gray-100 dark:border-white/15 dark:hover:bg-white/10";

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold">Terpopuler</h2>
      <Swiper
        modules={[Autoplay]}
        autoplay={{ delay: 6000, pauseOnMouseEnter: true }}
        loop={books.length > 1}
        onSwiper={(sw) => {
          swiperRef.current = sw;
        }}
        onSlideChange={(sw) => setActiveIdx(sw.realIndex)}
        className="w-full overflow-hidden rounded-lg"
      >
        {books.map((book, i) => (
          <SwiperSlide key={book.id}>
            <Link
              to={DETAIL_PAGE}
              params={{ id: `${book.id}` }}
              search={{ title: slugify(book.judul) }}
              className="relative flex h-[220px] items-center gap-3 overflow-hidden bg-gray-950 p-3 sm:h-[300px] sm:gap-6 sm:p-6"
            >
              <img
                src={imgSize(book.cover, 640) || noImage}
                fetchPriority={book.id === books[0].id ? "high" : "low"}
                loading={book.id === books[0].id ? "eager" : "lazy"}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-25 transition-transform duration-300 group-hover:scale-105 dark:opacity-30"
              />
              <img
                src={imgSize(book.cover, 640) || noImage}
                fetchPriority={book.id === books[0].id ? "high" : "low"}
                loading={book.id === books[0].id ? "eager" : "lazy"}
                alt={book.judul}
                className="relative h-[170px] w-[113px] shrink-0 rounded-md object-cover sm:h-[252px] sm:w-[168px]"
                onError={(event) => {
                  event.currentTarget.src = noImage;
                }}
              />
              <div className="relative min-w-0 flex-1 pr-1 text-white">
                <p className="text-2xl font-black leading-none sm:text-5xl">
                  #{i + 1}
                </p>
                <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug sm:text-2xl">
                  {book.judul}
                </h3>
                <p className="mt-1 line-clamp-1 text-[11px] leading-4 text-white/70 sm:text-sm">
                  {[
                    book.type,
                    book.status,
                    `${book.chapters?.length ?? 0} chapter`,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {book.synopsis && (
                  <p className="mt-3 hidden max-w-xl text-sm leading-relaxed text-white/80 sm:line-clamp-3">
                    {toPlainText(book.synopsis)}
                  </p>
                )}
                <span className="mt-3 inline-block rounded-md bg-white px-3 py-2 text-xs font-semibold text-gray-900 sm:mt-4 sm:px-4 sm:text-sm">
                  Lihat buku
                </span>
              </div>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>

      {books.length > 1 && (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            aria-label="Sebelumnya"
            className={arrow}
            onClick={() => swiperRef.current?.slidePrev()}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex flex-1 gap-1">
            {books.map((book, i) => (
              <button
                key={book.id}
                type="button"
                aria-label={`Peringkat ${i + 1}: ${book.judul}`}
                onClick={() => swiperRef.current?.slideToLoop(i)}
                className="flex-1 py-3"
              >
                <span
                  className={`block h-1 rounded-full ${i === activeIdx ? "bg-red-500" : "bg-gray-200 dark:bg-white/15"}`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Berikutnya"
            className={arrow}
            onClick={() => swiperRef.current?.slideNext()}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
