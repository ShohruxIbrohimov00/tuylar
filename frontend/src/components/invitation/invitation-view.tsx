"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Phone } from "lucide-react";
import type { Schemas } from "@/lib/api/client";
import { formatDateLong, formatTime } from "@/lib/format";
import { fontFamily, INVITATION_FONT_CLASS } from "./fonts";
import { RsvpForm } from "./rsvp-form";
import { INV_TEXTS, type InvLocale, type InvTexts } from "./texts";

export type PublicInvitation = Schemas["PublicInvitationOut"];
type Block = PublicInvitation["blocks"][number];

type Theme = { primary?: string; background?: string; text?: string; accent?: string; headingFont?: string; bodyFont?: string };

export function invLocale(value: string): InvLocale {
  return value === "ru" ? "ru" : "uz";
}

/**
 * Taklifnoma sahifasi. Ommaviy sahifada ham, konstruktordagi koʻrib chiqishda ham ishlatiladi.
 * Ranglar va shriftlar toʻy egasi tanlagan mavzudan keladi, saytning umumiy dizaynidan emas.
 */
export function InvitationView({
  data,
  guestToken,
  onRsvpSaved,
  readOnlyRsvp,
}: {
  data: PublicInvitation;
  guestToken: string | null;
  onRsvpSaved?: (guest: Schemas["PublicGuest"]) => void;
  readOnlyRsvp?: boolean;
}) {
  const locale = invLocale(data.locale);
  const t = INV_TEXTS[locale];
  const theme = data.theme as Theme;
  const style = {
    "--inv-primary": theme.primary ?? "#B8860B",
    "--inv-bg": theme.background ?? "#FFFFFF",
    "--inv-text": theme.text ?? "#222222",
    "--inv-accent": theme.accent ?? "#EEEEEE",
    "--inv-heading": fontFamily(theme.headingFont, "serif"),
    "--inv-body": fontFamily(theme.bodyFont, "sans-serif"),
    backgroundColor: "var(--inv-bg)",
    color: "var(--inv-text)",
    fontFamily: "var(--inv-body)",
  } as React.CSSProperties;

  return (
    <div lang={locale} className={`${INVITATION_FONT_CLASS} min-h-dvh`} style={style}>
      {data.isPreview && (
        <p role="status" className="bg-black px-4 py-2 text-center text-sm font-semibold text-white">
          {t.preview}
        </p>
      )}
      <div className="mx-auto w-full max-w-xl pb-16">
        {data.guest && (
          <p className="px-6 pt-8 text-center text-lg" style={{ fontFamily: "var(--inv-heading)" }}>
            {t.guestHello.replace("{name}", data.guest.fullName)}
          </p>
        )}
        {data.blocks.filter((b) => hasContent(b, data)).map((b) => (
          <BlockView key={b.id} block={b} data={data} t={t} locale={locale} guestToken={guestToken} onRsvpSaved={onRsvpSaved} readOnlyRsvp={readOnlyRsvp} />
        ))}
        {data.musicUrl && (
          <figure className="px-6 pt-8 text-center">
            <figcaption className="mb-2 text-sm opacity-70">{t.music}</figcaption>
            <audio controls loop src={data.musicUrl} className="w-full" />
          </figure>
        )}
      </div>
    </div>
  );
}

/** Mazmuni yoʻq boʻlim (faqat sarlavha) mehmonga koʻrsatilmaydi */
function hasContent(b: Block, data: PublicInvitation): boolean {
  switch (b.type) {
    case "location": {
      const d = b.data;
      return Boolean(d.venueName || d.address || d.mapUrl || (d.lat != null && d.lng != null) || data.event.venueName || data.event.venueAddress);
    }
    case "dress_code":
      return Boolean(b.data.text) || (b.data.colors ?? []).length > 0;
    case "schedule":
    case "contacts":
      return (b.data.items ?? []).length > 0;
    case "story":
      return Boolean(b.data.text) || (b.data.items ?? []).length > 0;
    case "gifts":
      return Boolean(b.data.text);
    default:
      return true;
  }
}

