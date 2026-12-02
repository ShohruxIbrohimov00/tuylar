"use client";

import { useParams } from "next/navigation";
import { VendorsView } from "./vendors-view";

export default function WeddingVendorsPage() {
  const { weddingId } = useParams<{ weddingId: string }>();
  return <VendorsView weddingId={weddingId} />;
}
