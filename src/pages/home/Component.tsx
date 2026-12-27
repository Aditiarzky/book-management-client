import { ContinueReading } from "@/components/Reading";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  RefreshCw,
  Loader,
  ChevronDown,
} from "lucide-react";
import type { IChapter } from "../../types/core.types";
import { KontenCard } from "../../components/Card";
import useChapterStore from "../../store/useChapterStore";
import useBookStore from "../../store/useBookStore";
import useGenreStore from "../../store/useGenreStore";
import NewCh from "../../components/NewCh";
import PopularCarousel from "../../components/PopularCarousel";
import { useVisitCounts } from "../../hooks/useVisitCounts";

/* ─────────────────────────────────────────────
   SKELETON
───────────────────────────────────────────── */
const ChapterCardSkeleton = () => (
  <div className="flex animate-pulse gap-3 rounded-lg border border-gray-200/80 bg-white p-3 dark:border-white/10 dark:bg-white/[0.03]">
    <div className="h-28 w-20 shrink-0 rounded-md bg-gray-200 sm:h-32 sm:w-24 dark:bg-white/8" />
    <div className="flex flex-1 flex-col justify-between py-1">
      <div className="space-y-2">
        <div className="h-3 w-14 rounded-md bg-gray-200 dark:bg-white/8" />
        <div className="h-4 w-full rounded-md bg-gray-300 dark:bg-white/10" />
        <div className="h-3 w-3/4 rounded-md bg-gray-100 dark:bg-white/5" />
      </div>
      <div className="h-3 w-20 rounded-md bg-gray-100 dark:bg-white/5" />
    </div>
  </div>
);

