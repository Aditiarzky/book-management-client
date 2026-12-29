import { imgSize } from "@/lib/img";
import { Badge } from "@/components/ui/badge"
import type { IBook } from "../types/core.types"

interface BookCardProps {
  book: IBook
  onClick?: () => void
}

export default function BookCard({ book, onClick }: BookCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "ongoing":
        return "bg-green-100 text-green-800 hover:bg-green-200"
      case "completed":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200"
      case "oneshot":
        return "bg-blue-100 text-blue-800 hover:bg-blue-200"
      case "hiatus":
        return "bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-200"
    }
  }
  

  return (
    <button type="button" onClick={onClick} className="group flex h-full w-full cursor-pointer flex-col text-left">
      <span className="relative block aspect-[2/3] w-full overflow-hidden rounded-lg bg-gray-100 dark:bg-white/5">
        <img src={imgSize(book.cover, 640) || "/placeholder.svg"} alt={book.judul} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        {book.status && <Badge className={`absolute left-2 top-2 ${getStatusColor(book.status)}`}>{book.status}</Badge>}
      </span>
      <span className="mt-2 h-10 line-clamp-2 text-sm font-semibold leading-5">{book.judul}</span>
      <span className="mt-1 block h-4 truncate text-xs text-gray-500 dark:text-white/45">{book.author} · {book.chapters.length} chapter</span>
    </button>
  )
}