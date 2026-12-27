import { useState, useEffect } from "react";
import {
  Loader,
  BookOpen,
  Search,
  RefreshCw,
  Home,
  Filter,
} from "lucide-react";
import useBookStore from "@/store/useBookStore";
import type { SearchFiltersType } from "@/components/SearchFilter";
import SearchFilters from "@/components/SearchFilter";
import BookCard from "@/components/BookCard";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useDebounce } from "use-debounce";
import { setMetaTags } from "@/utils/meta";
import { motion, useReducedMotion } from "framer-motion";

const BookCardSkeleton = () => (
  <div className="flex h-full flex-col animate-pulse">
    <div className="aspect-[2/3] w-full rounded-lg bg-gray-200 dark:bg-white/8"></div>
    <div className="mt-2 h-10 rounded bg-gray-200 dark:bg-white/8"></div>
    <div className="mt-1 h-4 w-3/4 rounded bg-gray-200 dark:bg-white/8"></div>
  </div>
);

const EmptySearchState = ({
  searchQuery,
  onResetFilters,
  onGoHome,
}: {
  searchQuery: string;
  onResetFilters?: () => void;
  onGoHome?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="bg-gray-100 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
      <Search className="w-12 h-12 text-gray-400" />
    </div>
    <h3 className="text-2xl font-semibold mb-2 text-gray-800">
      No Results Found
    </h3>
    <p className="text-gray-600 mb-6 max-w-md mx-auto">
      We couldn't find any books matching "
      <span className="font-medium">{searchQuery}</span>"
    </p>
    <div className="flex gap-3">
      {onResetFilters && (
        <Button
          onClick={onResetFilters}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Filter className="h-4 w-4" />
          Reset Filters
        </Button>
      )}
      {onGoHome && (
        <Button onClick={onGoHome} className="flex items-center gap-2">
          <Home className="h-4 w-4" />
          Browse All Books
        </Button>
      )}
    </div>
  </div>
);

const InitialSearchState = () => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="bg-gray-100 p-6 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
      <Search className="w-12 h-12 text-gray-400" />
    </div>
    <h3 className="text-2xl font-semibold mb-2 text-gray-800">
      Search for Books
    </h3>
    <p className="text-gray-600 mb-6 max-w-md mx-auto">
      Use the search bar and filters above to find books you're interested in.
    </p>
  </div>
);

export default function SearchPage() {
  const reduceMotion = useReducedMotion();
  const search = useSearch({ from: "/search" });
  const [hasSearched, setHasSearched] = useState(
    !!(search.query || search.creator || search.genre),
  );
  const [filters, setFilters] = useState<SearchFiltersType>({
    searchQuery: search.query || "",
    creator: search.creator || "",
    genreIds: search.genre ? [search.genre] : [],
  });
  const [debouncedFilters] = useDebounce(filters, 500);

  const {
    searchResults,
    loading,
    isLoadingNextSearch,
    searchMeta,
    loadMoreSearch,
  } = useBookStore({
    searchParams: {
      searchQuery: debouncedFilters.searchQuery || "",
      limit: 20,
      creator: debouncedFilters.creator || "",
      genreIds: debouncedFilters.genreIds,
    },
    searchEnabled: hasSearched,
  });

  const navigate = useNavigate();
  const results = searchResults || [];

  const handleSearch = async (newFilters: SearchFiltersType) => {
    setHasSearched(true);
    setFilters(newFilters);
  };

  const handleResetFilters = () => {
    setFilters({ searchQuery: "", creator: "", genreIds: [] });
    setHasSearched(false);
  };

  useEffect(() => {
    if (!loading) {
      const params = new URLSearchParams();
      if (debouncedFilters.searchQuery) params.set("query", debouncedFilters.searchQuery);
      if (debouncedFilters.creator) params.set("creator", debouncedFilters.creator);
      if (debouncedFilters.genreIds.length > 0) {
        params.set("genre", String(debouncedFilters.genreIds[0]));
      }
      setMetaTags({
        title: `Search ${debouncedFilters.searchQuery || debouncedFilters.creator || "Book"} | Riztranslation`,
        description: `Temukan buku seperti ${debouncedFilters.searchQuery || debouncedFilters.creator || "manga dan novel"} di Riztranslation.`,
        image: "https://i.imgur.com/uaZ4pwN.jpeg",
        url: `https://riztranslation.pages.dev/search${params.toString() ? `?${params.toString()}` : ""}`,
      });
    }
  }, [debouncedFilters, loading]);

  const canLoadMore = !!searchMeta && searchMeta.page < searchMeta.totalPages;

  return (
    <div className="min-h-screen">
      <div className="container mx-auto p-4">
        <SearchFilters
          key={`${search.query || ""}:${search.creator || ""}:${search.genre || ""}`}
          onSearch={handleSearch}
          loading={loading}
          initialFilters={filters}
        />
        <div className="mb-6">
          {loading && !isLoadingNextSearch ? (
            <div className="flex items-center justify-center py-12">
              <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
            </div>
          ) : (
            <>
              {hasSearched && (
                <div className="flex items-center justify-between mb-6">
                  <span className="text-gray-600 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-gray-500" />
                    {results.length > 0
                      ? `Found ${results.length} books`
                      : "No books found"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    <RefreshCw className="w-4 h-4 mr-1" /> Reset
                  </Button>
                </div>
              )}

              {results.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 gap-y-6">
                    {results.map((book, index) => (
                      <motion.div
                        key={book.id}
                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.38,
                          delay: reduceMotion ? 0 : Math.min(index * 0.05, 0.5),
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <BookCard
                          book={book}
                          onClick={() => navigate({ to: `/detail/${book.id}` })}
                        />
                      </motion.div>
                    ))}
                  </div>

                  {isLoadingNextSearch && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 gap-y-6 mt-6">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <BookCardSkeleton key={`skeleton-${i}`} />
                      ))}
                    </div>
                  )}

                  {canLoadMore && (
                    <div className="text-center mt-6">
                      <Button
                        variant="outline"
                        onClick={() => loadMoreSearch()}
                        disabled={isLoadingNextSearch}
                      >
                        {isLoadingNextSearch ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          "Muat lebih banyak"
                        )}
                      </Button>
                    </div>
                  )}
                </>
              ) : hasSearched ? (
                <EmptySearchState
                  searchQuery={filters.searchQuery || "your search"}
                  onResetFilters={handleResetFilters}
                  onGoHome={() => navigate({ to: "/" })}
                />
              ) : (
                <InitialSearchState />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
