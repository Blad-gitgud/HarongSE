import type { Listing } from "@/types";

export function simulateReply(message: string, listing: Listing): string {
  const text = message.toLocaleLowerCase();
  if (listing.vacancy === "Full") return "This listing is full right now. Thanks for checking.";
  if (/deposit|advance|gcash|pay first/.test(text)) {
    return "Please visit first and we can discuss the terms in person.";
  }
  if (/available|vacant/.test(text)) {
    return "Yes, this listing is currently available.";
  }
  if (/curfew|rules/.test(text)) {
    return listing.safety.includes("Curfew")
      ? "Curfew is listed for this place. Please visit and ask the owner about the exact hours."
      : "No curfew is listed in the declared details. Please ask me when you visit.";
  }
  if (/price|rate|how much|cost/.test(text)) {
    return `The listed rent is ₱${listing.price.toLocaleString()} per month.`;
  }
  if (/visit|viewing|see/.test(text)) {
    return "You can coordinate a visit with me before making any decision.";
  }
  if (/wi[\s-]?fi|water|facilit|amenit/.test(text)) {
    return listing.facilities.length
      ? `The listed facilities are ${listing.facilities.join(", ")}.`
      : "No facilities are listed for this place yet.";
  }
  return "Thanks for your message. Please visit the listing and we can talk through the details.";
}
