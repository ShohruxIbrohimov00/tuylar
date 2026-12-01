"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Panel } from "@/components/app/panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminUsers, useUpdateUser } from "@/lib/api/admin";
import type { Schemas } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import type { Locale } from "@/i18n/config";

type Role = Schemas["UserRole"];
const ROLES: Role[] = ["couple", "vendor", "moderator", "admin"];
const ANY = "any";

export function UsersTab({ isAdmin, selfId }: { isAdmin: boolean; selfId: string }) {
  const t = useTranslations("admin");
  const tu = useTranslations("admin.users");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [page, setPage] = useState(1);
  useEffect(() => {
    const id = setTimeout(() => { setQ(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(id);
  }, [query]);
  const users = useAdminUsers(q, role, page, true);
  const update = useUpdateUser();
  const pages = users.data ? Math.max(1, Math.ceil(users.data.total / 20)) : 1;

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-80">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input aria-label={tu("search")} placeholder={tu("search")} value={query} onChange={(e) => setQuery(e.target.value)} className="border-0 pl-12 shadow-soft" />
        </div>
        <Select value={role ?? ANY} onValueChange={(v) => { setRole(v === ANY ? null : (v as Role)); setPage(1); }}>
          <SelectTrigger aria-label={tu("allRoles")} className="h-12! w-52 rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>{tu("allRoles")}</SelectItem>
            {ROLES.map((r) => (<SelectItem key={r} value={r}>{t(`role.${r}`)}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
      <Panel>
        {users.data && users.data.items.length === 0 && <p className="p-5">{tu("empty")}</p>}
        <ul className="divide-y">
          {users.data?.items.map((u) => {
            const name = u.name || tu("unnamed");
            const self = u.id === selfId;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {name}
                    {self && <Badge variant="secondary">{tu("self")}</Badge>}
                    {!u.isActive && <Badge variant="destructive">{tu("blocked")}</Badge>}
                  </p>
                  <p className="text-sm text-muted-foreground">{u.phone} · {tu("joined", { date: formatDate(u.createdAt.slice(0, 10), locale) })}</p>
                </div>
                {isAdmin && !self ? (
                  <>
                    <Select value={u.role} onValueChange={(v) => update.mutate({ id: u.id, body: { role: v as Role } })}>
                      <SelectTrigger aria-label={tu("role", { name })} className="h-11! w-44 rounded-full bg-card px-4 text-base"><SelectValue /></SelectTrigger>
                      <SelectContent>{ROLES.map((r) => (<SelectItem key={r} value={r}>{t(`role.${r}`)}</SelectItem>))}</SelectContent>
                    </Select>
                    <Button size="sm" variant={u.isActive ? "outline" : "secondary"} aria-label={tu(u.isActive ? "block" : "unblock", { name })} disabled={update.isPending} onClick={() => update.mutate({ id: u.id, body: { isActive: !u.isActive } })}>
                      {tu(u.isActive ? "blockBtn" : "unblockBtn")}
                    </Button>
                  </>
                ) : (
                  <Badge variant="secondary">{t(`role.${u.role}`)}</Badge>
                )}
              </li>
            );
          })}
        </ul>
        {update.isError && <p role="alert" className="px-5 pb-4 font-semibold text-destructive">{errorText(update.error)}</p>}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-5 py-3">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>←</Button>
            <span className="text-sm text-muted-foreground">{page} / {pages}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>→</Button>
          </div>
        )}
      </Panel>
    </div>
  );
}
