"use client";

import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function LoadingScreen() {
  const t = useTranslations("common");
  return (
    <div role="status" className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-6">
      <Logo />
      <p className="text-muted-foreground">{t("loading")}...</p>
    </div>
  );
}

export function ErrorScreen({
  message,
  onRetry,
  children,
}: {
  message: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("common");
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <p role="alert" className="text-lg">
        {message}
      </p>
      {onRetry && (
        <Button size="lg" className="w-full" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
      {children}
    </div>
  );
}
