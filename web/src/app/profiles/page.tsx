import { ProfileHub } from "@/components/profiles/ProfileHub";
import { PROFILE_SPORTS, type SportFilter } from "@/components/profiles/profileTheme";

export const metadata = { title: "Profile Rooms · KAFRIADA CORE" };

export default async function ProfilesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const rawSport = typeof query.sport === "string" ? query.sport : "All";
  const initialSport = (PROFILE_SPORTS as readonly string[]).includes(rawSport) ? rawSport as SportFilter : "All";
  return <ProfileHub initialSport={initialSport} />;
}
