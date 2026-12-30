import { createStock } from "@/features/create-stock";
import { editStock } from "@/features/edit-stock";
import { replenishStock } from "@/features/replenish-stock";
import { useCatalog } from "@/entities/catalog";
import { Stock, path } from "@/entities/stock";
import { Failure, useSave } from "@/shared/api";
import { normalize, nowDay } from "@/shared/lib";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
type FormFields = {
  supplierId: string;
  loadingId: string;
  cropId: string;
  price: string;
  priceDate: string;
  total: string;
};
export function useStockForm({
  old: initial,
  mode,
}: {
  old?: Stock;
  mode?: string;
}) {
  const [old] = useState(initial);
  const currentCatalog = useCatalog();
  const [catalog] = useState(currentCatalog);
  const navigate = useNavigate();
  const edit = mode === "edit",
    receive = mode === "receive";
  const [files, attach] = useState<File[]>([]),
    [facts, change] = useState<Record<string, string>>(edit ? old!.facts : {}),
    [snooze, later] = useState(false);
  const { register, handleSubmit, watch, setValue } = useForm<FormFields>({
    defaultValues: {
      cropId: old?.crop.id.toString() || "",
      supplierId: old?.loading.supplierId.toString() || "",
      loadingId: old?.loading.id.toString() || "",
      total: edit ? old?.total : "",
      price: old?.price || "",
      priceDate: edit ? old!.priceDate.slice(0, 10) : nowDay(),
    },
  });
  const values = watch();
  const crop = old?.crop || catalog.crops.find((c) => c.id === +values.cropId);
  const [warning, warn] = useState<Failure | null>(null);
  const save = useSave(
    async ({ form, token }: { form: FormFields; token?: string }) => {
      const details = {
        price: normalize(form.price) || undefined,
        priceDate: form.priceDate,
        confirmPrice: token,
        cropVersion: crop?.version,
        facts: snooze
          ? {}
          : Object.fromEntries(
              (crop?.metrics || []).map((m) => [
                m.id,
                normalize(facts[String(m.id)] || ""),
              ]),
            ),
      };
      try {
        if (!old) return await createStock(form, details, files);
        if (receive)
          return await replenishStock(old, form.total, details, files);
        return await editStock(old, details, files);
      } catch (e) {
        if ((e as Failure).code === "PRICE") warn(e as Failure);
        throw e;
      }
    },
    () => {},
  );
  function submit(form: FormFields, token?: string) {
    save.mutate(
      { form, token },
      { onSuccess: (r) => navigate("/stocks/" + r.id) },
    );
  }
  const back = old ? path(old) : "/stocks";
  return {
    old,
    edit,
    receive,
    files,
    attach,
    facts,
    change,
    snooze,
    later,
    register,
    handleSubmit,
    setValue,
    values,
    crop,
    warning,
    warn,
    save,
    submit,
    back,
    catalog,
  };
}
