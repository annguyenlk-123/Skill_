import { ADSENSE_CLIENT_ID } from "@/lib/ads";

/** Tells ad buyers which AdSense account may sell ads here. 404 until an ID is configured. */
export function GET() {
  if (!ADSENSE_CLIENT_ID) return new Response("Not found", { status: 404 });
  const publisherId = ADSENSE_CLIENT_ID.replace("ca-", "");
  return new Response(`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
