"use client";

import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { WeddingForm } from "@/components/wedding/wedding-form";
import { toBody, toValues } from "@/components/wedding/wedding-schema";
import {
  canEdit,
  canManage,
  coupleName,
  useDashboard,
  useDeleteWedding,
  useUpdateWedding,
  weddingKeys,
} from "@/lib/api/weddings";
import { useErrorText } from "@/lib/use-error-text";

export default function WeddingSettingsPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  const t = useTranslations();
  const { data } = useDashboard(weddingId);
  const update = useUpdateWedding(weddingId);
  const [saved, setSaved] = useState(false);

  if (!data) return null;
  const { wedding } = data;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pt-3 md:pt-0">
      <PageHeader title={t("settings.title")} hint={coupleName(wedding)} />
      {canEdit(wedding.myRole) ? (
        <>
          <WeddingForm
            // Boshqa toʻyga oʻtilsa forma yangi qiymatlar bilan qayta ochiladi
            key={wedding.id}
            defaultValues={toValues(wedding)}
            submitLabel={t("common.save")}
            pendingLabel={t("common.saving")}
            dateHint={t("form.dateHint")}
            onDirty={() => setSaved(false)}
            onSubmit={async (values) => {
              setSaved(false);
              await update.mutateAsync(toBody(values));
              setSaved(true);
            }}
          />
          <p role="status" className="text-center font-semibold text-success empty:hidden">
            {saved ? t("common.saved") : ""}
          </p>
        </>
      ) : (
        <Panel>
          <p className="p-5 text-lg">{t("settings.readOnly")}</p>
        </Panel>
      )}

      {canManage(wedding.myRole) && <DeleteWedding weddingId={weddingId} title={coupleName(wedding)} />}
    </div>
  );
}

function DeleteWedding({ weddingId, title }: { weddingId: string; title: string }) {
  const t = useTranslations();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorText = useErrorText();
  const remove = useDeleteWedding(weddingId);

  return (
    <Panel title={t("settings.danger")} className="mt-4">
      <div className="space-y-4 px-5 pb-5">
        <p className="text-muted-foreground">{t("settings.dangerText")}</p>
        <Dialog onOpenChange={() => remove.reset()}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="w-full">
              <Trash2 aria-hidden />
              {t("settings.delete")}
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl p-5">
            <DialogHeader className="pr-8">
              <DialogTitle className="text-xl font-bold">{t("settings.confirmTitle")}</DialogTitle>
              <DialogDescription className="text-base">{t("settings.confirmText", { title })}</DialogDescription>
            </DialogHeader>
            {remove.isError && (
              <p role="alert" className="font-semibold text-destructive">
                {errorText(remove.error)}
              </p>
            )}
            <DialogFooter className="m-0 flex-col gap-2 border-0 bg-transparent p-0 sm:flex-col">
              <Button
                variant="destructive"
                size="lg"
                disabled={remove.isPending || remove.isSuccess}
                onClick={() =>
                  remove.mutate(undefined, {
                    onSuccess: () => {
                      router.replace("/toylar");
                      queryClient.removeQueries({ queryKey: weddingKeys.list });
                    },
                  })
                }
              >
                {remove.isPending ? t("settings.deleting") : t("settings.confirm")}
              </Button>
              <DialogClose asChild>
                <Button variant="outline" size="lg">
                  {t("common.cancel")}
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Panel>
  );
}
