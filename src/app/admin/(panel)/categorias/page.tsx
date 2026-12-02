import type { Metadata } from "next";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { listCategoriesAdmin } from "@/server/catalog/admin";
import { deleteCategoryAction, saveCategoryAction } from "../taxonomy-actions";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriesPage() {
  await requireAdmin();
  const items = await listCategoriesAdmin();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <PageHeader eyebrow="Catálogo" title="Categorías" />
      <TaxonomyManager
        items={items}
        save={saveCategoryAction}
        remove={deleteCategoryAction}
        noun={{ singular: "categoría", plural: "categorías" }}
      />
    </div>
  );
}
