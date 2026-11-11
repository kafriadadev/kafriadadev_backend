import { getImage } from "@/lib/api";
import { sessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * The identity document of a stage-three case, for the reviewer deciding it.
 *
 * Only the safe copy, only for someone the API says may review this LGA, and never
 * cached: an identity document must not sit in a shared proxy.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lga: string; id: string }> },
) {
  const token = await sessionToken();
  if (!token) return new Response("Sign in to continue.", { status: 401 });

  const { lga, id } = await params;
  const upstream = await getImage(
    `/v1/lgas/${encodeURIComponent(lga)}/stage-three/${encodeURIComponent(id)}/document`,
    token,
  );
  if (!upstream) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
