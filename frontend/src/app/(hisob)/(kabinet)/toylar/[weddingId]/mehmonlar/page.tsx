"use client";

import { useParams } from "next/navigation";
import { GuestsView } from "./guests-view";

export default function GuestsPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <GuestsView weddingId={weddingId} />;
}
