"use server";

import { redirect } from "next/navigation";

import { ApiError, addOfficial, invitePlayer, removeOfficial, removePlayer, setJersey } from "@/lib/api";
import { clientMeta, sessionToken } from "@/lib/session";

/**
 * Club roster actions, as plain form posts. Whether this person may act on this
 * club is the API's to decide from their own grants; nothing here checks it.
 */
export async function inviteAction(formData: FormData): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  const club = String(formData.get("club") ?? "");
  const kuid = String(formData.get("kuid") ?? "").trim();
  const back = `/clubs/${encodeURIComponent(club)}/invite`;

  try {
    await invitePlayer(token, club, kuid, await clientMeta());
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/sign-in?ended=1");
      redirect(`${back}?${new URLSearchParams({ q: kuid, error: error.message })}`);
    }
    throw error;
  }
  redirect(`/clubs/${encodeURIComponent(club)}?tab=invitations&invited=1`);
}

export async function removeAction(formData: FormData): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  const club = String(formData.get("club") ?? "");
  const roster = String(formData.get("roster") ?? "");
  const tab = String(formData.get("tab") ?? "roster");
  const base = `/clubs/${encodeURIComponent(club)}`;

  try {
    await removePlayer(token, club, roster, await clientMeta());
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/sign-in?ended=1");
      redirect(`${base}?${new URLSearchParams({ tab, error: error.message })}`);
    }
    throw error;
  }
  redirect(`${base}?${new URLSearchParams({ tab, removed: "1" })}`);
}

async function clubCall(formData: FormData, tab: string, done: string, act: (token: string, club: string) => Promise<unknown>): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  const club = String(formData.get("club") ?? "");
  const base = `/clubs/${encodeURIComponent(club)}`;
  try {
    await act(token, club);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/sign-in?ended=1");
      redirect(`${base}?${new URLSearchParams({ tab, error: error.message })}`);
    }
    throw error;
  }
  redirect(`${base}?${new URLSearchParams({ tab, [done]: "1" })}`);
}

/** A shirt number for one player; an empty box clears it. */
export async function jerseyAction(formData: FormData): Promise<void> {
  const raw = String(formData.get("jersey_no") ?? "").trim();
  const roster = String(formData.get("roster") ?? "");
  const value = raw === "" ? null : Number(raw);
  if (value !== null && !(Number.isInteger(value) && value >= 1 && value <= 99)) {
    const club = String(formData.get("club") ?? "");
    redirect(`/clubs/${encodeURIComponent(club)}?${new URLSearchParams({ tab: "roster", error: "A shirt number is a whole number from 1 to 99." })}`);
  }
  await clubCall(formData, "roster", "numbered", async (token, club) =>
    setJersey(token, club, roster, value, await clientMeta()),
  );
}

export async function addOfficialAction(formData: FormData): Promise<void> {
  const title = String(formData.get("title") ?? "").trim();
  await clubCall(formData, "officials", "official_added", async (token, club) =>
    addOfficial(token, club, {
      full_name: String(formData.get("full_name") ?? "").trim(),
      role: String(formData.get("role") ?? ""),
      title: title || null,
    }, await clientMeta()),
  );
}

export async function removeOfficialAction(formData: FormData): Promise<void> {
  const official = String(formData.get("official") ?? "");
  await clubCall(formData, "officials", "official_removed", async (token, club) =>
    removeOfficial(token, club, official, await clientMeta()),
  );
}
