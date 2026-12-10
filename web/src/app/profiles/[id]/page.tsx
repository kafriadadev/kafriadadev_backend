import { notFound } from "next/navigation";
import { ProfileRoom } from "@/components/profiles/ProfileRoom";
import { PROFILE_FIXTURES } from "@/components/profiles/fixtures";
import { PROFILE_SPORTS, type SportFilter } from "@/components/profiles/profileTheme";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = PROFILE_FIXTURES.find((item) => item.id === id);
  return { title: profile ? `${profile.name} · KAFRIADA CORE` : "Profile room · KAFRIADA CORE" };
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const profile = PROFILE_FIXTURES.find((item) => item.id === id);
  if (!profile) notFound();

  const rawSport = typeof query.sport === "string" ? query.sport : "All";
  const initialSport = (PROFILE_SPORTS as readonly string[]).includes(rawSport) ? rawSport as SportFilter : "All";
  return <ProfileRoom profile={profile} initialSport={initialSport} />;
}
