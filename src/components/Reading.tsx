import { useQuery } from "@tanstack/react-query";
import { getChapterByBookId } from "@/utils/api";
import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { VIEW_PAGE } from "@/routes/constants";

// Posisi baca disimpan di browser pembaca saja (maks. 6 buku).
interface Last {
  bookId: number;
  id: number;
  chapter: number;
  judul: string;
  cover: string;
  percent?: number;
}
const KEY = "r-lastRead";

const RESUME = "r-resume"; // "idChapter:persen", dibaca sekali oleh halaman baca
const DONE = 98; // ujung halaman jarang pas 100

type Ch = { id: number; chapter: number; volume: number | null };
const inOrder = (list: Ch[]) =>
  [...list].sort(
    (a, b) => (a.volume ?? 0) - (b.volume ?? 0) || a.chapter - b.chapter,
  );

/** Menentukan isi kartu: lanjutkan posisi, pindah ke chapter berikutnya, atau sudah mentok. */
function resumeState(last: Last, chapters: Ch[]) {
  const percent = last.percent ?? 0;
  if (percent < DONE) {
    return {
      id: last.id,
      percent,
      resume: percent,
      label: `Chapter ${last.chapter}, ${percent}% dibaca`,
    };
  }
  const list = inOrder(chapters);
  const i = list.findIndex((c) => c.id === last.id);
  const next = i >= 0 ? list[i + 1] : undefined;
  if (next) {
    return {
      id: next.id,
      percent: 0,
      resume: 0,
      label: `Lanjut ke chapter ${next.chapter}`,
    };
  }
  const label =
    i >= 0
      ? `Sudah sampai yang terbaru (chapter ${last.chapter})`
      : `Chapter ${last.chapter} selesai`;
  return { id: last.id, percent: 100, resume: 0, label };
}

/** Gulir ke posisi tersimpan; diulang selama gambar masih memanjangkan halaman. */
function restoreScroll(percent: number, onDone: () => void) {
  let lastMax = 0,
    stable = 0,
    ticks = 0;
  const events = ["wheel", "touchstart", "keydown", "mousedown"];
  const stop = () => {
    window.clearInterval(timer);
    events.forEach((e) => window.removeEventListener(e, finish));
  };
  const finish = () => {
    stop();
    onDone();
  };
  const timer = window.setInterval(() => {
    const end = document.getElementById("reader-end");
    const max = end
      ? end.getBoundingClientRect().top + window.scrollY - window.innerHeight
      : 0;
    if (max > 0) {
      window.scrollTo(0, (percent / 100) * max);
      stable = Math.abs(max - lastMax) < 2 ? stable + 1 : 0;
      lastMax = max;
    }
    if (stable >= 8 || ++ticks >= 50) finish(); // diam ~2,4 dtk, atau maksimal 15 dtk
  }, 300);
  events.forEach((e) => window.addEventListener(e, finish, { passive: true }));
  return stop;
}

