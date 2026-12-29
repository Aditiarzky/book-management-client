import { LoadingImg } from "../loading-img";
import { imgSize } from "@/lib/img";
import { ThumbCropper } from "./thumb-cropper";
import { toast } from "sonner";
import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  FileText,
  Upload,
  Image as ImageIcon,
  AlignLeft,
  GripVertical,
  Trash2,
  Loader2,
  Crop,
  RotateCcw,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import type {
  IChapter,
  IChapterCreateInput,
  IChapterUpdateInput,
  IBook,
} from "../../../types/core.types";
import useUpFile from "@/store/useUploadFileStore";
import TiptapEditor from "@/components/RichTextEditor";

interface ChapterFormProps {
  chapter?: IChapter | null;
  book: IBook | null;
  onSubmit: (data: IChapterCreateInput | IChapterUpdateInput) => void;
  onCancel: () => void;
  loading?: boolean;
}

interface ImageItem {
  uid: string;
  url: string;
  previewUrl?: string; // Preview lokal instan sebelum upload selesai
  progress: number;
  isUploading: boolean;
}

/* ── Draggable image tile ── */
function DraggableImage({
  image,
  index,
  moveImage,
  removeImage,
  onThumb,
}: {
  onThumb: (url: string) => void;
  image: ImageItem;
  index: number;
  moveImage: (a: number, b: number) => void;
  removeImage: (uid: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const [{ isDragging }, drag] = useDrag({
    type: "IMAGE",
    item: { index },
    canDrag: !image.isUploading,
    collect: (m) => ({ isDragging: m.isDragging() }),
  });

  const [, drop] = useDrop({
    accept: "IMAGE",
    hover: (item: { index: number }) => {
      if (item.index !== index && !image.isUploading) {
        moveImage(item.index, index);
        item.index = index;
      }
    },
  });

  if (!image.isUploading) drag(drop(ref));

  const displaySrc = image.isUploading
    ? image.previewUrl || "/placeholder.svg"
    : imgSize(image.url, 320) || image.url;

  return (
    <div
      ref={ref}
      className={`relative rounded-xl overflow-hidden bg-gray-100 border border-gray-200/70 group transition-all h-40 sm:h-44 select-none ${
        isDragging ? "opacity-40 scale-95" : ""
      }`}
    >
      <LoadingImg src={displaySrc} className="w-full h-full object-cover" />

      {/* Upload progress overlay */}
      {image.isUploading && (
        <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 px-3">
          <Loader2 className="w-4 h-4 text-white animate-spin" />
          <div className="w-full">
            <Progress value={image.progress} className="h-1 bg-white/20" />
          </div>
          <span className="text-[10px] font-medium text-white">
            {Math.round(image.progress)}%
          </span>
        </div>
      )}

      {/* Controls — only when fully uploaded */}
      {!image.isUploading && (
        <>
          <div
            title="Geser untuk urutkan"
            className="absolute top-1.5 left-1.5 w-6 h-6 rounded-md bg-black/50 text-white flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>

          <button
            type="button"
            title="Hapus gambar"
            onClick={(e) => {
              e.stopPropagation();
              removeImage(image.uid);
            }}
            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-red-500/90 hover:bg-red-600 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
            <span className="text-[10px] text-white font-mono bg-black/60 px-1.5 py-0.5 rounded">
              #{index + 1}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onThumb(image.url);
              }}
              className="rounded-md bg-black/75 hover:bg-black px-2 py-1 text-[11px] font-medium text-white transition-colors truncate"
            >
              Jadikan thumb
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium text-gray-700 mb-1.5">{children}</p>;
}

function NumInput({
  value,
  onChange,
  step = 1,
  min = 0,
  placeholder,
}: {
  value: number | "";
  onChange: (v: number | "") => void;
  step?: number;
  min?: number;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      step={step}
      min={min}
      value={value}
      placeholder={placeholder}
      onChange={(e) =>
        onChange(e.target.value === "" ? "" : Number(e.target.value))
      }
      className="w-full h-10 px-3.5 text-sm rounded-xl border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all"
    />
  );
}

function randomFrom(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function ChapterForm({
  chapter,
  book,
  onSubmit,
  onCancel,
  loading,
}: ChapterFormProps) {
  const { uploadFile, uploadFileMultiple } = useUpFile();

  const [form, setForm] = useState({
    bookId: book?.id ?? 0,
    chapter: 1 as number | "",
    volume: "" as number | "",
    nama: "",
    thumbnail: "",
    isigambar: [] as string[],
    isitext: "",
  });

  const [imgItems, setImgItems] = useState<ImageItem[]>([]);
  const [rawUrlText, setRawUrlText] = useState("");
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const [cropSrc, setCropSrc] = useState("");
  const [localThumb, setLocalThumb] = useState("");
  const [thumbProgress, setThumbProgress] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"images" | "text">("images");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const thumbManualRef = useRef(false);
  const blobUrlsRef = useRef<Set<string>>(new Set());

  const trackBlobUrl = (url: string) => {
    if (url.startsWith("blob:")) blobUrlsRef.current.add(url);
    return url;
  };

  const revokeBlobUrl = (url?: string) => {
    if (url && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
      blobUrlsRef.current.delete(url);
    }
  };

  // Cleanup semua ObjectURL saat komponen unmount
  useEffect(() => {
    const blobs = blobUrlsRef.current;
    return () => {
      blobs.forEach((url) => URL.revokeObjectURL(url));
      blobs.clear();
    };
  }, []);

  useEffect(() => {
    if (cropSrc) {
      document
        .getElementById("thumb-field")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [cropSrc]);

  useEffect(() => {
    if (chapter) {
      let imgs: string[] = [];
      if (Array.isArray(chapter.isigambar)) imgs = chapter.isigambar;
      else if (typeof chapter.isigambar === "string") {
        try {
          const p = JSON.parse(chapter.isigambar);
          imgs = Array.isArray(p)
            ? p
            : chapter.isigambar.split(",").map((u) => u.trim());
        } catch {
          imgs = chapter.isigambar
            .split(",")
            .map((u) => u.trim().replace(/^"|"$/g, ""));
        }
      }
      imgs = imgs.filter(Boolean);

      setForm({
        bookId: chapter.bookId,
        chapter: chapter.chapter,
        volume: chapter.volume ?? "",
        nama: chapter.nama ?? "",
        thumbnail: chapter.thumbnail ?? "",
        isigambar: imgs,
        isitext: chapter.isitext ?? "",
      });
      setRawUrlText(imgs.join(", "));
      setImgItems(
        imgs.map((url, i) => ({
          uid: `ex-${i}-${Date.now()}`,
          url,
          progress: 100,
          isUploading: false,
        })),
      );

      // Otomatis buka tab teks jika chapter tidak punya gambar tapi punya teks
      if (imgs.length === 0 && chapter.isitext) {
        setActiveTab("text");
      } else {
        setActiveTab("images");
      }
    } else if (book) {
      let next = 1;
      if (book.chapters?.length) {
        next = Math.max(...book.chapters.map((c) => Number(c.chapter))) + 1;
      }
      setForm((p) => ({ ...p, bookId: book.id, chapter: next }));
      setImgItems([]);
      setRawUrlText("");
    }
    thumbManualRef.current = Boolean(chapter?.thumbnail);
    setCropSrc("");
    setLocalThumb("");
    setThumbProgress(null);
    setIsSubmitting(false);
  }, [chapter, book]);

  useEffect(() => {
    if (!loading) setIsSubmitting(false);
  }, [loading]);

  /* Sinkronisasi state form dari array imgItems (urutan array adalah sumber kebenaran) */
  const syncFromItems = useCallback((items: ImageItem[]) => {
    const doneUrls = items.filter((it) => !it.isUploading).map((it) => it.url);
    setRawUrlText(doneUrls.join(", "));
    setForm((p) => ({
      ...p,
      isigambar: doneUrls,
      thumbnail:
        !thumbManualRef.current && doneUrls.length > 0
          ? p.thumbnail && doneUrls.includes(p.thumbnail)
            ? p.thumbnail
            : randomFrom(doneUrls)
          : p.thumbnail,
    }));
  }, []);

  /* Proses upload file (bisa dari input file maupun drag & drop) */
  const processFiles = async (fileList: FileList | File[]) => {
    const validFiles = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (validFiles.length === 0) {
      toast.error("Pilih file gambar yang valid");
      return;
    }

    const placeholders: ImageItem[] = validFiles.map((file, i) => ({
      uid: `up-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      url: "",
      previewUrl: trackBlobUrl(URL.createObjectURL(file)),
      progress: 0,
      isUploading: true,
    }));

    setImgItems((prev) => [...prev, ...placeholders]);

    await Promise.all(
      validFiles.map(async (file, i) => {
        const ph = placeholders[i];
        const url = await uploadFileMultiple(file, (progress) => {
          setImgItems((prev) =>
            prev.map((it) => (it.uid === ph.uid ? { ...it, progress } : it)),
          );
        });
        revokeBlobUrl(ph.previewUrl);

        if (url) {
          setImgItems((prev) => {
            const next = prev.map((it) =>
              it.uid === ph.uid
                ? {
                    ...it,
                    url,
                    previewUrl: undefined,
                    progress: 100,
                    isUploading: false,
                  }
                : it,
            );
            syncFromItems(next);
            return next;
          });
        } else {
          toast.error(`Gagal mengupload ${file.name}`);
          setImgItems((prev) => {
            const next = prev.filter((it) => it.uid !== ph.uid);
            syncFromItems(next);
            return next;
          });
        }
      }),
    );
  };

  const handleImgsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    await processFiles(e.target.files);
    e.target.value = ""; // Reset agar file yang sama bisa dipilih kembali
  };

  const moveImage = (from: number, to: number) => {
    setImgItems((prev) => {
      const arr = [...prev];
      const [moved] = arr.splice(from, 1);
      arr.splice(to, 0, moved);
      syncFromItems(arr);
      return arr;
    });
  };

  const removeImage = (uid: string) => {
    setImgItems((prev) => {
      const target = prev.find((it) => it.uid === uid);
      revokeBlobUrl(target?.previewUrl);
      const next = prev.filter((it) => it.uid !== uid);
      syncFromItems(next);
      return next;
    });
  };

  const clearAllImages = () => {
    imgItems.forEach((it) => revokeBlobUrl(it.previewUrl));
    setImgItems([]);
    setRawUrlText("");
    setForm((p) => ({
      ...p,
      isigambar: [],
      thumbnail: thumbManualRef.current ? p.thumbnail : "",
    }));
  };

  const isThumbUploading = thumbProgress !== null;
  const isAnyUploading = imgItems.some((it) => it.isUploading);
  const isBusy =
    isSubmitting || !!loading || isAnyUploading || isThumbUploading;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.chapter === "" || Number.isNaN(Number(form.chapter))) {
      toast.error("Nomor chapter wajib diisi");
      return;
    }
    const plainText = form.isitext.replace(/<[^>]*>/g, "").trim();
    if (form.isigambar.length === 0 && !plainText) {
      toast.error("Chapter harus memiliki minimal 1 gambar atau isi teks");
      return;
    }
    if (isBusy) return;

    setIsSubmitting(true);
    const thumb =
      form.thumbnail?.trim() ||
      book?.cover ||
      (form.isigambar.length > 0 ? randomFrom(form.isigambar) : "") ||
      null;

    onSubmit({
      ...form,
      chapter: Number(form.chapter),
      volume: form.volume !== "" ? Number(form.volume) : null,
      thumbnail: thumb,
      isigambar:
        form.isigambar.length > 0 ? JSON.stringify(form.isigambar) : undefined,
      isitext: form.isitext || null,
    });
  };

  return (
    <div className="w-full bg-white">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-gray-900 leading-tight">
              {chapter ? "Edit Chapter" : "Tambah Chapter"}
            </h2>
            {book && (
              <p className="text-xs text-gray-400 truncate mt-0.5">
                {book.judul}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={isBusy}
          aria-label="Tutup"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <form onSubmit={handleSubmit}>
        <div className="min-h-[calc(100dvh-150px)] px-6 py-5 space-y-5">
          {/* Chapter / Volume / Nama */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <div>
              <Label>Chapter *</Label>
              <NumInput
                value={form.chapter}
                onChange={(v) => setForm((p) => ({ ...p, chapter: v }))}
                step={0.1}
                min={0}
              />
            </div>
            <div>
              <Label>Volume</Label>
              <NumInput
                value={form.volume}
                onChange={(v) => setForm((p) => ({ ...p, volume: v }))}
                min={1}
                placeholder="—"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Nama Chapter</Label>
              <input
                value={form.nama}
                onChange={(e) =>
                  setForm((p) => ({ ...p, nama: e.target.value }))
                }
                placeholder="Judul chapter (opsional)"
                className="w-full h-10 px-3.5 text-sm rounded-xl border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all"
              />
            </div>
          </div>

          {/* Content tabs */}
          <div>
            <div className="flex items-center gap-1 border-b border-gray-200">
              {(["images", "text"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all ${
                    activeTab === tab
                      ? "bg-gray-900 text-white"
                      : "text-gray-400 hover:text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {tab === "images" ? (
                    <>
                      <ImageIcon className="w-3.5 h-3.5" /> Gambar{" "}
                      {form.isigambar.length > 0 && (
                        <span className="opacity-75">
                          ({form.isigambar.length})
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <AlignLeft className="w-3.5 h-3.5" /> Teks
                    </>
                  )}
                </button>
              ))}
            </div>

            {activeTab === "images" && (
              <div className="pt-4 space-y-3">
                {/* Dropzone Upload Area */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!isAnyUploading) setIsDraggingFiles(true);
                  }}
                  onDragLeave={() => setIsDraggingFiles(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(false);
                    if (!isAnyUploading && e.dataTransfer.files.length) {
                      processFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-xl border-2 border-dashed p-4 transition-colors flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isDraggingFiles
                      ? "border-emerald-400 bg-emerald-50/40"
                      : "border-gray-200 bg-gray-50/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <label
                      className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-medium transition-colors ${
                        isAnyUploading
                          ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                          : "bg-gray-900 hover:bg-gray-800 text-white cursor-pointer"
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isAnyUploading}
                        onChange={handleImgsUpload}
                        className="hidden"
                      />
                      {isAnyUploading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />{" "}
                          Mengupload…
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" /> Pilih Gambar
                        </>
                      )}
                    </label>
                    <span className="text-xs text-gray-400">
                      atau seret file ke sini •{" "}
                      <span className="text-gray-500">PNG, JPG, WEBP</span>
                    </span>
                  </div>

                  {imgItems.length > 0 && !isAnyUploading && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm("Hapus semua gambar dari chapter ini?")
                        ) {
                          clearAllImages();
                        }
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus semua
                    </button>
                  )}
                </div>

                {/* URL textarea */}
                <textarea
                  rows={2}
                  value={rawUrlText}
                  disabled={isAnyUploading}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRawUrlText(val);
                    const urls = val
                      .split(/[\n,]/) // Mendukung pemisah koma maupun baris baru
                      .map((u) => u.trim().replace(/^"|"$/g, ""))
                      .filter(Boolean);
                    setForm((p) => ({
                      ...p,
                      isigambar: urls,
                      thumbnail:
                        !thumbManualRef.current && urls.length > 0
                          ? randomFrom(urls)
                          : p.thumbnail,
                    }));
                    setImgItems(
                      urls.map((url, i) => ({
                        uid: `manual-${i}-${url.slice(-8)}`,
                        url,
                        progress: 100,
                        isUploading: false,
                      })),
                    );
                  }}
                  placeholder="Atau paste URL gambar (pisah dengan koma atau baris baru)…"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 bg-white text-gray-700 placeholder:text-gray-300 outline-none resize-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all font-mono disabled:bg-gray-50 disabled:text-gray-400"
                />

                {/* Image grid */}
                {imgItems.length > 0 && (
                  <DndProvider backend={HTML5Backend}>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {imgItems.map((img, i) => (
                        <DraggableImage
                          key={img.uid}
                          image={img}
                          index={i}
                          moveImage={moveImage}
                          removeImage={removeImage}
                          onThumb={(url) => {
                            revokeBlobUrl(cropSrc);
                            setCropSrc(url);
                          }}
                        />
                      ))}
                    </div>
                  </DndProvider>
                )}
              </div>
            )}

            {activeTab === "text" && (
              <div className="pt-4 space-y-2">
                <TiptapEditor
                  content={form.isitext}
                  onChange={(html) => setForm((p) => ({ ...p, isitext: html }))}
                />
                <p className="text-xs text-gray-400">
                  Untuk novel atau chapter berbasis teks.
                </p>
              </div>
            )}
          </div>

          {/* Thumbnail */}
          <div
            id="thumb-field"
            className="space-y-3 pt-4 border-t border-gray-100"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-700">Thumbnail</p>
              {!thumbManualRef.current && form.isigambar.length > 0 && (
                <span className="text-[11px] font-medium text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                  Otomatis dari gambar
                </span>
              )}
            </div>

            {cropSrc && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <ThumbCropper
                  key={cropSrc}
                  src={cropSrc}
                  onCancel={() => {
                    revokeBlobUrl(cropSrc);
                    setCropSrc("");
                  }}
                  onDone={async (file) => {
                    revokeBlobUrl(localThumb);
                    const preview = trackBlobUrl(URL.createObjectURL(file));
                    setLocalThumb(preview);
                    setThumbProgress(0);

                    const url = await uploadFile(file, (p) =>
                      setThumbProgress(p),
                    );
                    setThumbProgress(null);

                    if (!url) {
                      revokeBlobUrl(preview);
                      setLocalThumb("");
                      toast.error("Upload thumbnail gagal");
                      return;
                    }

                    thumbManualRef.current = true;
                    setForm((p) => ({ ...p, thumbnail: url }));
                    revokeBlobUrl(preview);
                    setLocalThumb("");
                    revokeBlobUrl(cropSrc);
                    setCropSrc("");
                    toast.success("Thumbnail berhasil diperbarui");
                  }}
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div
                className={`aspect-video w-full sm:w-56 rounded-xl border-2 border-dashed flex items-center justify-center shrink-0 overflow-hidden bg-gray-50 transition-colors ${
                  form.thumbnail || localThumb
                    ? "border-transparent"
                    : "border-gray-200"
                }`}
              >
                {form.thumbnail || localThumb ? (
                  <LoadingImg
                    src={localThumb || imgSize(form.thumbnail, 640)!}
                    alt="Pratinjau thumbnail"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-6 h-6 text-gray-300" />
                )}
              </div>

              <div className="flex-1 w-full space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isThumbUploading}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!file.type.startsWith("image/")) {
                          toast.error("Pilih file gambar yang valid");
                          e.target.value = "";
                          return;
                        }
                        revokeBlobUrl(cropSrc);
                        setCropSrc(trackBlobUrl(URL.createObjectURL(file)));
                        e.target.value = "";
                      }}
                    />
                  </label>

                  {form.thumbnail && (
                    <>
                      <button
                        type="button"
                        disabled={isThumbUploading}
                        onClick={() => {
                          revokeBlobUrl(cropSrc);
                          setCropSrc(form.thumbnail);
                        }}
                        className="flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                      >
                        <Crop className="w-3.5 h-3.5" /> Potong
                      </button>

                      {form.isigambar.length > 0 && (
                        <button
                          type="button"
                          disabled={isThumbUploading}
                          onClick={() => {
                            thumbManualRef.current = false;
                            revokeBlobUrl(localThumb);
                            setLocalThumb("");
                            setForm((p) => ({
                              ...p,
                              thumbnail: randomFrom(p.isigambar),
                            }));
                          }}
                          className="flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Acak ulang
                        </button>
                      )}
                    </>
                  )}
                </div>

                {isThumbUploading && (
                  <Progress value={thumbProgress} className="h-1.5" />
                )}

                <input
                  value={form.thumbnail}
                  disabled={isThumbUploading}
                  onChange={(e) => {
                    thumbManualRef.current = true;
                    revokeBlobUrl(localThumb);
                    setLocalThumb("");
                    setForm((p) => ({ ...p, thumbnail: e.target.value }));
                  }}
                  placeholder="atau paste URL thumbnail…"
                  className="w-full h-9 px-3 text-xs rounded-xl border border-gray-200 bg-white text-gray-700 placeholder:text-gray-300 outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all disabled:bg-gray-50 disabled:text-gray-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-white/95 backdrop-blur-sm">
          <span className="text-xs text-gray-500">
            {isThumbUploading
              ? `Mengupload thumbnail (${Math.round(thumbProgress)}%)…`
              : isAnyUploading
                ? `Mengupload ${
                    imgItems.filter((it) => it.isUploading).length
                  } gambar…`
                : form.isigambar.length > 0
                  ? `${form.isigambar.length} halaman siap disimpan`
                  : ""}
          </span>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="h-10 px-5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {(isSubmitting || loading) && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              {isSubmitting || loading
                ? "Menyimpan…"
                : chapter
                  ? "Simpan Perubahan"
                  : "Tambah Chapter"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
