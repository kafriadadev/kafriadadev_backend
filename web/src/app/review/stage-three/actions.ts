"use server";

import { redirect } from "next/navigation";

import { ApiError, decideStageThree } from "@/lib/api";
import { clientMeta, sessionToken } from "@/lib/session";

/**
 * Approve a stage-three case with the assessment figures, or reject it with a reason.
 * Whether the reviewer may, and whether the figures are in range, is the API's call.
 */
export async function decideStageThreeAction(formData: FormData): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  const lga = String(formData.get("lga") ?? "");
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const back = (extra: Record<string, string>) =>
    `/review/stage-three?${new URLSearchParams({ lga, ...extra }).toString()}`;

  if (!lga || !id) redirect("/review/stage-three");
  if (decision === "approve" && !formData.get("checked")) {
    redirect(back({ error: "Tick the box once you have checked the document against the athlete." }));
  }
  if (decision === "reject" && !reason.trim()) {
    redirect(back({ error: "Say what is wrong, so the athlete can fix it." }));
  }

  const metrics: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("m_") && typeof value === "string" && value.trim()) metrics[key.slice(2)] = value.trim();
  }

  let outcome: string;
  try {
    const result = await decideStageThree(
      token, lga, id, decision === "approve" ? { metrics } : { reject: reason }, await clientMeta(),
    );
    outcome = result.outcome;
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/sign-in?ended=1");
      redirect(back({ error: error.message }));
    }
    throw error;
  }
  redirect(back({ done: outcome }));
}