function readAll(): Last[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function ResumeCard({
  to,
  cover,
  label,
  title,
  percent,
  resume = 0,
  className = "",
}: {
  to: { bookId: number; id: number };
  cover: string;
  label: string;
  title: string;
  percent?: number;
  resume?: number;
  className?: string;
}) {
  return (
    <Link
      to={VIEW_PAGE}
      params={{ bookId: String(to.bookId), id: String(to.id) }}
      onClick={() => sessionStorage.setItem(RESUME, `${to.id}:${resume}`)}
      className={`group relative flex h-24 items-center gap-3 overflow-hidden rounded-lg border border-gray-200 bg-white p-2.5 hover:border-gray-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/25 ${className}`}
    >
      <img
        src={cover}
        alt={title}
        className="h-20 w-14 shrink-0 rounded-md object-cover"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-center">
        <span className="line-clamp-2 h-10 text-sm font-semibold leading-5 text-gray-800 dark:text-white/85">
          {title}
        </span>
        <span className="mt-1 h-4 truncate text-xs leading-4 text-gray-500 dark:text-white/50">
          {label}
        </span>
      </span>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-gray-900 text-white transition-colors group-hover:bg-red-500 dark:border dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:group-hover:border-red-500 dark:group-hover:bg-red-500">
        <Play className="h-4 w-4 fill-current" />
      </span>

      {percent ? (
        <span
          className="absolute bottom-0 left-0 h-1 bg-red-500"
          style={{ width: `${percent}%` }}
        />
      ) : null}
    </Link>
  );
}

/** Dipasang di halaman baca: simpan chapter + garis progres di atas layar. */
export function ReadTracker({
  chapter,
}: {
  chapter: {
    id: number;
    bookId: number;
    chapter: number;
    book?: { judul: string; cover: string; percent?: number } | null;
  };
}) {
  const [percent, setPercent] = useState(0);
  const { id, bookId, chapter: num, book } = chapter;

  useEffect(() => {
    if (!book) return;
    const old = readAll().find((r) => r.bookId === bookId);
    let best = old?.id === id ? (old.percent ?? 0) : 0;
    const save = () => {
      const next = [
        {
          id,
          bookId,
          chapter: num,
          judul: book.judul,
          cover: book.cover,
          percent: best,
        },
        ...readAll().filter((r) => r.bookId !== bookId),
      ];
      try {
        localStorage.setItem(KEY, JSON.stringify(next.slice(0, 6)));
      } catch {
        /* penyimpanan penuh/diblokir */
      }
    };
    const [resumeId, resumeAt] = (sessionStorage.getItem(RESUME) ?? "")
      .split(":")
      .map(Number);
    let restoring = resumeId === id && resumeAt > 0;
    const update = () => {
      if (restoring) return;
      // Dihitung sampai akhir isi chapter, komentar tidak ikut.
      const end = document.getElementById("reader-end");
      if (!end) return;
      const max =
        end.getBoundingClientRect().top + window.scrollY - window.innerHeight;
      if (max <= 0 || window.scrollY <= 0) return setPercent(0);
      const now = Math.min(100, Math.round((window.scrollY / max) * 100));
      setPercent(now);
      if (now > best) {
        best = now;
        save();
      }
    };
    setPercent(0);
    save();
    window.addEventListener("scroll", update, { passive: true });
    const stopRestore = restoring
      ? restoreScroll(resumeAt, () => {
          restoring = false;
          sessionStorage.removeItem(RESUME);
          update();
        })
      : undefined;
    return () => {
      stopRestore?.();
      window.removeEventListener("scroll", update);
    };
  }, [id, bookId, num, book]);

  return (
    <>
      <div
        aria-hidden
        className="fixed left-0 top-0 z-[100] h-[2px] w-full origin-left bg-red-500"
        style={{ transform: `scaleX(${percent / 100})` }}
      />
    </>
  );
}

function HomeItem({ last }: { last: Last }) {
  // Daftar chapter diambil saat tampil, supaya chapter yang baru rilis ikut terbaca.
  const { data } = useQuery({
    queryKey: ["resume-chapters", last.bookId],
    queryFn: () => getChapterByBookId(last.bookId),
    staleTime: 60_000,
  });
  const done = (last.percent ?? 0) >= DONE;
  const state = resumeState(last, (data?.data ?? []) as Ch[]);
  const label = done && !data ? "Mengecek chapter berikutnya" : state.label;
  return (
    <ResumeCard
      to={{ bookId: last.bookId, id: state.id }}
      cover={last.cover}
      title={last.judul}
      label={label}
      percent={state.percent}
      resume={state.resume}
      className="w-72 shrink-0"
    />
  );
}

export function ContinueReading() {
  const [items] = useState(readAll);
  const reduceMotion = useReducedMotion();
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Lanjutkan membaca</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((r, index) => (
          <motion.div
            key={r.bookId}
            className="shrink-0"
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.38,
              delay: reduceMotion ? 0 : Math.min(index * 0.055, 0.5),
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <HomeItem last={r} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/** Tombol utama di halaman detail: lanjutkan, atau mulai dari chapter pertama. */
export function StartReading({
  bookId,
  cover,
  chapters,
}: {
  bookId: number;
  cover: string;
  chapters: { id: number; chapter: number; volume: number | null }[];
}) {
  const last = readAll().find(
    (r) => r.bookId === bookId && chapters.some((c) => c.id === r.id),
  );
  const first = inOrder(chapters)[0];
  if (!first) return null;
  const state = last
    ? resumeState(last, chapters)
    : {
        id: first.id,
        percent: 0,
        resume: 0,
        label: `Chapter ${first.chapter}`,
      };
  return (
    <ResumeCard
      to={{ bookId, id: state.id }}
      cover={cover}
      className="mb-4"
      title={last ? "Lanjutkan membaca" : "Mulai dari awal"}
      label={state.label}
      percent={state.percent}
      resume={state.resume}
    />
  );
}
