"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/app/page-header";
import { ErrorScreen, LoadingScreen } from "@/components/app/status-screen";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMe } from "@/lib/api/hooks";
import { AuditTab } from "./audit-tab";
import { CategoriesTab } from "./categories-tab";
import { ReviewsTab } from "./reviews-tab";
import { StatsTab } from "./stats-tab";
import { UsersTab } from "./users-tab";
import { VendorsTab } from "./vendors-tab";

export function AdminView() {
  const t = useTranslations("admin");
  const me = useMe();
  const tab = useSearchParams().get("tab");
  if (me.isError) return <ErrorScreen message={t("noAccess")} />;
  if (!me.data) return <LoadingScreen />;
  const role = me.data.role;
  if (role !== "admin" && role !== "moderator") return <ErrorScreen message={t("noAccess")} />;
  const isAdmin = role === "admin";

  return (
    <>
      <PageHeader title={t("title")} hint={t("hint")} />
      <Tabs defaultValue={tab ?? "stats"}>
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="stats">{t("tabs.stats")}</TabsTrigger>
          <TabsTrigger value="vendors">{t("tabs.vendors")}</TabsTrigger>
          <TabsTrigger value="reviews">{t("tabs.reviews")}</TabsTrigger>
          <TabsTrigger value="users">{t("tabs.users")}</TabsTrigger>
          {isAdmin && <TabsTrigger value="categories">{t("tabs.categories")}</TabsTrigger>}
          <TabsTrigger value="audit">{t("tabs.audit")}</TabsTrigger>
        </TabsList>
        <TabsContent value="stats"><StatsTab /></TabsContent>
        <TabsContent value="vendors"><VendorsTab /></TabsContent>
        <TabsContent value="reviews"><ReviewsTab /></TabsContent>
        <TabsContent value="users"><UsersTab isAdmin={isAdmin} selfId={me.data.id} /></TabsContent>
        {isAdmin && <TabsContent value="categories"><CategoriesTab /></TabsContent>}
        <TabsContent value="audit"><AuditTab /></TabsContent>
      </Tabs>
    </>
  );
}
