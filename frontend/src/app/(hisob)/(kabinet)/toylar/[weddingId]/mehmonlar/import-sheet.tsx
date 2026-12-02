"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useImportGuests } from "@/lib/api/guests";
import { useErrorText } from "@/lib/use-error-text";

export function ImportSheet({ weddingId, trigger }: { weddingId: string; trigger: React.ReactNode }) {
  const t = useTranslations("guests");
  return (
    <ResponsiveSheet trigger={trigger} title={t("importTitle")} description={t("importText")}>
      <ImportForm weddingId={weddingId} />
    </ResponsiveSheet>
  );
}

function ImportForm({ weddingId }: { weddingId: string }) {
  const t = useTranslations("guests");
  const errorText = useErrorText();
  const run = useImportGuests(weddingId);
  const input = useRef<HTMLInputElement>(null);
  const [missing, setMissing] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const file = input.current?.files?.[0];
    if (!file) {
      setMissing(true);
      return;
    }
    run.mutate(file);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-muted-foreground">{t("importHelp")}</p>
      <div className="space-y-2">
        <label htmlFor="import-file" className="text-base font-semibold">
          {t("importFile")}
        </label>
        <Input
          id="import-file"
          ref={input}
          type="file"
          accept=".csv,text/csv"
          aria-invalid={missing}
          onChange={() => setMissing(false)}
          className="h-auto py-3"
        />
        {missing && <p className="text-sm font-semibold text-destructive">{t("importNoFile")}</p>}
      </div>
      {run.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(run.error)}
        </p>
      )}
      {run.isSuccess && (
        <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 font-semibold text-success">
          {t("importDone", { created: run.data.created, skipped: run.data.skipped })}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={run.isPending}>
        {t("importRun")}
      </Button>
    </form>
  );
}
