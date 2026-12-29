import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

/** <img> dengan indikator memuat dan pesan gagal. Pembungkusnya mengatur ukuran. */
export function LoadingImg({ src, alt = "", className = "" }: { src: string; alt?: string; className?: string }) {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  useEffect(() => setState("loading"), [src]);
  return (
    <span className="relative block h-full w-full">
      {state !== "ok" && (
        <span role="status" className="absolute inset-0 grid place-items-center text-xs text-gray-400">
          {state === "error" ? "Gagal dimuat" : <Loader2 aria-label="Memuat gambar" className="h-5 w-5 animate-spin" />}
        </span>
      )}
      <img key={src} src={src} alt={alt} loading="lazy" decoding="async"
        ref={(el) => { if (el?.complete && el.naturalWidth) setState("ok"); }}
        onLoad={() => setState("ok")} onError={() => setState("error")}
        className={`h-full w-full ${className} ${state === "ok" ? "" : "opacity-0"}`} />
    </span>
  );
}
