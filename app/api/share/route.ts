import { createSharePostHandler } from "@/lib/server/share-route-handler";

export const runtime = "nodejs";

export const POST = createSharePostHandler();
