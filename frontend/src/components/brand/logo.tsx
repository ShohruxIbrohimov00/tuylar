import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white", className)}>
      <Heart aria-hidden className="size-5 fill-current" />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-2xl font-bold", className)}>
      <LogoMark />
      <span>
        Tuylar<span className="text-primary">.uz</span>
      </span>
    </span>
  );
}
