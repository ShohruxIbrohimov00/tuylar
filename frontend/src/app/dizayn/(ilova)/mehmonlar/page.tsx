import { GuestList } from "./guest-list";

export default async function SampleGuestsPage({ searchParams }: PageProps<"/dizayn/mehmonlar">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  // key: bosh sahifadagi qidiruvdan qayta kelinganda roʻyxat yangi soʻz bilan ochiladi
  return <GuestList key={query} initialQuery={query} />;
}
