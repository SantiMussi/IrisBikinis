import { PUBLIC_FOLDERS, readStored } from "@/server/storage";

const TYPES: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  avif: "image/avif",
};

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const folder = parts[0] as (typeof PUBLIC_FOLDERS)[number];
  if (!PUBLIC_FOLDERS.includes(folder) || parts.some((p) => p === ".." || p.includes("\\"))) {
    return new Response("Not found", { status: 404 });
  }
  const rel = parts.join("/");
  const ext = rel.split(".").pop()?.toLowerCase() ?? "";
  const type = TYPES[ext];
  if (!type) return new Response("Not found", { status: 404 });

  const file = await readStored(rel);
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": type,
      // Los nombres son aleatorios y nunca se sobreescriben: se pueden cachear para siempre.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
