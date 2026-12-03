"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Download, FolderCog, Search, Upload, UserPlus, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { RsvpBadge, type RsvpState } from "@/components/app/rsvp-badge";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Schemas } from "@/lib/api/client";
import { PAGE_SIZE, useExportGuests, useGuestGroups, useGuests, useGuestStats, type GuestFilters } from "@/lib/api/guests";
import { canEdit, useDashboard } from "@/lib/api/weddings";
import { useErrorText } from "@/lib/use-error-text";
import { GroupSheet } from "./group-sheet";
import { GuestSheet } from "./guest-sheet";
import { ImportSheet } from "./import-sheet";

type Guest = Schemas["GuestOut"];
const FILTERS = ["all", "attending", "none", "maybe", "declined"] as const;

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

export function GuestsView({ weddingId }: { weddingId: string }) {
  const t = useTranslations("guests");
  const tr = useTranslations("rsvp");
  const errorText = useErrorText();
  const role = useDashboard(weddingId).data?.wedding.myRole;
  const editable = role ? canEdit(role) : false;

  // "Ishlar"dan kelganda filtr URL'da: ?rsvp=none (javob bermaganlar), ?invite=not_sent (yuborilmaganlar)
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [rsvp, setRsvp] = useState<GuestFilters["rsvp"]>(() => {
    const v = params.get("rsvp");
    return v === "attending" || v === "declined" || v === "maybe" || v === "none" ? v : null;
  });
  const [invite, setInvite] = useState<GuestFilters["invite"]>(() =>
    params.get("invite") === "not_sent" ? "not_sent" : null,
  );
  const [groupId, setGroupId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const q = useDebounced(query.trim(), 300);
  const filters: GuestFilters = { q, rsvp, invite, groupId, page };

  const guests = useGuests(weddingId, filters);
  const stats = useGuestStats(weddingId);
  const groups = useGuestGroups(weddingId);
  const exportCsv = useExportGuests(weddingId);
  const [sheet, setSheet] = useState<{ open: boolean; guest: Guest | null }>({ open: false, guest: null });

  // Filtr oʻzgarganda birinchi sahifaga qaytiladi
  const resetPage = () => setPage(1);

  const failed = guests.error ?? stats.error ?? groups.error;
  if (failed && !guests.data) {
    return (
      <ErrorScreen
        message={errorText(failed)}
        onRetry={() => {
          guests.refetch();
          stats.refetch();
          groups.refetch();
        }}
      />
    );
  }
  if (!guests.data || !stats.data || !groups.data) return <LoadingScreen />;

  const s = stats.data;
  const list = guests.data;
  const pages = Math.max(1, Math.ceil(list.total / PAGE_SIZE));
  const hasFilter = Boolean(q || rsvp || invite || groupId);
  const openNew = () => setSheet({ open: true, guest: null });
  const groupName = (id: string | null) => groups.data.find((g) => g.id === id)?.name ?? "";
  const stateOf = (g: Guest): RsvpState => g.rsvp?.status ?? "none";

  const addButton = (
    <Button size="lg" onClick={openNew}>
      <UserPlus aria-hidden />
      {t("add")}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint", { total: s.totalGuests, people: s.attendingPeople })}
        action={
          <div className="flex flex-wrap gap-2">
            <GroupSheet
              weddingId={weddingId}
              groups={groups.data}
              editable={editable}
              trigger={
                <Button variant="secondary">
                  <FolderCog aria-hidden />
                  {t("groups")}
                </Button>
              }
            />
            {editable && (
              <ImportSheet
                weddingId={weddingId}
                trigger={
                  <Button variant="secondary">
                    <Upload aria-hidden />
                    {t("import")}
                  </Button>
                }
              />
            )}
            <Button variant="secondary" disabled={exportCsv.isPending} onClick={() => exportCsv.mutate()}>
              <Download aria-hidden />
              {t("export")}
            </Button>
            {editable && addButton}
          </div>
        }
      />
      {exportCsv.isError && (
        <p role="alert" className="font-semibold text-destructive">
          {errorText(exportCsv.error)}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t("statInvited"), value: t("statPeople", { count: s.totalInvitedPeople }) },
          { label: t("statAttending"), value: t("statPeople", { count: s.attendingPeople }) },
          { label: t("statDeclined"), value: String(s.declined) },
          { label: t("statNone"), value: String(s.noResponse) },
        ].map((x) => (
          <div key={x.label} className="rounded-3xl bg-card p-4 shadow-soft">
            <dt className="text-sm text-muted-foreground">{x.label}</dt>
            <dd className="mt-1 text-2xl font-bold">{x.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative xl:w-80">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input
            aria-label={t("searchLabel")}
            placeholder={t("search")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetPage();
            }}
            className="border-0 pl-12 shadow-soft"
          />
        </div>
        <div role="group" aria-label={t("filterLabel")} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const value = f === "all" ? null : f;
            return (
              <Button
                key={f}
                size="sm"
                variant={rsvp === value ? "default" : "secondary"}
                aria-pressed={rsvp === value}
                onClick={() => {
                  setRsvp(value);
                  resetPage();
                }}
              >
                {f === "all" ? t("filterAll") : tr(f)}
              </Button>
            );
          })}
          <Button
            size="sm"
            variant={invite === "not_sent" ? "default" : "secondary"}
            aria-pressed={invite === "not_sent"}
            onClick={() => {
              setInvite(invite === "not_sent" ? null : "not_sent");
              resetPage();
            }}
          >
            {t("filterNotSent")}
          </Button>
        </div>
      </div>
      {groups.data.length > 0 && (
        <div role="group" aria-label={t("groupLabel")} className="-mt-1 flex gap-2 overflow-x-auto">
          {[{ id: null as string | null, name: t("filterAll") }, ...groups.data.map((g) => ({ id: g.id as string | null, name: g.name }))].map(
            (g) => (
              <Button
                key={g.id ?? "all"}
                size="sm"
                variant={groupId === g.id ? "default" : "outline"}
                aria-pressed={groupId === g.id}
                onClick={() => {
                  setGroupId(g.id);
                  resetPage();
                }}
                className="shrink-0"
              >
                {g.name}
              </Button>
            ),
          )}
        </div>
      )}

      <Panel>
        {list.items.length === 0 ? (
          hasFilter ? (
            <p className="px-5 py-8 text-center">{t("noMatch")}</p>
          ) : (
            <EmptyState
              icon={UsersRound}
              title={t("emptyTitle")}
              text={t("emptyText")}
              action={editable && addButton}
            />
          )
        ) : (
          <>
            {/* Telefon: karta */}
            <ul className="divide-y md:hidden">
              {list.items.map((g) => (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => setSheet({ open: true, guest: g })}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left outline-none focus-visible:bg-secondary"
                  >
                    <Initial name={g.fullName} />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-semibold">{g.fullName}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {[groupName(g.groupId), t("countLabel", { count: g.maxPartySize })].filter(Boolean).join(" · ")}
                      </span>
                      <RsvpBadge state={stateOf(g)} people={g.rsvp?.partySize} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {/* Planshet va kompyuter: jadval */}
            <Table className="hidden text-base md:table">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">{t("fullName")}</TableHead>
                  <TableHead>{t("group")}</TableHead>
                  <TableHead>{t("phone")}</TableHead>
                  <TableHead className="pr-5">{t("rsvpTitle")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.items.map((g) => (
                  <TableRow key={g.id} className="cursor-pointer" onClick={() => setSheet({ open: true, guest: g })}>
                    <TableCell className="py-3 pl-5">
                      <button
                        type="button"
                        className="flex items-center gap-3 text-left font-semibold outline-none focus-visible:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSheet({ open: true, guest: g });
                        }}
                      >
                        <Initial name={g.fullName} />
                        <span>
                          {g.fullName}
                          <span className="block text-sm font-normal text-muted-foreground">
                            {t("countLabel", { count: g.maxPartySize })}
                          </span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{groupName(g.groupId)}</TableCell>
                    <TableCell className="tabular-nums">{g.phone ?? ""}</TableCell>
                    <TableCell className="pr-5">
                      <RsvpBadge state={stateOf(g)} people={g.rsvp?.partySize} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {pages > 1 && (
              <nav aria-label={t("pageOf", { page, pages })} className="flex items-center justify-between gap-3 border-t px-5 py-3">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t("prev")}
                </Button>
                <span className="text-sm text-muted-foreground">{t("pageOf", { page, pages })}</span>
                <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  {t("next")}
                </Button>
              </nav>
            )}
          </>
        )}
      </Panel>

      <GuestSheet
        weddingId={weddingId}
        // Oyna ochiq paytida yangilangan maʼlumot (javob, holat) koʻrinishi uchun roʻyxatdagi joriy nusxa olinadi
        guest={list.items.find((g) => g.id === sheet.guest?.id) ?? sheet.guest}
        groups={groups.data}
        defaultGroupId={groupId}
        readOnly={!editable}
        open={sheet.open}
        onOpenChange={(open) => setSheet((p) => ({ ...p, open }))}
      />
    </>
  );
}

function Initial({ name }: { name: string }) {
  return (
    <Avatar className="size-12">
      <AvatarFallback className="bg-primary-soft text-lg font-bold text-primary-ink">{name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  );
}
