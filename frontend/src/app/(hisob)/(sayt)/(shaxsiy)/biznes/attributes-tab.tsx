"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/app/panel";
import { AttributeFields, cleanValues } from "@/components/market/attribute-fields";
import { Button } from "@/components/ui/button";
import { useSetAttributes } from "@/lib/api/business";
import type { Schemas } from "@/lib/api/client";
import type { AttrDef, AttrValues, ProfileLayout } from "@/lib/attributes";
import { useErrorText } from "@/lib/use-error-text";

/** Bo'limga xos xususiyatlar: qo'shiqchida janr/tillar, fotografda uslub/muddat, to'yxonada oshxona/shartlar... */
export function AttributesTab({ vendor, defs, layout }: { vendor: Schemas["VendorOwnerOut"]; defs: AttrDef[]; layout: ProfileLayout }) {
  const t = useTranslations("biz.at");
  const tc = useTranslations("common");
  const errorText = useErrorText();
  const save = useSetAttributes();
  const [values, setValues] = useState<AttrValues>(vendor.attributes ?? {});
  const [saved, setSaved] = useState(false);
  const missing = vendor.missing.filter((m) => m.startsWith("attr:")).map((m) => m.slice(5));
  const required = defs.filter((d) => d.required).map((d) => d.key);
  const stillMissing = required.filter((k) => values[k] === undefined);

  return (
    <div className="mt-3">
      <Panel title={t(`title.${layout}`)}>
        <div className="space-y-5 px-5 pb-5">
          <p className="text-muted-foreground">{t("hint")}</p>
          <AttributeFields
            defs={defs}
            values={values}
            onChange={(v) => {
              setValues(v);
              setSaved(false);
            }}
            idPrefix="va"
            missing={missing.filter((k) => stillMissing.includes(k))}
          />
          {save.isError && <p role="alert" className="font-semibold text-destructive">{errorText(save.error)}</p>}
          {saved && <p role="status" className="font-semibold text-primary-ink">{t("saved")}</p>}
          <Button
            size="lg"
            disabled={save.isPending}
            onClick={() => save.mutate(cleanValues(values) as Record<string, never>, { onSuccess: () => setSaved(true) })}
          >
            {save.isPending ? tc("saving") : tc("save")}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
