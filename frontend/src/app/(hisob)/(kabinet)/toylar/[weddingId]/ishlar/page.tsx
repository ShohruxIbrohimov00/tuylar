"use client";

import { useParams } from "next/navigation";
import { TasksView } from "./tasks-view";

export default function TasksPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <TasksView weddingId={weddingId} />;
}
