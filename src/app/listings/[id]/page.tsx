"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ListingDetails } from "@/components/listings/ListingDetails";
import { EmptyState, Skeleton } from "@/components/ui";
import { getListing, getReviews } from "@/lib/api";
import type { Listing, Review } from "@/types";

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  return <ListingDetailLoader key={id} id={id} />;
}

function ListingDetailLoader({ id }: { id: string }) {
  const [data, setData] = useState<{ listing: Listing; reviews: Review[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getListing(id)
      .then(async (listing) => {
        if (!listing) {
          if (active) setError("This listing is not available.");
          return;
        }
        const reviews = await getReviews(id);
        if (active) setData({ listing, reviews });
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to load this listing.");
        }
      });
    return () => { active = false; };
  }, [id]);

  if (error) {
    return (
      <main className="content-container detail-page">
        <EmptyState
          title="Listing unavailable"
          description={error}
          action={<Link className="button button-outline" href="/listings">Back to listings</Link>}
        />
      </main>
    );
  }
  if (!data) {
    return (
      <main className="content-container detail-page" aria-label="Loading listing">
        <Skeleton className="skeleton-photo" />
        <Skeleton className="skeleton-line" />
      </main>
    );
  }
  return <ListingDetails listing={data.listing} reviews={data.reviews} />;
}
