import type { Listing, ListingType, Report, Street } from "@/types";

export const MIN_GROUP = 5;

export interface AnalyticsFilters {
  street?: Street;
  type?: ListingType;
}

export interface AnalyticsGroup {
  label: string;
  count: number;
  value: number | null;
  suppressed: boolean;
}

export interface AnalyticsSummary {
  suppressed: boolean;
  averagePrice: number;
  vacancyRate: number;
  activeListings: number;
  openReports: number;
  averagePricePerStreet: AnalyticsGroup[];
  vacancyRatePerStreet: AnalyticsGroup[];
  listingsByType: AnalyticsGroup[];
  reportsByCategory: AnalyticsGroup[];
}

function average(items: number[]): number {
  return items.length ? items.reduce((sum, item) => sum + item, 0) / items.length : 0;
}

export function aggregate(
  listings: Listing[],
  reports: Report[],
  filters: AnalyticsFilters = {},
  minimumGroup = MIN_GROUP,
): AnalyticsSummary {
  const selected = listings.filter((listing) =>
    (!filters.street || listing.street === filters.street) &&
    (!filters.type || listing.type === filters.type));
  const visible = selected.filter((listing) => !listing.hidden);
  const suppressed = visible.length < minimumGroup;
  const availableCount = visible.filter((listing) => listing.vacancy === "Available").length;
  const relatedReports = reports.filter((report) =>
    report.listingId && selected.some((listing) => listing.id === report.listingId));
  const makeFilteredGroup = (label: string, count: number, value: number): AnalyticsGroup => {
    const suppressed = count < minimumGroup;
    return { label, count, value: suppressed ? null : value, suppressed };
  };
  const streets = [...new Set(selected.map((listing) => listing.street))];
  const types = [...new Set(selected.map((listing) => listing.type))];
  const categories = [...new Set(relatedReports.flatMap((report) => report.reason))];

  const summary: AnalyticsSummary = {
    suppressed,
    averagePrice: suppressed ? 0 : average(visible.map((listing) => listing.price)),
    vacancyRate: suppressed || !visible.length ? 0 : availableCount / visible.length,
    activeListings: suppressed ? 0 : visible.length,
    openReports: suppressed ? 0 : relatedReports.filter((report) =>
      report.status === "open" || report.status === "under_review").length,
    averagePricePerStreet: streets.map((street) => {
      const group = selected.filter((listing) => listing.street === street && !listing.hidden);
      return makeFilteredGroup(street, group.length, average(group.map((listing) => listing.price)));
    }),
    vacancyRatePerStreet: streets.map((street) => {
      const group = selected.filter((listing) => listing.street === street && !listing.hidden);
      const available = group.filter((listing) => listing.vacancy === "Available").length;
      return makeFilteredGroup(street, group.length, group.length ? available / group.length : 0);
    }),
    listingsByType: types.map((type) => {
      const count = visible.filter((listing) => listing.type === type).length;
      return makeFilteredGroup(type, count, count);
    }),
    reportsByCategory: categories.map((category) => {
      const group = relatedReports.filter((report) => report.reason.includes(category));
      const listingCount = new Set(group.map((report) => report.listingId)).size;
      return makeFilteredGroup(category, listingCount, group.length);
    }),
  };
  return summary;
}

export function toAnalyticsCsv(summary: AnalyticsSummary): string {
  const rows: (string | number)[][] = [
    ["Metric", "Group", "Value", "Count"],
    ...summary.averagePricePerStreet.map((group) => ["Average price per street", group.label, group.value ?? "n<5", group.suppressed ? "n<5" : group.count]),
    ...summary.vacancyRatePerStreet.map((group) => ["Vacancy rate per street", group.label, group.value === null ? "n<5" : `${(group.value * 100).toFixed(1)}%`, group.suppressed ? "n<5" : group.count]),
    ...summary.listingsByType.map((group) => ["Listings by type", group.label, group.value ?? "n<5", group.suppressed ? "n<5" : group.count]),
    ...summary.reportsByCategory.map((group) => ["Reports by category", group.label, group.value ?? "n<5", group.suppressed ? "n<5" : group.count]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

function csvCell(value: string | number): string {
  const text = String(value);
  return `"${text.replaceAll("\"", "\"\"")}"`;
}
