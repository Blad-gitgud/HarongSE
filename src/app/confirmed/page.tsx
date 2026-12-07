import { ConfirmAccountPage } from "@/components/auth/AuthPages";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const email = Array.isArray(params.email) ? params.email[0] ?? "" : params.email ?? "";
  return <ConfirmAccountPage email={email} />;
}
