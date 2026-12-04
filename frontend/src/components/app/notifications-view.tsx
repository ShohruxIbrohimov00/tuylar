"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Bell, CalendarCheck, CalendarX, CircleCheckBig, FileText, MessageCircle, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Button } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/client";
import { useMarkAllRead, useMarkRead, useNotifications, useUnreadCount } from "@/lib/api/team";
import { formatDate } from "@/lib/format";
import { useErrorText } from "@/lib/use-error-text";
import { cn } from "@/lib/utils";
import type { Locale } from "@/i18n/config";

type Notification = Schemas["NotificationOut"];

/** Payload tipsiz (OpenAPI'da yoʻq): maydonlar tekshirib olinadi */
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : 0);

export function NotificationsView() {
  const t = useTranslations("notifications");
  const tr = useTranslations("roles");
  const rsvp = useTranslations("rsvp");
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const list = useNotifications();
  const unread = useUnreadCount();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  if (list.isError) return <ErrorScreen message={errorText(list.error)} onRetry={() => list.refetch()} />;
  if (!list.data) return <LoadingScreen />;

  function describe(n: Notification) {
    const p = n.payload as Record<string, unknown>;
    const weddingId = str(p.weddingId);
    if (n.type === "member_joined") {
      const role = str(p.role) as Schemas["WeddingRole"];
      return {
        icon: UserPlus,
        text: t("memberJoined", { name: str(p.name) || "—", role: role ? tr(role) : "" }),
        href: weddingId ? `/toylar/${weddingId}/yordamchilar` : null,
      };
    }
    if (n.type === "rsvp_received") {
      const status = str(p.status) as "attending" | "declined" | "maybe";
      const count = num(p.partySize);
      const name = str(p.guestName) || "—";
      return {
        icon: CircleCheckBig,
        text:
          status === "attending" && count > 0
            ? t("rsvpPeople", { name, status: rsvp(status), count })
            : t("rsvpReceived", { name, status: status ? rsvp(status) : "" }),
        href: weddingId ? `/toylar/${weddingId}/mehmonlar` : null,
      };
    }
    const deal = str(p.inquiryId) ? `/kelishuv/${str(p.inquiryId)}` : null;
    if (n.type === "inquiry_received") {
      return { icon: Bell, text: t("inquiryReceived", { name: str(p.name) || "—" }), href: deal ?? "/biznes" };
    }
    // Kelishuv: yozishma, taklif va bron — havola yagona kelishuv sahifasiga
    const who = str(p.vendorName) || "—";
    if (n.type === "message_received") {
      return { icon: MessageCircle, text: t(str(p.from) === "client" ? "messageFromClient" : "messageFromVendor", { name: who }), href: deal };
    }
    if (n.type === "offer_received") {
      return { icon: FileText, text: t(str(p.from) === "client" ? "offerFromClient" : "offerFromVendor", { name: who }), href: deal };
    }
    if (n.type === "offer_declined") return { icon: FileText, text: t("offerDeclined", { name: who }), href: deal };
    if (n.type === "booking_confirmed") return { icon: CalendarCheck, text: t("bookingConfirmed", { name: who }), href: deal };
    if (n.type === "booking_cancelled") return { icon: CalendarX, text: t("bookingCancelled", { name: who }), href: deal };
    if (n.type === "vendor_approved") return { icon: CircleCheckBig, text: t("vendorApproved"), href: "/biznes" };
    if (n.type === "vendor_rejected") return { icon: Bell, text: t("vendorRejected", { reason: str(p.reason) }), href: "/biznes" };
    if (n.type === "vendor_suspended") return { icon: Bell, text: t("vendorSuspended", { reason: str(p.reason) }), href: "/biznes" };
    if (n.type === "review_published") return { icon: Bell, text: t("reviewPublished", { rating: num(p.rating) }), href: "/biznes" };
    return { icon: Bell, text: t("unknown"), href: null };
  }

  const hasUnread = (unread.data?.count ?? 0) > 0 || list.data.items.some((n) => !n.readAt);

  return (
    <>
      <PageHeader
        title={t("title")}
        hint={t("hint")}
        action={
          hasUnread && (
            <Button size="lg" variant="secondary" disabled={markAll.isPending} onClick={() => markAll.mutate()}>
              {t("markAll")}
            </Button>
          )
        }
      />
      <Panel>
        {list.data.items.length === 0 ? (
          <EmptyState icon={Bell} title={t("empty")} text={t("hint")} />
        ) : (
          <ul className="divide-y">
            {list.data.items.map((n) => {
              const { icon: Icon, text, href } = describe(n);
              const isNew = !n.readAt;
              const body = (
                <>
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-full",
                      isNew ? "bg-primary-soft text-primary-ink" : "bg-secondary text-muted-foreground",
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block", isNew && "font-semibold")}>{text}</span>
                    <span className="block text-sm text-muted-foreground">
                      {formatDate(n.createdAt.slice(0, 10), locale)}
                      {isNew && ` · ${t("unread")}`}
                    </span>
                  </span>
                </>
              );
              const open = () => isNew && markRead.mutate([n.id]);
              return (
                <li key={n.id}>
                  {href ? (
                    <Link href={href} onClick={open} className="flex items-center gap-3 px-5 py-4 outline-none focus-visible:bg-secondary">
                      {body}
                    </Link>
                  ) : (
                    <button type="button" onClick={open} className="flex w-full items-center gap-3 px-5 py-4 text-left outline-none focus-visible:bg-secondary">
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}
