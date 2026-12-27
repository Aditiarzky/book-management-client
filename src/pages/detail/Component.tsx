import { StartReading } from "@/components/Reading";
import { Ch } from "@/components/NewCh";
import MoreLikeThis from "@/components/MoreLikeThis";
import type { IBook } from "@/types/core.types";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import SupabaseCommentEmbed from "@/components/SupabaseCommentEmbed";
import LikeButton from "@/components/LikeButton";
import { useVisitCounter, useVisitCounts } from "@/hooks/useVisitCounts";
import {
  AlertCircle,
  RefreshCw,
  BookOpen,
  Users,
  Palette,
  Tag,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Info,
  List,
  Search,
  Eye,
  LayoutGrid,
  Rows3,
  X,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { SEARCH_PAGE, VIEW_PAGE } from "@/routes/constants";
import noImage from "@/placeholder.gif";
import { formatVisitCount } from "@/lib/format";
import { getSmartDate } from "@/utils/format";

interface DetailInterface {
  book: IBook | null;
}

const EmptyState = ({
  title,
  description,
  actionLabel = "Refresh",
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] px-6 py-14 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-white/5">
      <AlertCircle className="h-5 w-5 text-gray-400 dark:text-white/30" />
    </div>
    <h2 className="mb-1 text-sm font-semibold text-gray-700 dark:text-white/80">
      {title}
    </h2>
    <p className="mb-5 max-w-xs text-xs leading-relaxed text-gray-500 dark:text-white/40">
      {description}
    </p>
    {onAction && (
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2 text-xs font-medium text-white transition-all hover:bg-gray-800 active:scale-95 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        {actionLabel}
      </button>
    )}
  </div>
);

const StatusBadge = ({ status }: { status?: string }) => {
  const map: Record<string, { badge: string; dot: string }> = {
    ongoing: {
      badge:
        "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/20",
      dot: "bg-emerald-500",
    },
    completed: {
      badge:
        "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-400 dark:ring-blue-500/20",
      dot: "bg-blue-500",
    },
    hiatus: {
      badge:
        "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/20",
      dot: "bg-amber-500",
    },
    dropped: {
      badge:
        "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-500/20",
      dot: "bg-red-500",
    },
  };
  const key = (status || "").toLowerCase();
  const style = map[key] || {
    badge:
      "bg-gray-100 text-gray-600 ring-gray-500/15 dark:bg-white/8 dark:text-white/50 dark:ring-white/10",
    dot: "bg-gray-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status || "Unknown"}
    </span>
  );
};

const SearchPill = ({
  children,
  title,
  search,
  className = "",
}: {
  children: string;
  title: string;
  search: {
    query: string | undefined;
    creator: string | undefined;
    genre: number | undefined;
  };
  className?: string;
}) => (
  <Link
    to={SEARCH_PAGE}
    search={search}
    title={title}
    className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border border-gray-200/80 bg-gray-100/80 px-2.5 py-1 text-xs font-medium text-gray-700 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 dark:border-white/10 dark:bg-white/5 dark:text-white/70 dark:hover:border-blue-500/40 dark:hover:bg-blue-500/15 dark:hover:text-blue-300 ${className}`}
  >
    <Search className="h-3 w-3 shrink-0 opacity-60" />
    <span className="truncate">{children}</span>
  </Link>
);

const ChapterList = ({ book }: { book: IBook }) => {
  const reduceMotion = useReducedMotion();
  const listTopRef = useRef<HTMLDivElement>(null);

  const [sortOrder, setSortOrder] = useState<"ascending" | "descending">(() => {
    if (typeof window === "undefined") return "ascending";
    return (
      (localStorage.getItem("sortOrder") as "ascending" | "descending") ||
      "ascending"
    );
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "list">(() => {
    if (typeof window === "undefined") return "list";
    return (localStorage.getItem("viewMode") as "card" | "list") || "list";
  });
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 12;

  const handleSort = (v: "ascending" | "descending") => {
    setSortOrder(v);
    setCurrentPage(1);
    localStorage.setItem("sortOrder", v);
  };

  const handleViewMode = (v: "card" | "list") => {
    setViewMode(v);
    localStorage.setItem("viewMode", v);
  };

  const sorted = useMemo(() => {
    return [...(book.chapters || [])].sort((a, b) => {
      const va = a.volume ?? 0;
      const vb = b.volume ?? 0;
      if (sortOrder === "ascending") {
        return va !== vb ? va - vb : a.chapter - b.chapter;
      }
      return va !== vb ? vb - va : b.chapter - a.chapter;
    });
  }, [book.chapters, sortOrder]);

  const chapterIds = useMemo(() => sorted.map((ch) => ch.id), [sorted]);
  const chapterVisitCounts = useVisitCounts("chapter", chapterIds);

  const filtered = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    if (!keyword) return sorted;

    return sorted.filter((chapter) => {
      const chapterLabel = `chapter ${chapter.chapter}`.toLowerCase();
      const volumeLabel = chapter.volume
        ? `vol ${chapter.volume}`.toLowerCase()
        : "";
      const titleLabel = (chapter.nama ?? "").toLowerCase();
      return (
        chapterLabel.includes(keyword) ||
        volumeLabel.includes(keyword) ||
        titleLabel.includes(keyword)
      );
    });
  }, [searchQuery, sorted]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * perPage, currentPage * perPage),
    [filtered, currentPage],
  );

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages));
  }, [totalPages]);

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    listTopRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  if (!sorted.length) {
    return (
      <EmptyState
        title="Belum Ada Chapter"
        description="Chapter akan segera hadir. Pantau terus!"
        onAction={() => window.location.reload()}
      />
    );
  }

  return (
    <div ref={listTopRef} className="scroll-mt-6">
      {/* Unified Filter, Sort & View Toolbar */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200/80 bg-gray-50/70 p-3 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Input with Clear Button */}
          <div className="relative flex-1 sm:max-w-xs group">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-blue-500 dark:text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari chapter, vol, atau judul..."
              aria-label="Cari chapter"
              className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-8 text-xs text-gray-800 outline-none transition-all placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 dark:border-white/10 dark:bg-white/5 dark:text-white/85 dark:placeholder:text-white/30 dark:focus:border-blue-500/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-white/40 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Sort & View Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="inline-flex items-center gap-0.5 rounded-xl border border-gray-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
              {(["ascending", "descending"] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => handleSort(o)}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                    sortOrder === o
                      ? "bg-gray-900 text-white shadow-sm dark:bg-white/15 dark:text-white"
                      : "text-gray-500 hover:text-gray-800 dark:text-white/40 dark:hover:text-white"
                  }`}
                >
                  <ArrowUpDown
                    className={`h-3 w-3 transition-transform duration-300 ${
                      sortOrder === o ? "rotate-180" : ""
                    }`}
                  />
                  {o === "ascending" ? "Terlama" : "Terbaru"}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-xl border border-gray-200 bg-white p-0.5 dark:border-white/10 dark:bg-white/5">
              {[
                { id: "list", icon: Rows3, label: "List" },
                { id: "card", icon: LayoutGrid, label: "Card" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleViewMode(mode.id as "card" | "list")}
                  aria-label={`Tampilan ${mode.label}`}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all ${
                    viewMode === mode.id
                      ? "bg-gray-900 text-white shadow-sm dark:bg-white/15 dark:text-white"
                      : "text-gray-500 hover:text-gray-800 dark:text-white/40 dark:hover:text-white"
                  }`}
                >
                  <mode.icon className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">{mode.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Status Info Line */}
        <div className="flex items-center justify-between px-1 text-[11px] text-gray-500 dark:text-white/40">
          <span>
            Menampilkan{" "}
            <strong className="font-semibold text-gray-700 dark:text-white/70">
              {filtered.length}
            </strong>{" "}
            dari {sorted.length} chapter
          </span>
          {totalPages > 1 && (
            <span>
              Hal {currentPage} dari {totalPages}
            </span>
          )}
        </div>
      </div>

      {/* Empty Search Result */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Chapter Tidak Ditemukan"
          description={`Tidak ada chapter yang cocok dengan kata kunci "${searchQuery}".`}
          actionLabel="Reset Pencarian"
          onAction={() => {
            setSearchQuery("");
            setCurrentPage(1);
          }}
        />
      ) : (
        <div
          className={
            viewMode === "card"
              ? "flex flex-wrap justify-center gap-3"
              : "space-y-2.5"
          }
        >
          {paginated.map((chapter, index) => {
            const item =
              viewMode === "card" ? (
                <Ch
                  key={chapter.id}
                  type={1}
                  chapter={chapter.chapter}
                  thumbnail={chapter.thumbnail}
                  created_at={chapter.created_at}
                  volume={chapter.volume}
                  id={chapter.id}
                  bookId={chapter.bookId}
                  nama={chapter.nama}
                  visitCount={chapterVisitCounts[chapter.id] ?? 0}
                  visitCountLoading={chapterVisitCounts.isLoading}
                />
              ) : (
                <Link
                  key={chapter.id}
                  to={VIEW_PAGE}
                  params={{
                    bookId: chapter.bookId.toString(),
                    id: chapter.id.toString(),
                  }}
                  className="group relative flex min-h-[4.5rem] items-center justify-between gap-3 overflow-hidden rounded-xl border border-gray-200 bg-white bg-clip-padding px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700"
                  style={{
                    backgroundImage: `url('${chapter.thumbnail || noImage}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  {/* Improved Gradient Overlay for Higher Text Contrast */}
                  <div className="absolute inset-0 z-0 bg-gradient-to-r from-white via-white/90 to-white/20 transition-opacity duration-200 group-hover:via-white/85 dark:from-gray-950 dark:via-gray-950/90 dark:to-gray-950/35" />

                  <div className="relative z-10 min-w-0 flex-1 transition-transform duration-200 group-hover:translate-x-0.5">
                    <div className="flex items-center gap-2">
                      {chapter.volume ? (
                        <span className="shrink-0 rounded bg-gray-900/5 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 dark:bg-white/10 dark:text-white/70">
                          Vol {chapter.volume}
                        </span>
                      ) : null}
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-white/90">
                        Chapter {chapter.chapter}
                      </p>
                    </div>

                    {chapter.nama && (
                      <p className="mt-0.5 truncate text-xs text-gray-600 dark:text-white/55">
                        {chapter.nama}
                      </p>
                    )}

                    {/* Metadata Row: Tanggal + View Count */}
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-white/45">
                      <span>{getSmartDate(chapter.created_at)}</span>
                      <span aria-hidden="true">•</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Eye className="h-3 w-3" />
                        {chapterVisitCounts.isLoading ? (
                          <span className="h-2.5 w-8 animate-pulse rounded-md bg-gray-200 dark:bg-white/8" />
                        ) : (
                          formatVisitCount(chapterVisitCounts[chapter.id] ?? 0)
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Sisi kanan bersih hanya untuk indikator klik */}
                  <ChevronRight className="relative z-10 h-4 w-4 shrink-0 text-gray-600 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-white/80" />
                </Link>
              );

            return (
              <motion.div
                key={chapter.id}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.38,
                  delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.5),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={viewMode === "list" ? "w-full" : undefined}
              >
                {item}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination (only shown when > 1 page) */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-all hover:bg-gray-50 active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:border-white/10 dark:bg-white/5 dark:text-white/80 dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>

          <span className="min-w-[5.5rem] text-center text-xs font-semibold tabular-nums text-gray-500 dark:text-white/45">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-all hover:bg-gray-50 active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:border-white/10 dark:bg-white/5 dark:text-white/80 dark:hover:bg-white/10"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

const InfoTab = ({ book }: { book: IBook }) => {
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const synopsis = book.synopsis || "";
  const isLong = synopsis.length > 300;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-50/70 dark:border-white/10 dark:bg-white/[0.02]">
        {[
          { icon: BookOpen, label: "Alt Title", value: book.alt_judul },
          { icon: Users, label: "Author", value: book.author },
          { icon: Palette, label: "Artist", value: book.artist },
        ].map(({ icon: Icon, label, value }, i, arr) => (
          <div
            key={label}
            className={`flex items-start gap-4 px-5 py-3.5 ${
              i < arr.length - 1
                ? "border-b border-gray-200/70 dark:border-white/5"
                : ""
            }`}
          >
            <div className="mt-0.5 flex w-24 shrink-0 items-center gap-2">
              <Icon className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-white/30" />
              <span className="text-xs font-medium text-gray-500 dark:text-white/40">
                {label}
              </span>
            </div>
            <div className="flex-1 break-words text-sm text-gray-800 dark:text-white/80">
              {(label === "Author" || label === "Artist") && value ? (
                <SearchPill
                  search={{
                    query: undefined,
                    creator: value,
                    genre: undefined,
                  }}
                  title={`Cari buku dengan ${label} ${value}`}
                >
                  {value}
                </SearchPill>
              ) : (
                value || "—"
              )}
            </div>
          </div>
        ))}

        <div className="flex items-start gap-4 border-t border-gray-200/70 px-5 py-3.5 dark:border-white/5">
          <div className="mt-0.5 flex w-24 shrink-0 items-center gap-2">
            <Tag className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-white/30" />
            <span className="text-xs font-medium text-gray-500 dark:text-white/40">
              Genre
            </span>
          </div>
          <div className="flex flex-1 flex-wrap gap-1.5">
            {(book.genres || []).length > 0 ? (
              book.genres.map((g) => (
                <SearchPill
                  key={g.id ?? g.nama}
                  search={{ query: undefined, creator: undefined, genre: g.id }}
                  title={`Cari buku genre ${g.nama}`}
                >
                  {g.nama}
                </SearchPill>
              ))
            ) : (
              <span className="text-sm text-gray-400 dark:text-white/30">
                —
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-white/10 dark:bg-white/[0.02]">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-white/50">
          Sinopsis
        </h3>
        <div className="relative">
          <div
            className={`overflow-hidden text-sm leading-relaxed text-gray-700 transition-all duration-300 dark:text-white/65 ${
              !synopsisExpanded && isLong ? "max-h-28" : "max-h-[2000px]"
            }`}
            dangerouslySetInnerHTML={{
              __html: synopsis || "Sinopsis belum tersedia.",
            }}
          />
          {!synopsisExpanded && isLong && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white to-transparent dark:from-gray-950" />
          )}
        </div>
        {isLong && (
          <button
            type="button"
            onClick={() => setSynopsisExpanded((e) => !e)}
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-red-500 transition-opacity hover:opacity-80 dark:text-red-400"
          >
            {synopsisExpanded ? "Sembunyikan" : "Baca selengkapnya"}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                synopsisExpanded ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>
    </div>
  );
};

function NavDetail({
  book,
  tab,
  onTabChange,
}: {
  book: IBook | null;
  tab: "chapters" | "info";
  onTabChange: (tab: "chapters" | "info") => void;
}) {
  const chapterCount = book?.chapters?.length ?? 0;

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Navigasi detail buku"
        className="mb-6 border-b border-gray-200 dark:border-white/10"
      >
        <div className="flex items-center justify-center sm:justify-start">
          {(
            [
              {
                key: "chapters",
                label: "Chapter",
                icon: List,
                count: chapterCount,
              },
              { key: "info", label: "Informasi", icon: Info },
            ] as const
          ).map(({ key, label, icon: Icon, ...rest }) => {
            const isActive = tab === key;
            const count = "count" in rest ? rest.count : undefined;

            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(key)}
                className={`relative flex min-w-32 items-center justify-center gap-2 px-5 py-3 text-sm font-semibold transition-colors ${
                  isActive
                    ? "text-gray-950 dark:text-white"
                    : "text-gray-400 hover:text-gray-700 dark:text-white/40 dark:hover:text-white/80"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {typeof count === "number" && count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      isActive
                        ? "bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400"
                        : "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-white/50"
                    }`}
                  >
                    {count}
                  </span>
                )}
                {isActive && (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-red-500" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "chapters" && book && (
        <div className="mb-5">
          <StartReading
            bookId={book.id}
            cover={book.cover}
            chapters={book.chapters}
          />
        </div>
      )}

      {tab === "chapters" &&
        (book ? (
          <ChapterList book={book} />
        ) : (
          <EmptyState
            title="No Book Data"
            description="Data buku tidak ditemukan."
            onAction={() => window.location.reload()}
          />
        ))}

      {tab === "info" &&
        (book ? (
          <InfoTab book={book} />
        ) : (
          <EmptyState
            title="No Book Info"
            description="Informasi buku tidak tersedia."
            onAction={() => window.location.reload()}
          />
        ))}
    </div>
  );
}

export default function DetailComponent({ book }: DetailInterface) {
  const [activeTab, setActiveTab] = useState<"chapters" | "info">("chapters");
  const navRef = useRef<HTMLDivElement>(null);

  const supabaseConfigured = Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY,
  );
  const commentSlug = book ? `${book.id}` : "unknown";
  const { count: bookVisitCount, isLoading: bookVisitLoading } = useVisitCounter(
    "book",
    book?.id,
    Boolean(book?.id),
  );

  const openInfoTab = () => {
    setActiveTab("info");
    navRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-dvh">
      <main className="mx-auto w-full max-w-3xl px-4">
        {/* ── Hero Section ── */}
        <section className="mb-4">
          {book ? (
            <>
              {/* Refined Ambient Backdrop Banner */}
              <div className="relative -mx-4 h-40 w-[calc(100%+2rem)] overflow-hidden sm:h-52 sm:rounded-b-3xl">
                {/* 1. Background Image: Blur diperhalus & opacity disesuaikan */}
                <img
                  src={book.cover || "/placeholder-cover.jpg"}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full scale-105 object-cover opacity-55 saturate-110 transition-all duration-500 dark:opacity-40"
                />

                {/* 2. Tint Halus (menggantikan bg-black/45 yang terlalu gelap & kontras) */}
                <div className="absolute inset-0 bg-white/25 dark:bg-gray-950/35" />

                {/* 3. Gradasi transisi lembut ke warna dasar halaman */}
                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/60 to-transparent dark:from-gray-950 dark:via-gray-950/65 dark:to-transparent" />
              </div>

              {/* Cover + Metadata (Centered on mobile, Side-by-side on desktop) */}
              <div className="relative z-10 -mt-24 flex flex-col items-center gap-5 sm:-mt-28 sm:flex-row sm:items-end sm:gap-6">
                <div className="relative shrink-0">
                  <img
                    src={book.cover || "/placeholder-cover.jpg"}
                    alt={book.judul || "Cover"}
                    className="h-44 w-32 rounded-xl object-cover shadow-2xl ring-4 ring-white sm:h-52 sm:w-36 dark:ring-gray-950"
                  />
                  {book.type && (
                    <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md ring-1 ring-white/15 dark:bg-gray-800">
                      {book.type}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:pb-1 sm:text-left">
                  <div className="mb-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <StatusBadge status={book.status || "unknown"} />
                  </div>

                  <h1 className="mb-2 text-xl font-bold leading-snug text-gray-900 sm:text-2xl dark:text-white">
                    {book.judul || "Unknown Title"}
                  </h1>

                  {/* Author & Artist */}
                  <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                    {book.author ? (
                      <SearchPill
                        search={{
                          query: undefined,
                          creator: book.author,
                          genre: undefined,
                        }}
                        title={`Cari buku dengan author ${book.author}`}
                      >
                        {book.author}
                      </SearchPill>
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-white/40">
                        Author tidak diketahui
                      </span>
                    )}
                    {book.artist && book.artist !== book.author && (
                      <SearchPill
                        search={{
                          query: undefined,
                          creator: book.artist,
                          genre: undefined,
                        }}
                        title={`Cari buku dengan artist ${book.artist}`}
                        className="opacity-85"
                      >
                        {`Art: ${book.artist}`}
                      </SearchPill>
                    )}
                  </div>

                  {/* Genres Preview */}
                  {(book.genres || []).length > 0 && (
                    <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                      {book.genres.slice(0, 3).map((g) => (
                        <SearchPill
                          key={g.id ?? g.nama}
                          search={{
                            query: undefined,
                            creator: undefined,
                            genre: g.id,
                          }}
                          title={`Cari buku genre ${g.nama}`}
                          className="text-[11px]"
                        >
                          {g.nama}
                        </SearchPill>
                      ))}
                      {book.genres.length > 3 && (
                        <button
                          type="button"
                          onClick={openInfoTab}
                          className="rounded-lg bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 dark:bg-white/8 dark:text-white/50 dark:hover:bg-white/15 dark:hover:text-white"
                        >
                          +{book.genres.length - 3} lainnya
                        </button>
                      )}
                    </div>
                  )}

                  {/* Like & Visit Action */}
                  <LikeButton
                    type="book"
                    targetId={book.id}
                    variant="book"
                    visitCount={bookVisitCount}
                    visitCountLoading={bookVisitLoading}
                  />
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              title="Cover Tidak Tersedia"
              description="Cover buku tidak dapat dimuat."
              onAction={() => window.location.reload()}
            />
          )}
        </section>

        {/* ── Tabs ── */}
        <div ref={navRef}>
          <NavDetail book={book} tab={activeTab} onTabChange={setActiveTab} />
        </div>
      </main>

      {/* ── More Like This ── */}
      {book && (
        <section className="mt-16 w-full">
          <MoreLikeThis book={book} />
        </section>
      )}

      {/* ── Comments ── */}
      <section className="mx-auto w-full max-w-3xl px-4 py-12">
        <div className="mb-6 flex items-center gap-3">
          <MessageSquare className="h-4 w-4 text-gray-400 dark:text-white/25" />
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-white/40">
            Komentar
          </span>
          <div className="h-px flex-1 bg-gray-200/80 dark:bg-white/10" />
        </div>
        {supabaseConfigured ? (
          <SupabaseCommentEmbed
            site="detail"
            slug={commentSlug}
            title="Komentar Buku"
          />
        ) : (
          <p className="py-6 text-center text-xs text-gray-400 dark:text-white/25">
            Set <code className="font-mono">VITE_SUPABASE_URL</code> dan{" "}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> untuk
            komentar.
          </p>
        )}
      </section>
    </div>
  );
}
