"use client";

import { useState } from "react";
import { Minus, Plus, Search, UserPlus, UsersRound } from "lucide-react";
import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { PhoneField } from "@/components/app/phone-field";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { RsvpBadge, type RsvpState } from "@/components/app/rsvp-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { guests, guestStats } from "../../namuna";

type Filter = RsvpState | "all";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Hammasi" },
  { value: "attending", label: "Keladi" },
  { value: "none", label: "Javob yoʻq" },
  { value: "maybe", label: "Aniq emas" },
  { value: "declined", label: "Kelmaydi" },
];

function AddGuest() {
  const [phone, setPhone] = useState("");
  const [people, setPeople] = useState(2);
  return (
    <ResponsiveSheet
      title="Yangi mehmon"
      description="Telefon raqamni keyin yozsangiz ham boʻladi."
      trigger={
        <Button size="lg">
          <UserPlus aria-hidden />
          Mehmon qoʻshish
        </Button>
      }
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="name" className="text-base">
              Ism va familiya
            </FieldLabel>
            <Input id="name" placeholder="Masalan: Akmal Karimov" />
          </Field>
          <Field>
            <FieldLabel htmlFor="phone" className="text-base">
              Telefon
            </FieldLabel>
            <PhoneField id="phone" value={phone} onChange={setPhone} />
          </Field>
          <div role="group" aria-labelledby="people-label" className="flex items-center justify-between gap-3">
            <p id="people-label" className="font-semibold">
              Necha kishi taklif qilinadi
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Kamaytirish"
                disabled={people <= 1}
                onClick={() => setPeople(people - 1)}
              >
                <Minus aria-hidden />
              </Button>
              <output className="w-10 text-center text-2xl font-bold tabular-nums">{people}</output>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Koʻpaytirish"
                disabled={people >= 20}
                onClick={() => setPeople(people + 1)}
              >
                <Plus aria-hidden />
              </Button>
            </div>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled>
            Saqlash
          </Button>
          <p className="text-center text-sm text-muted-foreground">Namunada saqlash oʻchirilgan.</p>
        </FieldGroup>
      </form>
    </ResponsiveSheet>
  );
}

function Initial({ name }: { name: string }) {
  return (
    <Avatar className="size-12">
      <AvatarFallback className="bg-primary-soft text-lg font-bold text-primary-ink">{name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  );
}

export function GuestList({ initialQuery }: { initialQuery: string }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState(initialQuery);
  const shown = guests.filter(
    (g) => (filter === "all" || g.state === filter) && g.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Mehmonlar"
        hint={`${guestStats.total} ta taklifnoma, ${guestStats.attendingPeople} kishi keladi`}
        action={<AddGuest />}
      />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative xl:w-80">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input
            aria-label="Mehmonni ismi boʻyicha qidirish"
            placeholder="Ismi boʻyicha qidiring"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 pl-12 shadow-soft"
          />
        </div>
        <ToggleGroup
          type="single"
          value={filter}
          // Tanlangan tugma qayta bosilsa boʻsh qiymat keladi: tanlov saqlanadi
          onValueChange={(value) => value && setFilter(value as Filter)}
          aria-label="Javob boʻyicha saralash"
          spacing={2}
          className="flex w-full flex-wrap xl:w-auto"
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem
              key={f.value}
              value={f.value}
              className="h-11 rounded-full bg-card px-4 text-base font-semibold shadow-soft data-[state=on]:bg-primary data-[state=on]:text-white"
            >
              {f.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {shown.length === 0 ? (
        <Panel>
          <EmptyState
            icon={UsersRound}
            title="Mehmon topilmadi"
            text="Boshqa ism yozing yoki saralashni bekor qiling."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
              >
                Hammasini koʻrsatish
              </Button>
            }
          />
        </Panel>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {shown.map((g) => (
              <li key={g.name} className="flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft">
                <Initial name={g.name} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{g.name}</p>
                  <p className="text-sm text-muted-foreground">{g.group}</p>
                  <div className="mt-1.5">
                    <RsvpBadge state={g.state} people={g.people} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <Panel className="hidden md:block">
            <Table className="text-base">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Mehmon</TableHead>
                  <TableHead className="hidden lg:table-cell">Guruh</TableHead>
                  <TableHead className="pr-5 text-right">Javobi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((g) => (
                  <TableRow key={g.name}>
                    <TableCell className="py-3 pl-5 whitespace-normal">
                      <span className="flex items-center gap-3">
                        <Initial name={g.name} />
                        <span>
                          <span className="block font-semibold">{g.name}</span>
                          <span className="block text-sm text-muted-foreground lg:hidden">{g.group}</span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">{g.group}</TableCell>
                    <TableCell className="pr-5 text-right">
                      <RsvpBadge state={g.state} people={g.people} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </>
      )}
    </>
  );
}
