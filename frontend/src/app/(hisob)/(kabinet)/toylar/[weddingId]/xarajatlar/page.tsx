"use client";

import { useParams } from "next/navigation";
import { BudgetView } from "./budget-view";

export default function ExpensesPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <BudgetView weddingId={weddingId} />;
}
