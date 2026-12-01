"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import { MoneyField } from "@/components/app/money-field";
import { Panel } from "@/components/app/panel";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/lib/api/errors";
import { useRegions } from "@/lib/api/hooks";
import { useErrorText } from "@/lib/use-error-text";
import { weddingSchema, type WeddingValues } from "./wedding-schema";

type ErrorKey = "required" | "tooLong" | "guestRange" | "dateInvalid" | "serverField";
type TextName = "brideName" | "groomName" | "eventDate" | "eventTime" | "venueName" | "venueAddress" | "guestEstimate";

export function WeddingForm({
  defaultValues,
  submitLabel,
  pendingLabel,
  dateHint,
  onSubmit,
  onDirty,
}: {
  defaultValues: WeddingValues;
  submitLabel: string;
  pendingLabel: string;
  /** Tahrirlashda: sana oʻzgarsa vazifa muddatlari qayta hisoblanadi */
  dateHint?: string;
  onSubmit: (values: WeddingValues) => Promise<unknown>;
  onDirty?: () => void;
}) {
  const t = useTranslations("form");
  const locale = useLocale();
  const regions = useRegions();
  const errorText = useErrorText();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<WeddingValues>({ resolver: zodResolver(weddingSchema), defaultValues });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      const fields = error instanceof ApiError ? error.fieldNames.filter((f) => f in values) : [];
      fields.forEach((f) => setError(f as keyof WeddingValues, { message: "serverField" }));
      if (fields.length === 0) setError("root", { message: errorText(error) });
    }
  });

  const message = (key?: string) => (key ? t(key as ErrorKey) : undefined);

  function textField(field: TextName, props: React.ComponentProps<typeof Input> = {}, hint?: string) {
    const error = errors[field]?.message;
    return (
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={field} className="text-base">
          {t(field)}
        </FieldLabel>
        <Input id={field} aria-invalid={Boolean(error)} {...props} {...register(field)} />
        {hint && <FieldDescription>{hint}</FieldDescription>}
        {error && <FieldError className="text-base">{message(error)}</FieldError>}
      </Field>
    );
  }

  return (
    <form noValidate onSubmit={submit} onChange={onDirty} className="flex flex-col gap-4">
      <Panel title={t("couple")}>
        <FieldGroup className="gap-4 px-5 pt-1 pb-5 sm:grid sm:grid-cols-2">
          {textField("brideName", { autoComplete: "off" })}
          {textField("groomName", { autoComplete: "off" })}
        </FieldGroup>
      </Panel>

      <Panel title={t("when")}>
        <FieldGroup className="gap-4 px-5 pt-1 pb-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {textField("eventDate", { type: "date" }, dateHint)}
            {textField("eventTime", { type: "time" })}
          </div>
          <Field data-invalid={errors.regionId ? true : undefined}>
            <FieldLabel htmlFor="regionId" className="text-base">
              {t("region")}
            </FieldLabel>
            <Controller
              control={control}
              name="regionId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    // Roʻyxat yuklanishidan oldin Radix boʻsh qiymat yuborishi mumkin
                    if (!value) return;
                    field.onChange(value);
                    onDirty?.();
                  }}
                  disabled={!regions.data}
                >
                  <SelectTrigger id="regionId" ref={field.ref} className="h-12! w-full rounded-full bg-card px-4 text-base">
                    <SelectValue placeholder={t("regionPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {regions.data?.map((region) => (
                      <SelectItem key={region.id} value={String(region.id)} className="min-h-11 text-base">
                        {region.name[locale]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.regionId && <FieldError className="text-base">{message(errors.regionId.message)}</FieldError>}
          </Field>
          {textField("venueName", { placeholder: t("venueNamePlaceholder") })}
          {textField("venueAddress")}
        </FieldGroup>
      </Panel>

      <Panel title={t("plan")}>
        <FieldGroup className="gap-4 px-5 pt-1 pb-5">
          {textField("guestEstimate", { inputMode: "numeric" })}
          <Field data-invalid={errors.budgetTotal ? true : undefined}>
            <FieldLabel htmlFor="budgetTotal" className="text-base">
              {t("budgetTotal")}
            </FieldLabel>
            <Controller
              control={control}
              name="budgetTotal"
              render={({ field }) => <MoneyField id="budgetTotal" value={field.value} onChange={field.onChange} />}
            />
            {errors.budgetTotal && <FieldError className="text-base">{t("serverField")}</FieldError>}
          </Field>
        </FieldGroup>
      </Panel>

      {errors.root && (
        <p role="alert" className="text-center font-semibold text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? pendingLabel : submitLabel}
      </Button>
    </form>
  );
}
