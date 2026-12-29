import { toast } from "sonner";
import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  BookOpen,
  Upload,
  Check,
  Search,
  ClipboardPaste,
  Loader2,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type {
  IBook,
  IBookCreateInput,
  IBookUpdateInput,
} from "../../../types/core.types";
import useGenreStore from "@/store/useGenreStore";
import useUpFile from "@/store/useUploadFileStore";

interface BookFormProps {
  book?: IBook | null;
  onSubmit: (data: IBookCreateInput | IBookUpdateInput) => void;
  onCancel: () => void;
  loading?: boolean;
}

const STATUSES = ["ongoing", "completed", "hiatus", "dropped"] as const;
const TYPES = [
  "Manga",
  "Web Manga",
  "Web Novel",
  "Light Novel",
  "Novel",
] as const;

const STATUS_STYLE: Record<string, string> = {
  ongoing: "border-emerald-200 bg-emerald-50 text-emerald-700",
  completed: "border-blue-200 bg-blue-50 text-blue-700",
  hiatus: "border-amber-200 bg-amber-50 text-amber-700",
  dropped: "border-red-200 bg-red-50 text-red-500",
};

/* ── Field wrapper ── */
function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">
          {label}
          {required && (
            <span className="text-red-400 ml-0.5 font-normal">*</span>
          )}
        </label>
        {hint && <span className="text-[11px] text-gray-400">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

/* ── Text input ── */
function TextInput({
  value,
  onChange,
  placeholder,
  hasError,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hasError?: boolean;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full h-10 px-3.5 text-sm rounded-xl border bg-white text-gray-800 placeholder:text-gray-300 outline-none transition-all ${
        hasError
          ? "border-red-300 ring-2 ring-red-100"
          : "border-gray-200 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
      }`}
    />
  );
}

export default function BookForm({
  book,
  onSubmit,
  onCancel,
  loading,
}: BookFormProps) {
  const { genres } = useGenreStore();
  const { uploadFile, loading: uploading } = useUpFile();

  const [form, setForm] = useState({
    judul: "",
    alt_judul: "",
    cover: "",
    author: "",
    artist: "",
    synopsis: "",
    status: "",
    type: "",
    genreIds: [] as number[],
  });

  const [coverProgress, setCoverProgress] = useState<number | null>(null);
  const [localPreview, setLocalPreview] = useState<string>("");
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [genreQuery, setGenreQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const previewUrlRef = useRef<string>("");

  const clearLocalPreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
    setLocalPreview("");
  }, []);

  useEffect(() => {
    return () => clearLocalPreview();
  }, [clearLocalPreview]);

  useEffect(() => {
    setForm({
      judul: book?.judul ?? "",
      alt_judul: book?.alt_judul ?? "",
      cover: book?.cover ?? "",
      author: book?.author ?? "",
      artist: book?.artist ?? "",
      synopsis: book?.synopsis ?? "",
      status: book?.status ?? "",
      type: book?.type ?? "",
      genreIds: book?.genres?.map((g) => g.id!).filter(Boolean) ?? [],
    });
    clearLocalPreview();
    setCoverProgress(null);
    setGenreQuery("");
    setSubmitted(false);
    setIsSubmitting(false);
  }, [book, clearLocalPreview]);

  useEffect(() => {
    if (!loading) setIsSubmitting(false);
  }, [loading]);

  const set = (key: keyof typeof form) => (v: string) =>
    setForm((p) => ({ ...p, [key]: v }));

  const toggleGenre = (id: number) =>
    setForm((p) => ({
      ...p,
      genreIds: p.genreIds.includes(id)
        ? p.genreIds.filter((x) => x !== id)
        : [...p.genreIds, id],
    }));

  /* ── Upload file cover (dipakai oleh File Input, Drag & Drop, dan Paste) ── */
  const processCoverFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("File harus berupa gambar");
        return;
      }
      if (uploading) return;

      clearLocalPreview();
      const objUrl = URL.createObjectURL(file);
      previewUrlRef.current = objUrl;
      setLocalPreview(objUrl);
      setCoverProgress(0);

      // Pastikan file hasil paste punya nama valid dengan ekstensi
      const ext = file.type.split("/")[1] || "png";
      const namedFile =
        file.name && file.name !== "image.png"
          ? file
          : new File([file], `cover-paste-${Date.now()}.${ext}`, {
              type: file.type,
            });

      const url = await uploadFile(namedFile, (p) => setCoverProgress(p));
      setCoverProgress(null);

      if (url) {
        setForm((p) => ({ ...p, cover: url }));
        clearLocalPreview();
        toast.success("Cover berhasil diupload");
      } else {
        clearLocalPreview();
        toast.error("Gagal mengupload cover");
      }
    },
    [uploading, uploadFile, clearLocalPreview],
  );

  /* ── Global Paste Listener untuk gambar dari clipboard ── */
  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            processCoverFile(file);
          }
          break;
        }
      }
    };

    window.addEventListener("paste", handleWindowPaste);
    return () => window.removeEventListener("paste", handleWindowPaste);
  }, [processCoverFile]);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processCoverFile(file);
    e.target.value = "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    const payload = {
      ...form,
      judul: form.judul.trim(),
      alt_judul: form.alt_judul.trim(),
      cover: form.cover.trim(),
      author: form.author.trim(),
      artist: form.artist.trim(),
      synopsis: form.synopsis.trim(),
    };

    if (
      !payload.judul ||
      !payload.author ||
      !payload.artist ||
      !payload.cover
    ) {
      toast.error("Lengkapi judul, author, artist, dan cover");
      return;
    }
    if (isSubmitting || loading || uploading) return;

    setIsSubmitting(true);
    onSubmit(payload);
  };

  const err = (field: "judul" | "author" | "artist" | "cover") =>
    submitted && !form[field].trim()
      ? `${
          field === "judul"
            ? "Judul"
            : field === "author"
              ? "Author"
              : field === "artist"
                ? "Artist"
                : "Cover"
        } wajib diisi`
      : undefined;

  const filteredGenres = genres.filter((g) =>
    g.nama.toLowerCase().includes(genreQuery.trim().toLowerCase()),
  );

  const previewCoverSrc = localPreview || form.cover;

  return (
    <div className="w-full bg-white">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              {book ? "Edit Buku" : "Tambah Buku"}
            </h2>
            <p className="text-xs text-gray-400">
              {book ? `Mengedit: ${book.judul}` : "Isi detail buku baru"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="w-8 h-8 flex items-center justify-center rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <form onSubmit={handleSubmit}>
        <div className="min-h-[calc(100dvh-150px)]">
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LEFT — cover upload */}
            <div className="md:col-span-1 flex flex-col gap-5">
              {/* Cover preview + Dropzone + Paste */}
              <Field
                label="Cover"
                required
                error={err("cover")}
                hint="Bisa Ctrl+V gambar"
              >
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!uploading) setIsDraggingCover(true);
                  }}
                  onDragLeave={() => setIsDraggingCover(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingCover(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file && !uploading) processCoverFile(file);
                  }}
                  className={`p-3 rounded-2xl border-2 border-dashed transition-colors ${
                    isDraggingCover
                      ? "border-blue-400 bg-blue-50/40"
                      : err("cover")
                        ? "border-red-200 bg-red-50/20"
                        : "border-gray-200 bg-gray-50/40"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`relative w-[92px] h-[130px] rounded-xl border flex items-center justify-center shrink-0 overflow-hidden bg-white transition-colors ${
                        previewCoverSrc
                          ? "border-gray-200"
                          : "border-dashed border-gray-200"
                      }`}
                    >
                      {previewCoverSrc ? (
                        <>
                          <img
                            src={previewCoverSrc}
                            alt="cover"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = "/placeholder.svg";
                            }}
                          />
                          {uploading && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <Loader2 className="w-5 h-5 text-white animate-spin" />
                            </div>
                          )}
                        </>
                      ) : (
                        <Upload className="w-5 h-5 text-gray-300" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-medium transition-colors ${
                            uploading
                              ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                              : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 cursor-pointer"
                          }`}
                        >
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploading}
                            onChange={handleCoverUpload}
                            className="hidden"
                          />
                          {uploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          {uploading ? "Mengupload…" : "Pilih File"}
                        </label>

                        {form.cover && !uploading && (
                          <button
                            type="button"
                            onClick={() => {
                              clearLocalPreview();
                              setForm((p) => ({ ...p, cover: "" }));
                            }}
                            className="h-9 px-2.5 rounded-xl text-xs text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            Hapus
                          </button>
                        )}
                      </div>

                      <p className="flex items-center gap-1.5 text-[11px] text-gray-400">
                        <ClipboardPaste className="w-3.5 h-3.5 shrink-0" />
                        <span>Seret gambar ke sini atau tekan Ctrl+V</span>
                      </p>

                      {coverProgress !== null && (
                        <Progress value={coverProgress} className="h-1.5" />
                      )}

                      <input
                        value={form.cover}
                        disabled={uploading}
                        onChange={(e) => {
                          clearLocalPreview();
                          setForm((p) => ({ ...p, cover: e.target.value }));
                        }}
                        placeholder="atau paste URL gambar…"
                        className="w-full h-9 px-3 text-xs rounded-xl border border-gray-200 bg-white text-gray-700 placeholder:text-gray-300 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all disabled:bg-gray-50"
                      />
                    </div>
                  </div>
                </div>
              </Field>

              {/* Status */}
              <Field label="Status">
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          status: p.status === s ? "" : s,
                        }))
                      }
                      className={`h-8 px-3 rounded-xl text-xs font-medium border transition-all capitalize ${
                        form.status === s
                          ? STATUS_STYLE[s]
                          : "border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </Field>

              {/* Type */}
              <Field label="Tipe">
                <div className="flex flex-wrap gap-2">
                  {TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          type: p.type === t ? "" : t,
                        }))
                      }
                      className={`h-8 px-3 rounded-xl text-xs font-medium border transition-all ${
                        form.type === t
                          ? "border-gray-700 bg-gray-900 text-white"
                          : "border-gray-200 text-gray-500 hover:border-gray-300"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </Field>
            </div>

            {/* RIGHT — metadata */}
            <div className="md:col-span-1 flex flex-col gap-4">
              <Field label="Judul" required error={err("judul")}>
                <TextInput
                  value={form.judul}
                  onChange={set("judul")}
                  placeholder="Judul buku"
                  hasError={!!err("judul")}
                />
              </Field>

              <Field label="Judul Alternatif">
                <TextInput
                  value={form.alt_judul}
                  onChange={set("alt_judul")}
                  placeholder="Judul lain (opsional)"
                />
              </Field>

              <Field label="Author" required error={err("author")}>
                <TextInput
                  value={form.author}
                  onChange={set("author")}
                  placeholder="Nama author"
                  hasError={!!err("author")}
                />
              </Field>

              <Field label="Artist" required error={err("artist")}>
                <TextInput
                  value={form.artist}
                  onChange={set("artist")}
                  placeholder="Nama artist"
                  hasError={!!err("artist")}
                />
              </Field>

              <Field label="Sinopsis">
                <textarea
                  value={form.synopsis}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, synopsis: e.target.value }))
                  }
                  rows={4}
                  placeholder="Ringkasan cerita…"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none resize-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all"
                />
              </Field>
            </div>

            {/* Genre — full width */}
            <div className="md:col-span-2">
              <Field
                label="Genre"
                hint={
                  form.genreIds.length > 0
                    ? `${form.genreIds.length} dipilih`
                    : undefined
                }
              >
                <div className="p-3.5 rounded-2xl border border-gray-200 bg-gray-50/40 space-y-3">
                  {/* Selected tags */}
                  {form.genreIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pb-2.5 border-b border-gray-200/70">
                      {form.genreIds.map((id) => {
                        const g = genres.find((x) => x.id === id);
                        return g ? (
                          <button
                            key={id}
                            type="button"
                            onClick={() => toggleGenre(id)}
                            className="flex items-center gap-1 h-6 pl-2.5 pr-1.5 rounded-lg bg-gray-900 text-white text-[11px] font-medium hover:bg-gray-700 transition-colors"
                          >
                            {g.nama}
                            <X className="w-3 h-3 opacity-70" />
                          </button>
                        ) : null;
                      })}
                    </div>
                  )}

                  {/* Search genre */}
                  {genres.length > 8 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={genreQuery}
                        onChange={(e) => setGenreQuery(e.target.value)}
                        placeholder="Cari genre…"
                        className="w-full h-8 pl-8 pr-3 text-xs rounded-xl border border-gray-200 bg-white text-gray-700 placeholder:text-gray-300 outline-none focus:border-gray-400"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {filteredGenres.map((g) => {
                      const selected = form.genreIds.includes(g.id!);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGenre(g.id!)}
                          className={`flex items-center gap-2 h-8 px-3 rounded-xl text-xs font-medium border transition-all text-left ${
                            selected
                              ? "border-gray-700 bg-white text-gray-900"
                              : "border-transparent bg-white text-gray-500 hover:border-gray-200"
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              selected
                                ? "bg-gray-900 border-gray-900"
                                : "border-gray-300"
                            }`}
                          >
                            {selected && (
                              <Check className="w-2.5 h-2.5 text-white" />
                            )}
                          </span>
                          {g.nama}
                        </button>
                      );
                    })}
                    {filteredGenres.length === 0 && (
                      <p className="text-xs text-gray-400 py-1">
                        Genre tidak ditemukan
                      </p>
                    )}
                  </div>
                </div>
              </Field>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm border-t border-gray-100 px-6 py-4 flex items-center justify-between gap-3">
          <span className="text-xs text-gray-400">
            Kolom bertanda * wajib diisi
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting || !!loading}
              className="h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-40"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !!loading || uploading}
              className="h-10 px-5 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors flex items-center gap-2"
            >
              {(isSubmitting || loading) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isSubmitting || loading
                ? "Menyimpan…"
                : book
                  ? "Simpan Perubahan"
                  : "Tambah Buku"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
