import { createImportPostHandler } from "@/lib/server/import-route-handler";

export const runtime = "nodejs";

export const POST = createImportPostHandler();
