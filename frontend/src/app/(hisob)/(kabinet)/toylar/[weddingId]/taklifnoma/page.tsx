"use client";

import { useParams } from "next/navigation";
import { InvitationBuilder } from "./builder";

export default function InvitationPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <InvitationBuilder weddingId={weddingId} />;
}
