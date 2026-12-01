"use client";

import { useState } from "react";
import { Camera, CircleAlert, MicVocal, Plus, Shirt, Utensils, type LucideIcon } from "lucide-react";
import { MoneyBar } from "@/components/app/money-bar";
import { MoneyField } from "@/components/app/money-field";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/app/panel";
import { ResponsiveSheet } from "@/components/app/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatSom, formatSomShort } from "@/lib/format";
import { categories, money } from "../../namuna";

const ICONS: LucideIcon[] = [Utensils, Camera, Shirt, MicVocal];

function AddExpense() {
  const [amount, setAmount] = useState<number | null>(null);
  return (
    <ResponsiveSheet
      title="Yangi xarajat"
      description="Nimaga va qancha pul ketishini yozing."
      trigger={
        <Button size="lg">
          <Plus aria-hidden />
          Xarajat qoʻshish
        </Button>
      }
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="title" className="text-base">
              Nima uchun
            </FieldLabel>
            <Input id="title" placeholder="Masalan: fotograf" />
          </Field>
          <Field>
            <FieldLabel htmlFor="amount" className="text-base">
              Qancha
            </FieldLabel>
            <MoneyField id="amount" value={amount} onChange={setAmount} />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled>
            Saqlash
          </Button>
          <p className="text-center text-sm text-muted-foreground">Namunada saqlash oʻchirilgan.</p>
        </FieldGroup>
      </form>
    </ResponsiveSheet>
  );
}

function Status({ over, limit }: { over: number; limit: number }) {
  return over > 0 ? (
    <span className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
      <CircleAlert aria-hidden className="size-4 shrink-0" />
      Ajratilgandan {formatSom(over)} oshdi
    </span>
  ) : (
    <span className="text-sm text-muted-foreground">Ajratilgan: {formatSom(limit)}</span>
  );
}

export default function SampleExpensesPage() {
  return (
    <>
      <PageHeader title="Xarajatlar" hint="Qancha ketadi va qanchasi toʻlandi" action={<AddExpense />} />

      <section aria-label="Umumiy hisob" className="rounded-3xl bg-primary p-5 text-white shadow-nav md:p-7">
        <p className="text-white/90">Shu paytgacha toʻlandi</p>
        <p className="mt-1 text-4xl font-bold">{formatSomShort(money.paid)}</p>
        <MoneyBar
          value={money.paid}
          total={money.expected}
          label="Toʻlangan qism"
          className="mt-4 bg-white/30 [&>[data-slot=progress-indicator]]:bg-white"
        />
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <dt className="text-sm text-white/90">Jami ketadi</dt>
            <dd className="text-xl font-bold">{formatSomShort(money.expected)}</dd>
          </div>
          <div>
            <dt className="text-sm text-white/90">Yana toʻlash kerak</dt>
            <dd className="text-xl font-bold">{formatSomShort(money.remaining)}</dd>
          </div>
        </dl>
      </section>

      {/* Telefon: har boʻlim alohida karta */}
      <ul className="space-y-3 md:hidden">
        {categories.map((c, i) => {
          const Icon = ICONS[i];
          return (
            <li key={c.name} className="space-y-3 rounded-3xl bg-card p-4 shadow-soft">
              <div className="flex items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
                  <Icon aria-hidden className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-lg font-bold tabular-nums">{formatSom(c.expected)}</p>
                </div>
              </div>
              <MoneyBar value={c.expected} total={c.limit} label={`${c.name}: ajratilgan puldan ishlatilgan qism`} />
              <Status over={c.expected - c.limit} limit={c.limit} />
              <p className="text-sm text-muted-foreground">Toʻlandi: {formatSom(c.paid)}</p>
            </li>
          );
        })}
      </ul>

      {/* Planshet va kompyuter: jadval */}
      <Panel title="Boʻlimlar boʻyicha" className="hidden md:block">
        <Table className="text-base">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Boʻlim</TableHead>
              <TableHead className="text-right">Ketadi</TableHead>
              <TableHead className="pr-5 text-right lg:pr-3">Toʻlandi</TableHead>
              <TableHead className="hidden w-80 pr-5 lg:table-cell">Holat</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((c, i) => {
              const Icon = ICONS[i];
              const over = c.expected - c.limit;
              return (
                <TableRow key={c.name}>
                  <TableCell className="py-4 pl-5 whitespace-normal">
                    <span className="flex items-center gap-3 font-semibold">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <span>
                        {c.name}
                        {over > 0 && (
                          <span className="block text-sm text-destructive lg:hidden">Limitdan oshdi</span>
                        )}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{formatSom(c.expected)}</TableCell>
                  <TableCell className="pr-5 text-right tabular-nums lg:pr-3">{formatSom(c.paid)}</TableCell>
                  <TableCell className="hidden space-y-2 pr-5 whitespace-normal lg:table-cell">
                    <MoneyBar value={c.expected} total={c.limit} label={`${c.name}: ajratilgan puldan ishlatilgan qism`} />
                    <Status over={over} limit={c.limit} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Panel>
    </>
  );
}
