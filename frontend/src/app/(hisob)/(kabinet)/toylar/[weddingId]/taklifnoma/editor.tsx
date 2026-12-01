"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { FONT_NAMES } from "@/components/invitation/fonts";
import { InvitationView, type PublicInvitation } from "@/components/invitation/invitation-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Schemas } from "@/lib/api/client";
import { useDeleteSite, usePublishSite, useUpdateSite } from "@/lib/api/invitation";
import { canManage, useDashboard } from "@/lib/api/weddings";
import { useErrorText } from "@/lib/use-error-text";
import { BLOCK_TYPES, BlockForm, defaultData, type EditBlock } from "./block-form";
import { MusicField, type MediaMap } from "./media-field";

type Site = Schemas["SiteOut"];
type Template = Schemas["TemplateOut"];
type ThemeKey = "primary" | "background" | "text" | "accent";
const THEME_KEYS: ThemeKey[] = ["primary", "background", "text", "accent"];
type FontName = (typeof FONT_NAMES)[number];
type Overrides = Partial<Record<ThemeKey, string>> & { headingFont?: FontName; bodyFont?: FontName };

const newId = () => Math.random().toString(36).slice(2, 14);

export function Editor({
  weddingId,
  site,
  templates,
  template,
  editable,
}: {
  weddingId: string;
  site: Site;
  templates: Template[];
  template: Template | null;
  editable: boolean;
}) {
  const t = useTranslations("invitation");
  const tb = useTranslations("invitation.block");
  const errorText = useErrorText();
  const locale = useLocale();
  const dashboard = useDashboard(weddingId).data;
  const wedding = dashboard?.wedding;
  const manage = wedding ? canManage(wedding.myRole) : false;

  const update = useUpdateSite(weddingId);
  const publish = usePublishSite(weddingId);
  const remove = useDeleteSite(weddingId);

  const [blocks, setBlocks] = useState<EditBlock[]>(() => site.blocks as unknown as EditBlock[]);
  const [overrides, setOverrides] = useState<Overrides>(() => site.themeOverrides as Overrides);
  const [slug, setSlug] = useState(site.slug);
  const [rsvpEnabled, setRsvpEnabled] = useState(site.rsvpEnabled);
  const [deadline, setDeadline] = useState(site.rsvpDeadline ?? "");
  const [templateId, setTemplateId] = useState(site.templateId);
  const [media, setMedia] = useState<MediaMap>(site.media);
  const [music, setMusic] = useState<Schemas["MediaOut"] | null>(site.musicMedia);
  const [editing, setEditing] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [adding, setAdding] = useState<string>(BLOCK_TYPES[0]);
  const [savedAt, setSavedAt] = useState(false);

  const dirty = useMemo(
    () =>
      JSON.stringify(blocks) !== JSON.stringify(site.blocks) ||
      JSON.stringify(overrides) !== JSON.stringify(site.themeOverrides) ||
      slug !== site.slug ||
      rsvpEnabled !== site.rsvpEnabled ||
      (deadline || null) !== site.rsvpDeadline ||
      templateId !== site.templateId ||
      (music?.id ?? null) !== (site.musicMedia?.id ?? null),
    [blocks, overrides, slug, rsvpEnabled, deadline, templateId, music, site],
  );

  const activeTemplate = templates.find((x) => x.id === templateId) ?? template;
  const baseTheme = (activeTemplate?.theme ?? site.theme) as Overrides;
  const theme = { ...baseTheme, ...overrides };
  const addMedia = (m: Schemas["MediaOut"]) => setMedia((prev) => ({ ...prev, [m.id]: m }));
  const move = (i: number, dir: -1 | 1) =>
    setBlocks((b) => {
      const j = i + dir;
      if (j < 0 || j >= b.length) return b;
      const next = [...b];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const patchBlock = (id: string, patch: Partial<EditBlock>) =>
    setBlocks((b) => b.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  function save() {
    update.mutate(
      {
        templateId: templateId !== site.templateId ? templateId : undefined,
        slug: slug !== site.slug ? slug : undefined,
        themeOverrides: overrides,
        blocks: blocks as unknown as Schemas["SiteUpdate"]["blocks"],
        rsvpEnabled,
        rsvpDeadline: deadline || null,
        musicMediaId: (music?.id ?? null) !== (site.musicMedia?.id ?? null) ? (music?.id ?? null) : undefined,
      },
      {
        onSuccess: (saved) => {
          // Backend bloklarga standart maydonlar qoʻshadi: mahalliy holat server javobidan yangilanadi
          setBlocks(saved.blocks as unknown as EditBlock[]);
          setOverrides(saved.themeOverrides as Overrides);
          setSlug(saved.slug);
          setRsvpEnabled(saved.rsvpEnabled);
          setDeadline(saved.rsvpDeadline ?? "");
          setTemplateId(saved.templateId);
          setMusic(saved.musicMedia);
          setMedia((prev) => ({ ...prev, ...saved.media }));
          setSavedAt(true);
          setTimeout(() => setSavedAt(false), 2500);
        },
      },
    );
  }

  // Koʻrib chiqish: saqlanmagan oʻzgarishlar bilan ham ishlaydi (mahalliy yigʻiladi)
  const preview: PublicInvitation | null = wedding
    ? {
        slug,
        isPreview: true,
        locale: wedding.locale,
        theme: theme as Record<string, never>,
        blocks: blocks.filter((b) => b.enabled) as unknown as PublicInvitation["blocks"],
        media: Object.fromEntries(
          Object.entries(media).map(([id, m]) => [id, { url: m.url, thumbUrl: m.thumbUrl ?? null, mediumUrl: m.mediumUrl ?? null, width: m.width ?? null, height: m.height ?? null }]),
        ),
        cover: null,
        musicUrl: music?.url ?? null,
        couple: { brideName: wedding.brideName, groomName: wedding.groomName },
        event: {
          date: wedding.eventDate, time: wedding.eventTime, venueName: wedding.venueName,
          venueAddress: wedding.venueAddress, lat: wedding.venueLat, lng: wedding.venueLng,
        },
        rsvp: { enabled: rsvpEnabled, deadline: deadline || null, isOpen: true },
        guest: null,
      }
    : null;

  const editingBlock = blocks.find((b) => b.id === editing) ?? null;
  const published = site.status === "published";
  const slugTaken = update.isError && /SLUG_TAKEN/.test(String((update.error as { code?: string })?.code ?? ""));
  const copyLink = () => navigator.clipboard?.writeText(site.url).catch(() => undefined);

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint")}
        action={
          editable && (
            <div className="flex flex-wrap gap-2">
              <Button size="lg" variant="secondary" onClick={() => setPreviewOpen(true)}>
                <Eye aria-hidden />
                {t("preview")}
              </Button>
              <Button size="lg" onClick={save} disabled={!dirty || update.isPending}>
                {savedAt && !dirty ? t("saved") : t("save")}
              </Button>
            </div>
          )
        }
      />
      {dirty && editable && <p role="status" className="-mt-2 font-semibold text-warning">{t("unsaved")}</p>}
      {update.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {slugTaken ? t("settings.slugTaken") : errorText(update.error)}
        </p>
      )}

      <Panel>
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={published ? "default" : "secondary"} className="text-sm">
              {t(published ? "statusPublished" : "statusDraft")}
            </Badge>
            <span className="text-muted-foreground">{t("viewsCount", { count: site.viewCount })}</span>
            {editable && (
              <Button
                variant={published ? "secondary" : "default"}
                disabled={publish.isPending || (!published && dirty)}
                onClick={() => publish.mutate(!published)}
                className="ml-auto"
              >
                {t(published ? "unpublish" : "publish")}
              </Button>
            )}
          </div>
          {!published && dirty && editable && <p className="text-sm text-muted-foreground">{t("publishSave")}</p>}
          {publish.isError && <p role="alert" className="font-semibold text-destructive">{errorText(publish.error)}</p>}
          <div className="flex items-center gap-2">
            <Input readOnly value={site.url} aria-label={t("publicLink")} onFocus={(e) => e.currentTarget.select()} className="h-12" />
            <Button type="button" variant="secondary" size="icon" aria-label={t("copy")} onClick={copyLink}>
              <Copy aria-hidden />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{t("publicLinkHint")}</p>
        </div>
      </Panel>

      <Tabs defaultValue="blocks">
        <TabsList className="w-full">
          <TabsTrigger value="blocks">{t("tabBlocks")}</TabsTrigger>
          <TabsTrigger value="design">{t("tabDesign")}</TabsTrigger>
          <TabsTrigger value="settings">{t("tabSettings")}</TabsTrigger>
        </TabsList>

        <TabsContent value="blocks" className="space-y-3">
          <p className="text-muted-foreground">{t("blocksHint")}</p>
          <Panel>
            {blocks.length === 0 ? (
              <p className="p-5">{t("noBlocks")}</p>
            ) : (
              <ul className="divide-y">
                {blocks.map((b, i) => {
                  const name = tb(b.type as (typeof BLOCK_TYPES)[number]);
                  return (
                    <li key={b.id} className="flex flex-wrap items-center gap-1 px-3 py-2">
                      <div className="min-w-full px-2 sm:min-w-0 sm:flex-1">
                        <p className={b.enabled ? "truncate font-semibold" : "truncate font-semibold text-muted-foreground"}>{name}</p>
                        {!b.enabled && <p className="text-sm text-muted-foreground">{t("hidden")}</p>}
                      </div>
                      {editable && (
                        <>
                          <Button size="icon" variant="ghost" aria-label={t("moveUp", { name })} disabled={i === 0} onClick={() => move(i, -1)}>
                            <ArrowUp aria-hidden />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label={t("moveDown", { name })} disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>
                            <ArrowDown aria-hidden />
                          </Button>
                          <Button size="icon" variant="ghost" aria-pressed={b.enabled} aria-label={t("toggle", { name })} onClick={() => patchBlock(b.id, { enabled: !b.enabled })}>
                            {b.enabled ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
                          </Button>
                          <Button size="icon" variant="ghost" aria-label={`${t("edit")}: ${name}`} onClick={() => setEditing(b.id)}>
                            <Pencil aria-hidden />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label={t("delete", { name })} onClick={() => setBlocks((x) => x.filter((y) => y.id !== b.id))}>
                            <Trash2 aria-hidden />
                          </Button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              <Select value={adding} onValueChange={setAdding}>
                <SelectTrigger aria-label={t("addBlock")} className="h-12! rounded-full bg-card px-4 text-base w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BLOCK_TYPES.map((k) => (
                    <SelectItem key={k} value={k}>
                      {tb(k)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="secondary"
                size="lg"
                disabled={blocks.length >= 30}
                onClick={() => {
                  const id = newId();
                  setBlocks((b) => [...b, { id, type: adding, enabled: true, data: defaultData(adding) }]);
                  setEditing(id);
                }}
              >
                <Plus aria-hidden />
                {t("addBlock")}
              </Button>
              {blocks.length >= 30 && <span className="text-sm text-muted-foreground">{t("maxBlocks")}</span>}
            </div>
          )}
        </TabsContent>

        <TabsContent value="design" className="space-y-4">
          <Panel title={t("design.template")}>
            <div className="px-5 pb-5">
              <Select value={String(templateId)} onValueChange={(v) => setTemplateId(Number(v))} disabled={!editable}>
                <SelectTrigger aria-label={t("design.templateChange")} className="h-12! rounded-full bg-card px-4 text-base w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((x) => (
                    <SelectItem key={x.id} value={String(x.id)}>
                      {locale === "ru" ? x.name.ru : x.name.uz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Panel>
          <Panel title={t("design.colors")}>
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              {THEME_KEYS.map((k) => (
                <label key={k} className="flex items-center gap-3 font-semibold">
                  <input
                    type="color"
                    disabled={!editable}
                    value={theme[k] ?? "#000000"}
                    onChange={(e) => setOverrides((o) => ({ ...o, [k]: e.target.value.toUpperCase() }))}
                    className="size-12 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                  {t(`design.${k}`)}
                </label>
              ))}
            </div>
          </Panel>
          <Panel title={t("music.title")}>
            <div className="px-5 pb-5">
              <MusicField media={music} onChange={setMusic} disabled={!editable} />
            </div>
          </Panel>
          <Panel title={t("design.fonts")}>
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              {(["headingFont", "bodyFont"] as const).map((k) => (
                <div key={k} className="space-y-1.5">
                  <p className="font-semibold">{t(k === "headingFont" ? "design.heading" : "design.body")}</p>
                  <Select value={theme[k] ?? FONT_NAMES[0]} onValueChange={(v) => setOverrides((o) => ({ ...o, [k]: v as FontName }))} disabled={!editable}>
                    <SelectTrigger aria-label={t(k === "headingFont" ? "design.heading" : "design.body")} className="h-12! rounded-full bg-card px-4 text-base w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONT_NAMES.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            {editable && Object.keys(overrides).length > 0 && (
              <div className="px-5 pb-5">
                <Button variant="ghost" onClick={() => setOverrides({})}>
                  {t("design.reset")}
                </Button>
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Panel title={t("settings.slug")}>
            <div className="space-y-2 px-5 pb-5">
              <Input
                aria-label={t("settings.slug")}
                value={slug}
                maxLength={50}
                disabled={!editable}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="h-12"
              />
              <p className="text-sm text-muted-foreground">{t("settings.slugHint")}</p>
            </div>
          </Panel>
          <Panel title={t("tabSettings")}>
            <div className="space-y-4 px-5 pb-5">
              <label className="flex items-center gap-3 text-base font-semibold">
                <Checkbox checked={rsvpEnabled} disabled={!editable} onCheckedChange={(v) => setRsvpEnabled(v === true)} className="size-6" />
                {t("settings.rsvpEnabled")}
              </label>
              <div className="space-y-1.5">
                <label htmlFor="rsvp-deadline" className="font-semibold">
                  {t("settings.rsvpDeadline")}
                </label>
                <div className="flex items-center gap-2">
                  <Input id="rsvp-deadline" type="date" value={deadline} disabled={!editable} onChange={(e) => setDeadline(e.target.value)} className="h-12 w-56" />
                  {deadline && editable && (
                    <Button variant="ghost" onClick={() => setDeadline("")}>
                      {t("settings.clearDate")}
                    </Button>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{t("settings.rsvpDeadlineHint")}</p>
              </div>
              <p className="text-sm text-muted-foreground">{t("guestLinks")}</p>
            </div>
          </Panel>
          {manage && (
            <Panel title={t("settings.deleteTitle")}>
              <div className="space-y-3 px-5 pb-5">
                <p className="text-muted-foreground">{t("settings.deleteWarn")}</p>
                {remove.isError && <p role="alert" className="font-semibold text-destructive">{errorText(remove.error)}</p>}
                {confirmDelete ? (
                  <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
                    {t("settings.confirmDelete")}
                  </Button>
                ) : (
                  <Button variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                    <Trash2 aria-hidden />
                    {t("settings.delete")}
                  </Button>
                )}
              </div>
            </Panel>
          )}
        </TabsContent>
      </Tabs>

      <ResponsiveSheet
        open={editingBlock !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editingBlock ? tb(editingBlock.type as (typeof BLOCK_TYPES)[number]) : ""}
        description={t("blocksHint")}
      >
        {editingBlock && (
          <div className="space-y-5">
            <BlockForm
              block={editingBlock}
              media={media}
              onUploaded={addMedia}
              onChange={(data) => patchBlock(editingBlock.id, { data })}
            />
            <Button size="lg" className="w-full" onClick={() => setEditing(null)}>
              {t("f.done")}
            </Button>
          </div>
        )}
      </ResponsiveSheet>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92dvh] w-[min(100vw-1rem,32rem)] max-w-none overflow-y-auto p-0 sm:max-w-none">
          <DialogHeader className="sr-only">
            <DialogTitle>{t("preview")}</DialogTitle>
            <DialogDescription>{t("hint")}</DialogDescription>
          </DialogHeader>
          {preview && <InvitationView data={preview} guestToken={null} readOnlyRsvp />}
        </DialogContent>
      </Dialog>
    </>
  );
}