function Section({ title, children, narrow }: { title?: string | null; children: React.ReactNode; narrow?: boolean }) {
  return (
    <section className={narrow ? "px-6 pt-12 text-center" : "px-6 pt-12"}>
      {title && (
        <h2 className="mb-5 text-center text-3xl leading-tight text-balance" style={{ fontFamily: "var(--inv-heading)", color: "var(--inv-primary)" }}>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function Paragraph({ text }: { text?: string | null }) {
  return text ? <p className="text-center leading-relaxed whitespace-pre-line">{text}</p> : null;
}

function BlockView({
  block,
  data,
  t,
  locale,
  guestToken,
  onRsvpSaved,
  readOnlyRsvp,
}: {
  block: Block;
  data: PublicInvitation;
  t: InvTexts;
  locale: InvLocale;
  guestToken: string | null;
  onRsvpSaved?: (guest: Schemas["PublicGuest"]) => void;
  readOnlyRsvp?: boolean;
}) {
  switch (block.type) {
    case "cover": {
      const m = (block.data.mediaId && data.media[block.data.mediaId]) || data.cover;
      return (
        <header className={`relative flex flex-col items-center overflow-hidden px-6 text-center ${m ? "min-h-[78dvh] justify-end pt-16 pb-14" : "min-h-[60dvh] justify-center py-16"}`} style={{ backgroundColor: "var(--inv-accent)" }}>
          {m && (
            // eslint-disable-next-line @next/next/no-img-element -- manzil backend/S3 dan keladi
            <img src={m.mediumUrl ?? m.url} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          {m && <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />}
          <div className="relative space-y-3" style={m ? { color: "#fff" } : undefined}>
            <h1 className="text-5xl leading-tight text-balance md:text-6xl" style={{ fontFamily: "var(--inv-heading)", color: m ? "#fff" : "var(--inv-primary)" }}>
              {block.data.title || `${data.couple.brideName} & ${data.couple.groomName}`}
            </h1>
            {block.data.subtitle && <p className="text-lg">{block.data.subtitle}</p>}
            {data.event.date && (
              <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-semibold">
                <span className="flex items-center gap-1.5">
                  <CalendarDays aria-hidden className="size-5" />
                  {formatDateLong(data.event.date, locale)}
                </span>
                {data.event.time && (
                  <span className="flex items-center gap-1.5">
                    <Clock aria-hidden className="size-5" />
                    {formatTime(data.event.time)}
                  </span>
                )}
              </p>
            )}
          </div>
        </header>
      );
    }
    case "countdown":
      return data.event.date ? (
        <Section title={block.data.title} narrow>
          <Countdown date={data.event.date} time={data.event.time ?? "00:00:00"} t={t} />
        </Section>
      ) : null;
    case "story":
      return (
        <Section title={block.data.title}>
          <Paragraph text={block.data.text} />
          <ol className="mt-6 space-y-6">
            {(block.data.items ?? []).map((i, idx) => {
              const m = i.mediaId ? data.media[i.mediaId] : null;
              return (
                <li key={idx} className="space-y-2 text-center">
                  {m && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.mediumUrl ?? m.url} alt="" className="mx-auto max-h-80 rounded-3xl object-cover" />
                  )}
                  {i.year && <p className="font-bold" style={{ color: "var(--inv-primary)" }}>{i.year}</p>}
                  <p className="text-xl font-semibold">{i.title}</p>
                  <Paragraph text={i.text} />
                </li>
              );
            })}
          </ol>
        </Section>
      );
    case "schedule":
      return (
        <Section title={block.data.title}>
          <ol className="space-y-4">
            {(block.data.items ?? []).map((i, idx) => (
              <li key={idx} className="flex items-baseline gap-4 rounded-3xl p-4" style={{ backgroundColor: "var(--inv-accent)" }}>
                <span className="text-2xl font-bold tabular-nums" style={{ color: "var(--inv-primary)" }}>{i.time}</span>
                <span>
                  <span className="block text-lg font-semibold">{i.title}</span>
                  {i.location && <span className="block text-sm opacity-80">{i.location}</span>}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      );
    case "location": {
      const d = block.data;
      const mapUrl =
        d.mapUrl ?? (d.lat != null && d.lng != null ? `https://www.google.com/maps?q=${d.lat},${d.lng}` : null);
      return (
        <Section title={block.data.title} narrow>
          <div className="space-y-2 rounded-3xl p-6" style={{ backgroundColor: "var(--inv-accent)" }}>
            <MapPin aria-hidden className="mx-auto size-7" style={{ color: "var(--inv-primary)" }} />
            {(d.venueName ?? data.event.venueName) && <p className="text-xl font-semibold">{d.venueName ?? data.event.venueName}</p>}
            {(d.address ?? data.event.venueAddress) && <p>{d.address ?? data.event.venueAddress}</p>}
            {mapUrl && (
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded-full px-6 py-3 font-semibold text-white" style={{ backgroundColor: "var(--inv-primary)" }}>
                {t.openMap}
              </a>
            )}
          </div>
        </Section>
      );
    }
    case "gallery":
      return (block.data.mediaIds ?? []).length ? (
        <Section title={block.data.title}>
          <ul className="grid grid-cols-2 gap-3">
            {(block.data.mediaIds ?? []).map((id) => {
              const m = data.media[id];
              return m ? (
                <li key={id} className="aspect-square overflow-hidden rounded-3xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumbUrl ?? m.url} alt="" loading="lazy" className="size-full object-cover" />
                </li>
              ) : null;
            })}
          </ul>
        </Section>
      ) : null;
    case "dress_code":
      return (
        <Section title={block.data.title} narrow>
          <Paragraph text={block.data.text} />
          {(block.data.colors ?? []).length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm opacity-70">{t.dressColors}</p>
              <ul className="flex justify-center gap-2">
                {(block.data.colors ?? []).map((c) => (
                  <li key={c} className="size-10 rounded-full border border-black/10" style={{ backgroundColor: c }} title={c} />
                ))}
              </ul>
            </div>
          )}
        </Section>
      );
    case "rsvp":
      return (
        <Section title={block.data.title} narrow>
          <Paragraph text={block.data.text} />
          <div className="mt-5 text-left">
            <RsvpForm
              data={data}
              block={block.data}
              t={t}
              locale={locale}
              guestToken={guestToken}
              onSaved={onRsvpSaved}
              readOnly={readOnlyRsvp}
            />
          </div>
        </Section>
      );
    case "gifts":
      return (
        <Section title={block.data.title} narrow>
          <Paragraph text={block.data.text} />
        </Section>
      );
    case "contacts":
      return (
        <Section title={block.data.title}>
          <ul className="space-y-3">
            {(block.data.items ?? []).map((c, idx) => (
              <li key={idx} className="flex items-center gap-3 rounded-3xl p-4" style={{ backgroundColor: "var(--inv-accent)" }}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{c.name}</span>
                  {c.role && <span className="block text-sm opacity-80">{c.role}</span>}
                </span>
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-white" style={{ backgroundColor: "var(--inv-primary)" }}>
                  <Phone aria-hidden className="size-4" />
                  {c.phone}
                </a>
              </li>
            ))}
          </ul>
        </Section>
      );
    case "video":
      return (
        <Section title={block.data.title} narrow>
          <a href={block.data.url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full px-6 py-3 font-semibold text-white" style={{ backgroundColor: "var(--inv-primary)" }}>
            {t.watch}
          </a>
        </Section>
      );
    case "custom_text":
      return (
        <Section title={block.data.title} narrow>
          <Paragraph text={block.data.text} />
        </Section>
      );
  }
}

function Countdown({ date, time, t }: { date: string; time: string; t: InvTexts }) {
  // Toshkent vaqti (UTC+5) bilan hisoblanadi: tashrif buyuruvchining zonasi taʼsir qilmasin
  const target = new Date(`${date}T${time.slice(0, 8)}+05:00`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null) return <div className="h-24" />;
  const left = Math.max(0, Math.floor((target - now) / 1000));
  if (left === 0) return <p className="text-xl font-semibold">{t.started}</p>;
  const parts = [
    [Math.floor(left / 86400), t.days],
    [Math.floor((left % 86400) / 3600), t.hours],
    [Math.floor((left % 3600) / 60), t.minutes],
    [left % 60, t.seconds],
  ] as const;
  return (
    <ul className="grid grid-cols-4 gap-2">
      {parts.map(([value, label]) => (
        <li key={label} className="rounded-3xl py-4" style={{ backgroundColor: "var(--inv-accent)" }}>
          <span className="block text-3xl font-bold tabular-nums" style={{ color: "var(--inv-primary)" }}>{value}</span>
          <span className="block text-xs opacity-80">{label}</span>
        </li>
      ))}
    </ul>
  );
}

