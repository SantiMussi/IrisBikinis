import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImagesManager } from "@/components/admin/products/images-manager";
import { OptionsEditor } from "@/components/admin/products/options-editor";
import { ArchivedNotice, ComponentsPicker, DeleteProduct, SizeGuideEditor } from "@/components/admin/products/product-extras";
import { ProductForm } from "@/components/admin/products/product-form";
import { VariantsTable } from "@/components/admin/products/variants-table";
import { Badge, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { getProductForEdit, listComponentCandidates, listTaxonomiesForSelect } from "@/server/catalog/admin";
import { STATUS_LABELS } from "@/server/db/enums";
import { getSettings } from "@/server/settings";
import {
  deleteImageAction,
  deleteProductAction,
  moveImageAction,
  saveComponentsAction,
  saveOptionsAction,
  saveSizeGuideAction,
  saveVariantsAction,
  updateImageAction,
  updateProductAction,
  unarchiveProductAction,
  uploadImagesAction,
} from "../actions";

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creado?: string; archivado?: string; desarchivado?: string; fotos?: string }>;
}) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [data, taxonomies, orderSettings, flags] = await Promise.all([
    getProductForEdit(id),
    listTaxonomiesForSelect(),
    getSettings("orders"),
    searchParams,
  ]);
  if (!data) notFound();
  const { product } = data;
  const composed = product.kind === "SET" && product.setMode === "COMPOSED";
  const candidates = composed ? await listComponentCandidates(id) : [];
  const colorValues = data.options
    .filter((o) => o.isColor)
    .flatMap((o) => o.values.map((v) => ({ id: v.id, label: v.label })));
  const statusTone = product.status === "ACTIVE" ? "green" : product.status === "DRAFT" ? "gray" : "amber";

  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <PageHeader
        back={{ href: "/admin/productos", label: "Productos" }}
        eyebrow="Producto"
        title={product.name}
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={statusTone}>{STATUS_LABELS[product.status]}</Badge>
            {product.status === "ACTIVE" && (
              <Link href={`/productos/${product.slug}`} target="_blank" className="text-sm underline underline-offset-4">
                Ver en la tienda
              </Link>
            )}
          </div>
        }
      />

      {flags.creado && (
        <p role="status" className="rounded-xl bg-laguna-clara/60 px-4 py-3 text-sm">
          Producto creado. Ahora sumá {composed ? "las partes del conjunto" : "talles, colores y stock"}
          {data.images.length ? "" : " y las fotos"}. Cuando esté listo, cambiale el estado a “Publicado”.
        </p>
      )}
      {flags.fotos === "error" && (
        <p role="alert" className="rounded-xl bg-concha/40 px-4 py-3 text-sm">
          El producto se creó, pero alguna foto no se pudo guardar. Probá subirla de nuevo en la sección Fotos: ahí te dice el motivo.
        </p>
      )}
      {flags.archivado && product.status === "ARCHIVED" && (
        <p role="status" className="rounded-xl bg-concha/40 px-4 py-3 text-sm">
          Este producto ya tiene ventas, así que se archivó en lugar de borrarse.
        </p>
      )}
      {product.status === "ARCHIVED" && <ArchivedNotice action={unarchiveProductAction.bind(null, id)} />}
      {flags.desarchivado && product.status !== "ARCHIVED" && (
        <p role="status" className="rounded-xl bg-laguna-clara/60 px-4 py-3 text-sm">
          {product.status === "ACTIVE" ? "Listo, el producto volvió a la tienda." : "Listo, el producto quedó como borrador. Publicalo cuando quieras desde Estado."}
        </p>
      )}

      {composed ? (
        <ComponentsPicker
          action={saveComponentsAction.bind(null, id)}
          candidates={candidates}
          selected={data.components.map((c) => c.id)}
        />
      ) : (
        <>
          <OptionsEditor
            key={data.options.map((o) => `${o.id}:${o.values.map((v) => v.id).join(",")}`).join("|")}
            action={saveOptionsAction.bind(null, id)}
            initial={data.options}
          />
          <VariantsTable
            key={data.variants.map((v) => v.id).join(",")}
            action={saveVariantsAction.bind(null, id)}
            initial={data.variants}
            basePrice={product.price}
            lowStock={orderSettings.lowStockThreshold}
          />
        </>
      )}

      <ImagesManager
        images={data.images}
        colorValues={colorValues}
        uploadAction={uploadImagesAction.bind(null, id)}
        updateAction={updateImageAction}
        deleteAction={deleteImageAction}
        moveAction={moveImageAction}
      />

      <ProductForm
        key={product.status}
        action={updateProductAction.bind(null, id)}
        initial={{
          name: product.name,
          slug: product.slug,
          kind: product.kind,
          status: product.status,
          setMode: product.setMode,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          categoryId: product.categoryId,
          collectionIds: data.collectionIds,
          description: product.description ?? "",
          details: product.details ?? "",
          isFeatured: product.isFeatured,
          isNew: product.isNew,
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
        }}
        categories={taxonomies.categories}
        collections={taxonomies.collections}
        submitLabel="Guardar cambios"
      />

      <SizeGuideEditor action={saveSizeGuideAction.bind(null, id)} initial={product.sizeGuide ?? null} />
      {product.status !== "ARCHIVED" && <DeleteProduct action={deleteProductAction.bind(null, id)} />}
    </div>
  );
}
