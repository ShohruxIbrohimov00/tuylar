import Form from "next/form";
import Link from "next/link";
import {
  Bell,
  CalendarDays,
  CircleCheckBig,
  Heart,
  Mail,
  Search,
  SlidersHorizontal,
  UserCheck,
  UserRoundSearch,
  UsersRound,
  Wallet,
} from "lucide-react";
import { MoneyBar } from "@/components/app/money-bar";
import { Panel } from "@/components/app/panel";
import { StatCard } from "@/components/app/stat-card";
import { Cover } from "@/components/art/cover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatSom, formatSomShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import { guestStats, money, tasks, user, wedding } from "../namuna";

const SHORTCUTS = [
  { label: "Toʻyim", icon: Heart, href: "/dizayn/toy" },
  { label: "Xarajat", icon: Wallet, href: "/dizayn/xarajatlar" },
  { label: "Mehmon", icon: UsersRound, href: "/dizayn/mehmonlar" },
  { label: "Ishlar", icon: CircleCheckBig, href: null },
  { label: "Taklif", icon: Mail, href: null },
];

function SeeAll({ href, label = "Barchasi" }: { href: string; label?: string }) {
  return (
    <Button asChild variant="link" size="sm" className="px-0 text-primary-ink">
      <Link href={href}>{label}</Link>
    </Button>
  );
}

export default function SampleHomePage() {
  return (
    <>
      {/* Telefondagi salomlashish qatori; katta ekranda yuqori panel bor */}
      <div className="flex items-center gap-3 pt-3 md:hidden">
        <Avatar className="size-14">
          <AvatarFallback className="bg-primary-soft text-xl font-bold text-primary-ink">
            {user.name.slice(0, 1)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold">Salom, {user.name}!</h1>
          <p className="text-muted-foreground">Toʻyga {wedding.daysLeft} kun qoldi</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Xabarlar (tez orada)" className="bg-card" disabled>
          <Bell aria-hidden />
        </Button>
      </div>

      <Form action="/dizayn/mehmonlar" className="flex gap-3 md:hidden">
        <div className="relative flex-1">
          <Search aria-hidden className="absolute top-3.5 left-4 size-5 text-muted-foreground" />
          <Input
            name="q"
            aria-label="Mehmon qidirish"
            placeholder="Mehmonni qidiring"
            className="border-0 pl-12 shadow-soft"
          />
        </div>
        <Button asChild size="icon">
          <Link href="/dizayn/mehmonlar" aria-label="Mehmonlarni saralash">
            <SlidersHorizontal aria-hidden />
          </Link>
        </Button>
      </Form>

      <nav aria-label="Tez oʻtish" className="grid grid-cols-5 gap-1 md:hidden">
        {SHORTCUTS.map(({ label, icon: Icon, href }, i) => {
          const content = (
            <>
              <span
                className={cn(
                  "flex size-14 items-center justify-center rounded-full",
                  i === 0 ? "bg-primary text-white shadow-nav" : "bg-card text-muted-foreground shadow-soft",
                )}
              >
                <Icon aria-hidden className="size-6" />
              </span>
              <span className={cn("text-sm font-medium", i === 0 ? "text-primary-ink" : "text-muted-foreground")}>
                {label}
              </span>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="flex flex-col items-center gap-1.5">
              {content}
            </Link>
          ) : (
            <span key={label} aria-disabled title="Tez orada" className="flex flex-col items-center gap-1.5 opacity-55">
              {content}
            </span>
          );
        })}
      </nav>

      {/* Planshet va kompyuter: koʻrsatkichlar qatori */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Toʻygacha" value={`${wedding.daysLeft} kun`} />
        <StatCard icon={Wallet} label="Toʻlandi" value={formatSomShort(money.paid)} tone="green" />
        <StatCard icon={UserCheck} label="Keladi" value={`${guestStats.attendingPeople} kishi`} tone="green" />
        <StatCard icon={UserRoundSearch} label="Javob yoʻq" value={String(guestStats.noResponse)} tone="amber" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[3fr_2fr] xl:items-start">
        <div className="flex flex-col gap-5">
          <section aria-labelledby="wedding-heading">
            <div className="flex items-center justify-between">
              <h2 id="wedding-heading" className="text-xl font-semibold">
                Toʻyingiz
              </h2>
              <SeeAll href="/dizayn/toy" label="Batafsil" />
            </div>
            <Link href="/dizayn/toy" className="group mt-1 block">
              <div className="relative">
                <Cover className="aspect-16/10 rounded-3xl" />
                <span className="absolute top-3 right-3 rounded-full bg-white px-4 py-2 font-bold shadow-soft">
                  {wedding.daysLeft} kun qoldi
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4">
                <div>
                  <p className="text-lg font-semibold group-hover:text-primary-ink">{wedding.couple}</p>
                  <p className="text-muted-foreground">{wedding.venue}</p>
                </div>
                <p className="text-right">
                  <span className="text-xl font-bold">{wedding.shortDate}</span>
                  <span className="text-muted-foreground"> / {wedding.time}</span>
                </p>
              </div>
            </Link>
          </section>

          <Panel title="Navbatdagi ishlar">
            <ul className="divide-y">
              {tasks.map((task, i) => (
                <li key={task.title}>
                  <label htmlFor={`task-${i}`} className="flex min-h-16 cursor-pointer items-center gap-4 px-5 py-3">
                    <Checkbox id={`task-${i}`} className="peer size-7 rounded-full" />
                    <span className="peer-data-[state=checked]:text-muted-foreground peer-data-[state=checked]:line-through">
                      <span className="block text-[1.05rem] font-semibold">{task.title}</span>
                      <span className="block text-sm text-muted-foreground">{task.due}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="flex flex-col gap-5">
          <Panel title="Xarajatlar" action={<SeeAll href="/dizayn/xarajatlar" />}>
            <div className="space-y-3 px-5 pb-5">
              <p>
                <span className="text-3xl font-bold">{formatSomShort(money.paid)}</span>
                <span className="text-muted-foreground"> toʻlandi</span>
              </p>
              <MoneyBar value={money.paid} total={money.expected} label="Toʻlangan qism" />
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Yana toʻlash kerak</dt>
                  <dd className="font-bold tabular-nums">{formatSom(money.remaining)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Ajratilgan pul</dt>
                  <dd className="font-bold tabular-nums">{formatSom(money.total)}</dd>
                </div>
              </dl>
            </div>
          </Panel>

          <Panel title="Mehmonlar" action={<SeeAll href="/dizayn/mehmonlar" />}>
            <dl className="grid grid-cols-3 gap-2 px-5 pb-5 text-center">
              <div className="flex flex-col-reverse rounded-2xl bg-success-soft px-2 py-3 text-success">
                <dt className="text-sm font-semibold">kishi keladi</dt>
                <dd className="text-3xl font-bold">{guestStats.attendingPeople}</dd>
              </div>
              <div className="flex flex-col-reverse rounded-2xl bg-secondary px-2 py-3">
                <dt className="text-sm font-semibold text-muted-foreground">javob yoʻq</dt>
                <dd className="text-3xl font-bold">{guestStats.noResponse}</dd>
              </div>
              <div className="flex flex-col-reverse rounded-2xl bg-destructive-soft px-2 py-3 text-destructive">
                <dt className="text-sm font-semibold">kelmaydi</dt>
                <dd className="text-3xl font-bold">{guestStats.declined}</dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
