"use client";

import { useLocale, useTranslations } from "next-intl";
import { Mail } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { fontFamily, INVITATION_FONT_CLASS } from "@/components/invitation/fonts";
import { Button } from "@/components/ui/button";
import { formatDayMonth } from "@/lib/format";
import { useCreateSite, useSite, useTemplates } from "@/lib/api/invitation";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { useErrorText } from "@/lib/use-error-text";
import { Editor } from "./editor";

type Theme = { primary?: string; background?: string; text?: string; accent?: string; headingFont?: string; bodyFont?: string };

export function InvitationBuilder({ weddingId }: { weddingId: string }) {
  const t = useTranslations("invitation");
  const locale = useLocale();
  const errorText = useErrorText();
  const role = useDashboard(weddingId).data?.wedding.myRole;
  const editable = role ? canEdit(role) : false;
  const site = useSite(weddingId);
  const templates = useTemplates();
  const create = useCreateSite(weddingId);

  if (site.isError) return <ErrorScreen message={errorText(site.error)} onRetry={() => site.refetch()} />;
  if (site.data === undefined || !templates.data) return <LoadingScreen />;

  if (site.data) {
    const wedding = {
      template: templates.data.find((x) => x.id === site.data!.templateId) ?? null,
    };
    return <Editor key={site.data.id} weddingId={weddingId} site={site.data} templates={templates.data} template={wedding.template} editable={editable} />;
  }

  return (
    <>
      <PageHeader title={t("createTitle")} hint={t("createText")} />
      {create.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(create.error)}
        </p>
      )}
      <ul className={`${INVITATION_FONT_CLASS} grid gap-4 sm:grid-cols-2`}>
        {templates.data.map((tpl) => {
          const th = tpl.theme as Theme;
          return (
            <li key={tpl.id}>
              <Panel className="h-full">
                <div className="space-y-3 p-5 text-center" style={{ backgroundColor: th.background, color: th.text }}>
                  <p className="text-3xl leading-tight" style={{ fontFamily: fontFamily(th.headingFont, "serif"), color: th.primary }}>
                    Aziza &amp; Jasur
                  </p>
                  <p style={{ fontFamily: fontFamily(th.bodyFont, "sans-serif") }}>{formatDayMonth("2027-09-20", locale === "ru" ? "ru" : "uz")}</p>
                  <div className="flex justify-center gap-2" aria-hidden>
                    {[th.primary, th.accent, th.text].map((c, i) => (
                      <span key={i} className="size-6 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <p className="font-semibold">{locale === "ru" ? tpl.name.ru : tpl.name.uz}</p>
                  {editable && (
                    <Button disabled={create.isPending} onClick={() => create.mutate(tpl.id)}>
                      <Mail aria-hidden />
                      {t(create.isPending && create.variables === tpl.id ? "creating" : "create")}
                    </Button>
                  )}
                </div>
              </Panel>
            </li>
          );
        })}
      </ul>
    </>
  );
}
