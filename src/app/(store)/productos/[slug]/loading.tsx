export default function Loading() {
  return (
    <div className="mx-auto grid max-w-[1320px] gap-8 px-4 pt-12 pb-20 sm:px-[clamp(16px,4vw,48px)] lg:grid-cols-[1.15fr_1fr] lg:gap-16" aria-busy="true">
      <div className="ib-skeleton aspect-[4/5] rounded-[2px]" />
      <div className="flex flex-col gap-5">
        <div className="ib-skeleton h-14 w-3/4 rounded" />
        <div className="ib-skeleton h-6 w-1/3 rounded" />
        <div className="ib-skeleton mt-6 h-11 w-2/3 rounded-full" />
        <div className="ib-skeleton h-11 w-1/2 rounded-full" />
        <div className="ib-skeleton mt-4 h-13 w-full rounded-full" />
      </div>
    </div>
  );
}