/* ─────────────────────────────────────────────
   EMPTY STATE
───────────────────────────────────────────── */
export const EmptyState = ({
  title,
  description,
  icon: Icon = AlertCircle,
  onRefresh,
}: {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  onRefresh?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center py-14 text-center">
    <h2 className="text-xl font-semibold mb-4">{title}</h2>
    <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
      <Icon className="h-6 w-6 text-gray-400 dark:text-white/20" />
    </div>
    <p className="text-gray-500 dark:text-white/30 text-sm mb-4 max-w-xs">
      {description}
    </p>
    {onRefresh && (
      <button
        onClick={onRefresh}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-white/40 text-sm transition-all"
      >
        <RefreshCw className="h-3.5 w-3.5" /> Refresh
      </button>
    )}
  </div>
);

/* ─────────────────────────────────────────────
   GENRE FILTER
───────────────────────────────────────────── */
const GenreFilter = ({
  genres,
  selected,
  onSelect,
}: {
  genres: { id: number; nama: string }[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}) => (
  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
    <button
      onClick={() => onSelect(null)}
      className={`shrink-0 px-3 py-1 rounded-xl text-xs font-medium transition-all ${
        selected === null
          ? "bg-gray-800 dark:bg-white text-white dark:text-gray-900"
          : "bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40 hover:bg-gray-200 dark:hover:bg-white/10"
      }`}
    >
      Semua
    </button>
    {genres.map((g) => (
      <button
        key={g.id}
        onClick={() => onSelect(g.id === selected ? null : g.id)}
        className={`shrink-0 px-3 py-1 rounded-xl text-xs font-medium transition-all ${
          selected === g.id
            ? "bg-gray-800 dark:bg-white text-white dark:text-gray-900"
            : "bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/40 hover:bg-gray-200 dark:hover:bg-white/10"
        }`}
      >
        {g.nama}
      </button>
    ))}
  </div>
);

// /* ─────────────────────────────────────────────
//    FACEBOOK EMBED (POSTINGAN TERBARU)
// ───────────────────────────────────────────── */
// const FB_PAGES = [
//   {
//     name: "Riztranslation",
//     handle: "@riztranslation",
//     slug: "riztranslation",
//   },
//   {
//     name: "Riztranslation (Backup)",
//     handle: "@riztranslations",
//     slug: "riztranslations",
//   },
// ];

// const getFbPageUrl = (slug: string) =>
//   ["https:/", "facebook.com", slug].join("/");

// const getFbEmbedUrl = (slug: string, width: number) => {
//   const safeWidth = Math.min(500, Math.max(250, Math.round(width)));
//   const params = new URLSearchParams({
//     href: getFbPageUrl(slug),
//     tabs: "timeline",
//     width: String(safeWidth),
//     height: "360",
//     small_header: "true",
//     adapt_container_width: "true",
//     hide_cover: "true",
//     show_facepile: "false",
//   });

//   const base = ["https:/", "facebook.com", "plugins", "page.php"].join("/");
//   return base + "?" + params.toString();
// };

// const FbCard = ({ page }: { page: (typeof FB_PAGES)[number] }) => {
//   const boxRef = useRef<HTMLDivElement>(null);
//   const [boxWidth, setBoxWidth] = useState(340);
//   const [isReady, setIsReady] = useState(false);

//   useEffect(() => {
//     const el = boxRef.current;
//     if (!el) return;

//     const updateWidth = () => {
//       const next = Math.floor(el.clientWidth);
//       if (next > 0) setBoxWidth(next);
//     };

//     updateWidth();
//     const ro = new ResizeObserver(updateWidth);
//     ro.observe(el);
//     return () => ro.disconnect();
//   }, []);

//   const pageUrl = getFbPageUrl(page.slug);

//   return (
//     <div className="flex w-full max-w-[340px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white bg-clip-padding shadow-sm dark:border-gray-800 dark:bg-gray-900">
//       {/* Header Kartu & Tombol Fallback */}
//       <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/80 px-3.5 py-2.5 dark:border-gray-800 dark:bg-gray-900">
//         <div className="min-w-0">
//           <p className="truncate text-xs font-semibold text-gray-800 dark:text-gray-100">
//             {page.name}
//           </p>
//           <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">
//             {page.handle}
//           </p>
//         </div>
//         <a
//           href={pageUrl}
//           target="_blank"
//           rel="noopener noreferrer"
//           className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-blue-700"
//         >
//           Lihat Semua
//           <ExternalLink className="h-3 w-3" />
//         </a>
//       </div>

//       {/* Area Iframe Ringkas + Sudut Bawah Rounded */}
//       <div
//         ref={boxRef}
//         className="relative h-[360px] w-full overflow-hidden rounded-b-2xl bg-gray-100 dark:bg-gray-950"
//       >
//         {!isReady && (
//           <div className="absolute inset-0 flex animate-pulse flex-col justify-between p-4">
//             <div className="flex items-center gap-2.5">
//               <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-800" />
//               <div className="space-y-1.5">
//                 <div className="h-2.5 w-28 rounded bg-gray-200 dark:bg-gray-800" />
//                 <div className="h-2 w-16 rounded bg-gray-200 dark:bg-gray-800" />
//               </div>
//             </div>
//             <div className="space-y-2">
//               <div className="h-2.5 w-full rounded bg-gray-200 dark:bg-gray-800" />
//               <div className="h-2.5 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />
//               <div className="h-32 w-full rounded-xl bg-gray-200 dark:bg-gray-800" />
//             </div>
//             <div className="h-2.5 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
//           </div>
//         )}

//         <iframe
//           key={boxWidth}
//           title={`Postingan Terbaru ${page.name}`}
//           src={getFbEmbedUrl(page.slug, boxWidth)}
//           width={boxWidth}
//           height="360"
//           loading="lazy"
//           onLoad={() => setIsReady(true)}
//           className={`block h-full w-full rounded-b-2xl border-0 transition-opacity duration-300 ${
//             isReady ? "opacity-100" : "opacity-0"
//           }`}
//           scrolling="yes"
//           allowFullScreen
//           allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
//         />
//       </div>
//     </div>
//   );
// };

// const FbPage = () => (
//   <div className="grid grid-cols-1 justify-items-center gap-5 md:grid-cols-2 md:justify-items-stretch lg:mx-auto lg:max-w-3xl">
//     {FB_PAGES.map((page) => (
//       <FbCard key={page.slug} page={page} />
//     ))}
//   </div>
// );

/* ─────────────────────────────────────────────
   CHAPTER CORNER
───────────────────────────────────────────── */
export const ChCorner = ({
  chapters,
  loading,
}: {
  chapters: IChapter[];
  loading: boolean;
}) => {
  const reduceMotion = useReducedMotion();
  const {
    meta,
    isLoadingNextPage,
    loadMoreLatestChapters: loadMoreChapters,
  } = useChapterStore();
  const safeMeta = meta || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const chapterIds = chapters.map((c) => c.id);
  const visitCounts = useVisitCounts("chapter", chapterIds);

  return (
    <div className="w-full">
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <ChapterCardSkeleton key={i} />
          ))}
        </div>
      ) : chapters.length === 0 ? (
        <EmptyState
          title="Belum Ada Chapter"
          description="Belum ada chapter terbaru. Coba refresh halaman."
          onRefresh={() => window.location.reload()}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {chapters.map((chapter, index) => (
              <motion.div
                key={chapter.id}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.38,
                  delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.5),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <NewCh
                  judul={chapter.book.judul}
                  chapter={chapter.chapter}
                  thumbnail={chapter.thumbnail}
                  cover={chapter.book.cover}
                  created_at={chapter.created_at}
                  volume={chapter.volume}
                  nama={chapter.nama}
                  id={chapter.id}
                  tipe={chapter.book.type}
                  bookId={chapter.bookId}
                  visitCount={visitCounts[chapter.id] ?? 0}
                  visitCountLoading={visitCounts.isLoading}
                />
              </motion.div>
            ))}
            {isLoadingNextPage &&
              Array.from({ length: 3 }).map((_, i) => (
                <ChapterCardSkeleton key={`next-${i}`} />
              ))}
          </div>

          {safeMeta.page < safeMeta.totalPages && (
            <div className="flex justify-center mt-6">
              <button
                onClick={loadMoreChapters}
                disabled={isLoadingNextPage}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/8 text-gray-600 dark:text-white/50 text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoadingNextPage ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin" /> Memuat...
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" /> Muat Lebih Banyak
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   SECTION HEADER
───────────────────────────────────────────── */
const SectionHeader = ({ title }: { title: string }) => (
  <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/80">
    {title}
  </h2>
);

/* ─────────────────────────────────────────────
   HOME
───────────────────────────────────────────── */
export default function HomeComponent() {
  const { latestChapters: chapters, loading: loadingCh } = useChapterStore();
  const {
    books,
    loading: loadingBook,
    isLoadingNextPage,
    meta,
    loadMoreBooks,
    searchBook,
    searchResults,
    isLoadingNextSearch,
    searchMeta,
    loadMoreSearch,
  } = useBookStore();
  const { genres } = useGenreStore();
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);

  const handleGenreSelect = (id: number | null) => {
    setSelectedGenre(id);
    searchBook("", 1, 20, "", id ? [id] : [], false);
  };

  const displayBooks = selectedGenre !== null ? searchResults : books;
  const displayMeta = selectedGenre !== null ? searchMeta : meta;
  const displayLoadMore =
    selectedGenre !== null ? loadMoreSearch : loadMoreBooks;
  const displayLoadingNext =
    selectedGenre !== null ? isLoadingNextSearch : isLoadingNextPage;

  return (
    <main className="w-full max-w-6xl mx-auto px-4 py-4 space-y-8">
      <ContinueReading />

      {/* ── 1. Popular books hero carousel ── */}
      <section>
        <PopularCarousel />
      </section>

      {/* ── 2. Book shelf with genre filter ── */}
      <section>
        <SectionHeader title="Semua Buku" />
        {genres.length > 0 && (
          <div className="mb-3">
            <GenreFilter
              genres={genres}
              selected={selectedGenre}
              onSelect={handleGenreSelect}
            />
          </div>
        )}
        <KontenCard
          loadMoreBooks={displayLoadMore}
          loading={loadingBook}
          books={displayBooks}
          isLoadingNextPage={displayLoadingNext}
          meta={displayMeta}
        />
      </section>

      {/* ── 3. Latest chapters ── */}
      <section>
        <SectionHeader title="Chapter Terbaru" />
        <ChCorner loading={loadingCh} chapters={chapters || []} />
      </section>
    </main>
  );
}
