import type { Metadata } from "next";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { listCollectionsAdmin } from "@/server/catalog/admin";
import { deleteCollectionAction, saveCollectionAction } from "../taxonomy-actions";

export const metadata: Metadata = { title: "Colecciones" };

export default async function CollectionsPage() {
  await requireAdmin();
  const items = await listCollectionsAdmin();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <PageHeader eyebrow="Catálogo" title="Colecciones" />
      <TaxonomyManager
        items={items}
        save={saveCollectionAction}
        remove={deleteCollectionAction}
        noun={{ singular: "colección", plural: "colecciones" }}
        withCollectionFields
      />
    </div>
  );
}
