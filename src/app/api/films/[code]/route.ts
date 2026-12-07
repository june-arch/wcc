import { getInstagramPosts, preview } from "@/lib/instagram-feed";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const query = new URL(request.url).searchParams;
  const index = query.get("item") ?? "0";
  if (!/^[\w-]+$/.test(code) || !/^\d+$/.test(index)) return new Response(null, { status: 404 });
  try {
    const post = (await getInstagramPosts()).find(post => post.code === code);
    if (!post) return new Response(null, { status: 404 });
    const asset = post.assets[Number(index)];
    const cover = query.get("cover") === "1";
    const src = cover && !query.has("item") ? post.cover : asset && (cover ? preview(asset) : asset.media_url);
    if (!src?.startsWith("https://")) return new Response(null, { status: 404 });
    if (!cover && query.get("stream") !== "1") {
      return Response.json({ src }, { headers: { "Cache-Control": "no-store" } });
    }
    const range = request.headers.get("Range");
    const media = await fetch(src, {
      headers: range ? { Range: range } : {},
      cache: "no-store",
      signal: request.signal,
    });
    const headers = new Headers({ "Cache-Control": cover ? "public, max-age=300" : "private, no-store" });
    for (const name of ["Content-Type", "Accept-Ranges", "Content-Range", "Content-Length"]) {
      const value = media.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (media.ok) return new Response(media.body, { status: media.status, headers });
    await media.body?.cancel();
    const contentRange = headers.get("Content-Range");
    return media.status === 416
      ? new Response(null, { status: 416, headers: contentRange ? { "Content-Range": contentRange } : {} })
      : new Response(null, { status: 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
