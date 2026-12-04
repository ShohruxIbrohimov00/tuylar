"use client";

import dynamic from "next/dynamic";

export const Map = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse rounded-2xl bg-secondary" />,
});
