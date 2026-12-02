"use client";

import { useParams } from "next/navigation";
import { TimelineView } from "./timeline-view";

export default function TimelinePage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <TimelineView weddingId={weddingId} />;
}
