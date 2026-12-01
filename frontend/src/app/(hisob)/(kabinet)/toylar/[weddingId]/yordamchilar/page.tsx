"use client";

import { useParams } from "next/navigation";
import { TeamView } from "./team-view";

export default function TeamPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <TeamView weddingId={weddingId} />;
}
