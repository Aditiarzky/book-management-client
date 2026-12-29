import { imgSize } from "@/lib/img";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode } from "swiper/modules";
import "swiper/css";
import type { IBook, IMeta } from "../types/core.types";
import { DETAIL_PAGE } from "../routes/constants";
import { Loader, ChevronRight } from "lucide-react";
import { EmptyState } from "@/pages/home/Component";
import { slugify } from "@/utils/format";

/* ─────────────────────────────────────────────
   SKELETON
───────────────────────────────────────────── */
const BookSkeleton = () => (
  <div className="w-36 shrink-0 animate-pulse">
    <div className="mb-2 h-52 w-36 rounded-lg bg-gray-200 dark:bg-white/8" />
    <div className="mb-1.5 h-3.5 w-32 rounded-md bg-gray-200 dark:bg-white/8" />
    <div className="h-3 w-16 rounded-md bg-gray-100 dark:bg-white/5" />
  </div>
);

/* ─────────────────────────────────────────────
   BOOK CARD
───────────────────────────────────────────── */
const BookCard = ({ book, index }: { book: IBook; index: number }) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.42,
        delay: reduceMotion ? 0 : Math.min(index * 0.055, 0.55),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        to={DETAIL_PAGE}
        params={{ id: `${book.id}` }}
        search={{ title: slugify(book.judul) }}
        className="block group shrink-0 w-36"
      >
        <div className="relative h-52 w-36 rounded-2xl overflow-hidden mb-2">
      {/* Cover image */}
      <img
        loading="lazy"
        src={imgSize(book.cover, 320) || "/placeholder-cover.jpg"}
        alt={book.judul}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {/* Status dot */}
      {book.status && (
        <span
          className={`absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-white/30 ${
            book.status.toLowerCase() === "ongoing"
              ? "bg-emerald-400"
              : book.status.toLowerCase() === "completed"
                ? "bg-blue-400"
                : book.status.toLowerCase() === "hiatus"
                  ? "bg-amber-400"
                  : "bg-gray-400"
          }`}
          title={book.status}
        />
      )}

        </div>
        <p className="line-clamp-2 text-sm font-semibold leading-snug">{book.judul}</p>
        {book.type && <p className="text-xs text-gray-500">{book.type}</p>}
      </Link>
    </motion.div>
  );
};

/* ─────────────────────────────────────────────
   LOAD MORE SLIDE
───────────────────────────────────────────── */
const LoadMoreSlide = ({
  onClick,
  loading,
}: {
  onClick: () => void;
  loading: boolean;
}) => (
  <button
    onClick={onClick}
    disabled={loading}
    className="flex flex-col items-center justify-center gap-2 h-52 w-28 rounded-2xl border-2 border-dashed border-gray-200 dark:border-white/10 text-gray-400 dark:text-white/25 hover:border-gray-300 dark:hover:border-white/20 hover:text-gray-500 dark:hover:text-white/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {loading ? (
      <Loader className="h-5 w-5 animate-spin" />
    ) : (
      <>
        <ChevronRight className="h-5 w-5" />
        <span className="text-xs font-medium">
          Lihat
          <br />
          lainnya
        </span>
      </>
    )}
  </button>
);

/* ─────────────────────────────────────────────
   KONTEN CARD
───────────────────────────────────────────── */
export const KontenCard = ({
  books,
  meta,
  loading,
  loadMoreBooks,
  isLoadingNextPage,
}: {
  meta?: IMeta;
  loadMoreBooks: () => Promise<void>;
  isLoadingNextPage: boolean;
  books: IBook[];
  loading: boolean;
}) => {
  const safeMeta = meta || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const hasMore = safeMeta.page < safeMeta.totalPages;

  if (loading) {
    return (
      <div className="w-full overflow-hidden">
        <div className="flex gap-3 pb-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <BookSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!books || books.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Buku"
        description="Belum ada buku yang tersedia."
        onRefresh={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="w-full">
      <Swiper
        modules={[FreeMode]}
        spaceBetween={12}
        slidesPerView="auto"
        freeMode={{ enabled: true, momentum: true, momentumRatio: 0.6 }}
        grabCursor
        className="w-full"
      >
        {books.map((book, index) => (
          <SwiperSlide key={book.id} style={{ width: "auto" }}>
            <BookCard book={book} index={index} />
          </SwiperSlide>
        ))}

        {hasMore && (
          <SwiperSlide style={{ width: "auto" }}>
            <div className="flex items-start pt-0">
              <LoadMoreSlide
                onClick={loadMoreBooks}
                loading={isLoadingNextPage}
              />
            </div>
          </SwiperSlide>
        )}
      </Swiper>
    </div>
  );
};
