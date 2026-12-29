import { Loader2 } from "lucide-react";
import { imgSize } from "@/lib/img";
import { useEffect, useRef, useState } from "react";

const RATIOS = { "Lebar 16:9": 16 / 9, "Embed 1,9:1": 1200 / 630, "Kotak": 1, "Potret 3:4": 3 / 4 };

export function ThumbCropper({ src, onDone, onCancel }: { src: string; onDone: (file: File) => Promise<void>; onCancel: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [ratio, setRatio] = useState(16 / 9);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0.5, y: 0.2 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => { setImg(el); setError(""); };
    el.onerror = () => setError("Gambar tidak bisa dimuat untuk dipotong. Unggah filenya langsung.");
    setImg(null);
    el.src = imgSize(src, 1024)!; // versi kecil supaya cepat
  }, [src]);

  // Ukuran area potong dalam piksel gambar asli.
  const area = img ? (() => {
    const w = Math.min(img.width, img.height * ratio) / zoom;
    return { w, h: w / ratio };
  })() : null;

  useEffect(() => {
    const c = canvas.current;
    if (!c || !img || !area) return;
    c.width = Math.min(1200, Math.round(area.w));
    c.height = Math.round(c.width / ratio);
    c.getContext("2d")!.drawImage(img, (img.width - area.w) * pos.x, (img.height - area.h) * pos.y, area.w, area.h, 0, 0, c.width, c.height);
  });

  const move = (e: React.PointerEvent) => {
    if (!drag.current || !img || !area) return;
    const scale = area.w / e.currentTarget.clientWidth;
    const dx = (e.clientX - drag.current.x) * scale;
    const dy = (e.clientY - drag.current.y) * scale;
    drag.current = { x: e.clientX, y: e.clientY };
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    setPos((p) => ({
      x: img.width > area.w ? clamp(p.x - dx / (img.width - area.w)) : p.x,
      y: img.height > area.h ? clamp(p.y - dy / (img.height - area.h)) : p.y,
    }));
  };

  const apply = () => {
    canvas.current?.toBlob(async (blob) => {
      if (!blob) return setError("Gagal memotong gambar");
      setBusy(true);
      try { await onDone(new File([blob], "thumbnail.jpg", { type: "image/jpeg" })); }
      finally { setBusy(false); }
    }, "image/jpeg", 0.9);
  };

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
      {error && <p className="text-sm text-red-500">{error}</p>}
      {!img && !error && (
        <p role="status" className="grid h-48 place-items-center text-sm text-gray-500">
          <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> Memuat gambar...</span>
        </p>
      )}
      {img && !error && (
        <canvas ref={canvas} className="mx-auto max-h-80 max-w-full cursor-move touch-none rounded-lg"
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={move} onPointerUp={() => { drag.current = null; }} />
      )}
      <div className="flex flex-wrap gap-2">
        {Object.entries(RATIOS).map(([label, value]) => (
          <button key={label} type="button" onClick={() => setRatio(value)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${ratio === value ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white text-gray-600"}`}>{label}</button>
        ))}
      </div>
      <label className="flex items-center gap-3 text-sm text-gray-600">
        Zoom
        <input type="range" min={1} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1" />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="h-10 rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-600">Batal</button>
        <button type="button" onClick={apply} disabled={!img || busy} className="h-10 rounded-xl bg-gray-900 px-4 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Mengunggah..." : "Pakai potongan ini"}
        </button>
      </div>
    </div>
  );
}
