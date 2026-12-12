import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import type { GalleryPost } from "./gallery-films";

type Asset = {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  media_audio_type?: "MUSIC" | "ORIGINAL_SOUND";
};
type Page<T> = { data: T[]; paging?: { next?: string; cursors?: { after?: string } } };
type Post = Asset & {
  permalink: string;
  caption?: string;
  timestamp: string;
  children?: Page<Asset>;
};
const assetFields = "id,media_type,media_url,thumbnail_url,media_audio_type";
const postFields = `${assetFields},permalink,caption,timestamp,children.limit(100){${assetFields}}`;

function graph() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const account = process.env.INSTAGRAM_ACCOUNT_ID?.trim();
  if (!token || (account && !/^\d+$/.test(account))) throw new Error("Instagram configuration unavailable");
  return { token, account: account || "me", base: account ? "https://graph.facebook.com" : "https://graph.instagram.com" };
}

async function readPages<T>(edge: string, fields: string, initial?: Page<T>): Promise<T[]> {
  const { token, base } = graph();
  const url = new URL(`/v27.0/${edge}`, base);
  url.search = new URLSearchParams({ fields, limit: "100" }).toString();
  const rows: T[] = [];
  const seen = new Set<string>();
  let page = initial;
  while (true) {
    if (!page) {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error(`Instagram returned ${response.status}`);
      page = await response.json() as Page<T>;
    }
    rows.push(...page.data);
    if (!page.paging?.next) return rows;
    const cursor = page.paging.cursors?.after;
    if (!cursor || seen.has(cursor)) throw new Error("Incomplete Instagram pagination");
    seen.add(cursor);
    url.searchParams.set("after", cursor);
    page = undefined;
  }
}

export function getInstagramPosts() {
  return cachedPosts(graph().account);
}

const cachedPosts = unstable_cache(async (account: string) => {
  const posts = await readPages<Post>(`${account}/media`, postFields);
  const unique = new Map(posts.map(post => [post.id, post]));
  return Promise.all(Array.from(unique.values(), async post => ({
    code: new URL(post.permalink).pathname.split("/").filter(Boolean).pop()!,
    caption: post.caption ?? "",
    timestamp: post.timestamp,
    album: post.media_type === "CAROUSEL_ALBUM",
    cover: preview(post),
    assets: post.media_type === "CAROUSEL_ALBUM"
      ? await readPages<Asset>(`${post.id}/children`, assetFields, post.children)
      : [post],
  })));
}, ["wcc-instagram-feed-v1"], { revalidate: 300 });

export function preview(asset: Asset) {
  return asset.thumbnail_url || (asset.media_type !== "VIDEO" ? asset.media_url : undefined);
}

export async function getGallery(): Promise<GalleryPost[]> {
  const [posts, filenames] = await Promise.all([
    getInstagramPosts(),
    readdir(path.join(process.cwd(), "public", "reels")),
  ]);
  const files = new Set(filenames);
  return posts.map(post => {
    const { code, caption, timestamp, album } = post;
    const endpoint = `/api/films/${encodeURIComponent(code)}`;
    const firstLine = caption.trim().split(/\r?\n/)[0];
    const title = firstLine.length > 76 ? firstLine.slice(0, 73).trimEnd() + "…" : firstLine;
    const cover = files.has(code + ".jpg") ? `/reels/${code}.jpg` : post.cover ? endpoint + "?cover=1" : null;
    const items = post.assets.map((asset, index) => {
      const kind = asset.media_type === "VIDEO" ? "video" as const : "image" as const;
      const file = (album ? asset.id : code) + ".mp4";
      const source = asset.media_url ? `${endpoint}?item=${index}&stream=1`
        : kind === "video" && files.has(file) ? `/reels/${file}` : null;
      const poster = album && preview(asset) ? `${endpoint}?item=${index}&cover=1` : cover;
      return {
        kind,
        source,
        poster,
        unavailableReason: kind === "video" && !source
          ? asset.media_audio_type === "MUSIC" ? "licensed-audio" as const : "restricted" as const
          : undefined,
      };
    });
    return { code, title: title || "Postingan " + code, caption, timestamp, album, cover, items };
  });
}
