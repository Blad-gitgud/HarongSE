import { CompareView } from "@/components/listings/CompareView";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = await searchParams;
  const value = Array.isArray(search.ids) ? search.ids[0] : search.ids;
  const initialIds = value === undefined
    ? undefined
    : [...new Set(value.split(",").filter(Boolean))].slice(0, 3);
  return <CompareView initialIds={initialIds} />;
}
