"use client";

import Link from "next/link";
import { CalendarDays, ChevronLeft, Clock, MapPin, MessageCircle, Phone, Share2, UsersRound } from "lucide-react";
import { Cover } from "@/components/art/cover";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatSomShort } from "@/lib/format";
import { guests, guestStats, helper, money, wedding } from "../../namuna";

const FACTS = [
  { icon: CalendarDays, value: "20-sen", label: "sana" },
  { icon: Clock, value: wedding.time, label: "vaqt" },
  { icon: UsersRound, value: String(wedding.guestEstimate), label: "mehmon" },
  { icon: MapPin, value: "Toshkent", label: "shahar" },
];

const ROUND = "bg-white text-foreground shadow-soft hover:bg-white/90";

export default function SampleWeddingPage() {
  const attending = guests.filter((g) => g.state === "attending" || g.state === "maybe");
  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="relative">
        <Cover className="h-[46dvh] min-h-72 md:h-96 md:rounded-3xl lg:h-152" />
        <div className="absolute inset-x-4 top-7 flex justify-between md:top-4">
          <Button asChild size="icon" className={`${ROUND} md:invisible`}>
            <Link href="/dizayn" aria-label="Orqaga">
              <ChevronLeft aria-hidden />
            </Link>
          </Button>
          <Button size="icon" className={ROUND} aria-label="Ulashish (tez orada)" disabled>
            <Share2 aria-hidden />
          </Button>
        </div>
      </div>

      {/* Telefonda rasm ustiga koʻtarilib turadigan oq varaq */}
      <div className="relative -mt-8 space-y-5 rounded-t-3xl bg-card px-5 pt-6 pb-2 md:mt-5 md:rounded-3xl md:pb-6 md:shadow-soft lg:mt-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{wedding.couple}</h1>
            <p className="text-muted-foreground">
              {wedding.venue}, {wedding.city}
            </p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-2xl font-bold">{formatSomShort(money.total)}</span>
            <span className="text-sm text-muted-foreground">budjet</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AvatarGroup>
              {attending.map((g) => (
                <Avatar key={g.name} className="size-9">
                  <AvatarFallback className="bg-primary-soft text-sm font-bold text-primary-ink">
                    {g.name.slice(0, 1)}
                  </AvatarFallback>
                </Avatar>
              ))}
              <AvatarGroupCount className="size-9 bg-primary text-xs font-bold text-white">+99</AvatarGroupCount>
            </AvatarGroup>
            <span className="text-muted-foreground">{guestStats.attendingPeople} kishi keladi</span>
          </div>
          <span className="shrink-0 font-bold text-primary-ink">{wedding.daysLeft} kun</span>
        </div>

        <section aria-labelledby="facts-heading" className="space-y-3">
          <h2 id="facts-heading" className="text-xl font-semibold">
            Toʻy haqida
          </h2>
          <ul className="grid grid-cols-4 gap-2">
            {FACTS.map(({ icon: Icon, value, label }) => (
              <li key={label} className="flex flex-col items-center gap-1 rounded-2xl border px-1 py-3 text-center">
                <Icon aria-hidden className="size-6 text-primary" />
                <span className="text-sm leading-tight font-bold">{value}</span>
                <span className="text-xs text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="flex items-center gap-3 rounded-3xl bg-primary-soft p-3">
          <Avatar className="size-14">
            <AvatarFallback className="bg-white text-xl font-bold text-primary-ink">
              {helper.name.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="leading-tight font-semibold">{helper.name}</p>
            <p className="text-sm text-muted-foreground">{helper.role}</p>
          </div>
          <Button asChild size="icon" className="bg-white text-primary hover:bg-white/80">
            <a href={`sms:${helper.phone}`} aria-label={`${helper.name}ga SMS yozish`}>
              <MessageCircle aria-hidden />
            </a>
          </Button>
          <Button asChild size="icon" className="bg-white text-primary hover:bg-white/80">
            <a href={`tel:${helper.phone}`} aria-label={`${helper.name}ga qoʻngʻiroq qilish`}>
              <Phone aria-hidden />
            </a>
          </Button>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button size="lg" className="w-full">
              Taklifnomani ulashish
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Taklifnoma tez orada</DialogTitle>
              <DialogDescription className="text-base">
                Bu namuna. Taklifnoma boʻlimi keyingi bosqichlarda yasaladi.
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
