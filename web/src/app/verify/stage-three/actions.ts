"use server";

import { redirect } from "next/navigation";

import { ApiError, resubmitStageThree, uploadStageThreeDocument } from "@/lib/api";
import { clientMeta, sessionToken } from "@/lib/session";

const HERE = "/verify/stage-three";

function refused(error: unknown): never {
  if (error instanceof ApiError) {
    if (error.status === 401) redirect("/sign-in?ended=1");
    redirect(`${HERE}?error=${encodeURIComponent(error.message)}`);
  }
  throw error;
}

/** The identity document, as a plain multipart POST: the only path with JavaScript off. */
export async function uploadDocumentAction(formData: FormData): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  const file = formData.get("document");
  if (!(file instanceof File) || file.size === 0) {
    redirect(`${HERE}?error=${encodeURIComponent("Choose your ID document to add.")}`);
  }
  try {
    await uploadStageThreeDocument(token, { type: file.type, size: file.size, bytes: await file.arrayBuffer() }, await clientMeta());
  } catch (error) {
    refused(error);
  }
  redirect(`${HERE}?saved=1`);
}

/** Send a rejected request back. The payment already made still covers it. */
export async function resubmitAction(): Promise<void> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  try {
    await resubmitStageThree(token, await clientMeta());
  } catch (error) {
    refused(error);
  }
  redirect(HERE);
}
