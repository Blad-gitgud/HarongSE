import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <main className="content-container route-loading" aria-busy="true">
      <p className="visually-hidden" role="status">Loading page content…</p>
      <Skeleton className="route-loading-heading" />
      <Skeleton className="route-loading-content card" />
    </main>
  );
}
