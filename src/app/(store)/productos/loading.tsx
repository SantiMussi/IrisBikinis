import { ProductGridSkeleton } from "@/components/store/product-card";

export default function Loading() {
  return (
    <div className="mx-auto flex max-w-[1320px] flex-col gap-8 px-4 pt-10 pb-24 sm:px-[clamp(16px,4vw,48px)]">
      <div className="ib-skeleton h-16 w-2/3 max-w-md rounded" />
      <ProductGridSkeleton />
    </div>
  );
}
