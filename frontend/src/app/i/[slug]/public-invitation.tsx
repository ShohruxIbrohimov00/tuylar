"use client";

import { useEffect, useState } from "react";
import { InvitationView, type PublicInvitation } from "@/components/invitation/invitation-view";
import { INV_TEXTS } from "@/components/invitation/texts";
import { api, unwrap } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

type State = { kind: "loading" } | { kind: "ok"; data: PublicInvitation; token: string | null } | { kind: "notFound" } | { kind: "error" };

/**
 * Ommaviy taklifnoma. Maʼlumot faqat brauzerdan olinadi: SSR'da barcha mehmonlar bitta IP bilan koʻrinadi,
 * messenjer oldindan koʻrishi esa mehmonni "ochdi" deb belgilab qoʻyardi. Sessiya tiklanmaydi (token yoʻq).
 */
export function PublicInvitationPage({ slug }: { slug: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    const g = new URLSearchParams(window.location.search).get("g");
    unwrap(
      api.GET("/api/v1/public/invitations/{slug}", {
        params: { path: { slug }, query: g ? { g } : {} },
      }),
    )
      .then((data) => !cancelled && setState({ kind: "ok", data, token: g }))
      .catch((err) => {
        if (cancelled) return;
        setState(err instanceof ApiError && err.status === 404 ? { kind: "notFound" } : { kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (state.kind === "ok") return <InvitationView data={state.data} guestToken={state.token} />;

  // Til nomaʼlum: ikkala tilda koʻrsatiladi
  const text =
    state.kind === "loading"
      ? `${INV_TEXTS.uz.loading} / ${INV_TEXTS.ru.loading}`
      : state.kind === "notFound"
        ? [INV_TEXTS.uz.notFound, INV_TEXTS.ru.notFound]
        : [INV_TEXTS.uz.error, INV_TEXTS.ru.error];
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-6 text-center">
      {Array.isArray(text) ? (
        <div role="alert" className="max-w-sm space-y-3 text-lg">
          {text.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </div>
      ) : (
        <p role="status" className="text-muted-foreground">{text}</p>
      )}
    </main>
  );
}
