import { WeddingArch } from "@/components/art/wedding-arch";
import { cn } from "@/lib/utils";

/** Muqova: haqiqiy foto (`src`) boʻlsa oʻsha, boʻlmasa illyustratsiya. */
export function Cover({ src, alt = "", className }: { src?: string | null; alt?: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-sky", className)}>
      {src ? (
        // Fayl manzili backend/S3 dan keladi, tayyor kichik nusxalari bor
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="absolute inset-0 size-full object-cover" />
      ) : (
        <WeddingArch className="absolute inset-0 size-full" />
      )}
    </div>
  );
}
