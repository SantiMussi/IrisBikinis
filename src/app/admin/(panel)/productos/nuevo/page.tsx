import type { Metadata } from "next";
import { ProductForm, emptyProduct } from "@/components/admin/products/product-form";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { listTaxonomiesForSelect } from "@/server/catalog/admin";
import { createProductAction } from "../actions";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NewProductPage() {
  await requireAdmin();
  const { categories, collections } = await listTaxonomiesForSelect();
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <PageHeader back={{ href: "/admin/productos", label: "Productos" }} title="Nuevo producto" />
      <p className="text-sm text-marea-suave">
        Cargá los datos básicos y, si querés, las fotos. Después sumás talles, colores y stock.
      </p>
      <ProductForm
        action={createProductAction}
        initial={emptyProduct}
        categories={categories}
        collections={collections}
        submitLabel="Crear y seguir"
        withPhotos
      />
    </div>
  );
}
