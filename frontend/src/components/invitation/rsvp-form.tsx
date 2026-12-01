"use client";

import { useState } from "react";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import type { PublicInvitation } from "./invitation-view";
import type { InvLocale, InvTexts } from "./texts";

type Rsvp = NonNullable<Schemas["PublicGuest"]["rsvp"]>;
type Status = "attending" | "declined" | "maybe";

const btn = "rounded-full px-5 py-3 font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-black/20 disabled:opacity-60";

export function RsvpForm({
  data,
  block,
  t,
  locale,
  guestToken,
  onSaved,
  readOnly,
}: {
  data: PublicInvitation;
  block: Schemas["RsvpData"];
  t: InvTexts;
  locale: InvLocale;
  guestToken: string | null;
  onSaved?: (guest: Schemas["PublicGuest"]) => void;
  readOnly?: boolean;
}) {
  const guest = data.guest;
  const [current, setCurrent] = useState<Rsvp | null>(guest?.rsvp ?? null);
  const [editing, setEditing] = useState(!guest?.rsvp);
  const [status, setStatus] = useState<Status>(guest?.rsvp?.status ?? "attending");
  const [people, setPeople] = useState(guest?.rsvp?.partySize || guest?.maxPartySize || 1);
  const [diet, setDiet] = useState(guest?.rsvp?.dietaryNote ?? "");
  const [message, setMessage] = useState(guest?.rsvp?.message ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [thanks, setThanks] = useState(false);

  const deadline = data.rsvp.deadline ? t.deadline.replace("{date}", formatDate(data.rsvp.deadline, locale)) : null;

  if (!data.rsvp.enabled) return null;
  if (!guest || !guestToken) {
    return <p className="rounded-3xl p-4 text-center" style={{ backgroundColor: "var(--inv-accent)" }}>{t.needPersonal}</p>;
  }
  if (!data.rsvp.isOpen && !current) return <p className="text-center font-semibold">{t.closed}</p>;

  const label = { attending: t.rsvpAttending, maybe: t.rsvpMaybe, declined: t.rsvpDeclined } as const;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly || !guestToken) return;
    setPending(true);
    setError("");
    try {
      const out = await unwrap(
        api.POST("/api/v1/public/invitations/{slug}/rsvp", {
          params: { path: { slug: data.slug } },
          body: {
            guestToken,
            status,
            partySize: status === "declined" ? 0 : people,
            dietaryNote: block.askDietary && diet.trim() ? diet.trim() : null,
            message: block.askMessage && message.trim() ? message.trim() : null,
          },
        }),
      );
      setCurrent(out.rsvp ?? null);
      setEditing(false);
      setThanks(true);
      onSaved?.(out);
    } catch (err) {
      setError(err instanceof ApiError && err.message ? err.message : t.error);
    } finally {
      setPending(false);
    }
  }

  if (!editing && current) {
    return (
      <div role="status" className="space-y-3 rounded-3xl p-5 text-center" style={{ backgroundColor: "var(--inv-accent)" }}>
        {thanks && <p className="font-semibold">{t.thanks}</p>}
        <p className="text-sm opacity-80">{t.yourAnswer}</p>
        <p className="text-xl font-bold" style={{ color: "var(--inv-primary)" }}>
          {current.status === "attending" ? `${t.attending}: ${current.partySize}` : current.status === "maybe" ? t.maybe : t.declined}
        </p>
        {data.rsvp.isOpen && (
          <button type="button" className={btn} style={{ backgroundColor: "var(--inv-primary)", color: "#fff" }} onClick={() => setEditing(true)}>
            {t.change}
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {deadline && <p className="text-center text-sm opacity-80">{deadline}</p>}
      <div role="group" className="flex flex-wrap justify-center gap-2">
        {(["attending", "maybe", "declined"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            className={btn}
            style={status === s ? { backgroundColor: "var(--inv-primary)", color: "#fff" } : { backgroundColor: "var(--inv-accent)" }}
            onClick={() => setStatus(s)}
          >
            {label[s]}
          </button>
        ))}
      </div>
      {status !== "declined" && guest.maxPartySize > 1 && (
        <label className="block space-y-1">
          <span className="font-semibold">{t.people}</span>
          <select value={people} onChange={(e) => setPeople(Number(e.target.value))} className="h-12 w-full rounded-full border border-black/15 bg-white px-4 text-black">
            {Array.from({ length: guest.maxPartySize }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      {block.askDietary && (
        <label className="block space-y-1">
          <span className="font-semibold">{t.dietary}</span>
          <input value={diet} maxLength={300} onChange={(e) => setDiet(e.target.value)} className="h-12 w-full rounded-full border border-black/15 bg-white px-4 text-black" />
        </label>
      )}
      {block.askMessage && (
        <label className="block space-y-1">
          <span className="font-semibold">{t.message}</span>
          <textarea value={message} maxLength={1000} rows={3} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-3xl border border-black/15 bg-white px-4 py-3 text-black" />
        </label>
      )}
      {error && <p role="alert" className="text-center font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={pending || readOnly} className={`${btn} w-full text-lg`} style={{ backgroundColor: "var(--inv-primary)", color: "#fff" }}>
        {pending ? t.sending : t.send}
      </button>
    </form>
  );
}
