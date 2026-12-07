import Link from "next/link";
import { ArrowRight, House } from "lucide-react";
import { Card } from "@/components/ui";

export default function DashboardPage() {
  return (
    <main className="content-container stub-page">
      <p className="eyebrow">Owner space</p>
      <h1>Welcome to your dashboard</h1>
      <p className="page-intro">Owner tools are coming soon. This demo currently focuses on browsing sample places.</p>
      <Card className="stub-card">
        <span className="feature-icon"><House size={22} /></span>
        <h2>Manage your listings</h2>
        <p>Listing creation and editing are not part of this demo yet.</p>
        <Link href="/listings">Browse sample listings <ArrowRight size={16} /></Link>
      </Card>
    </main>
  );
}
