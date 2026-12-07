import type { Metadata } from "next";
import FilmGallery from "./FilmGallery";
import { getGallery } from "@/lib/instagram-feed";
import type { GalleryPost } from "@/lib/gallery-films";

export const dynamic = "force-dynamic";

const title = "WCC OranyeCapture — Wedding Films";
const description = "Jelajahi film pernikahan dari OranyeCapture, wedding content creator di Sarolangun.";

export const metadata: Metadata = {
  title, description,
  keywords: ["OranyeCapture", "wedding content creator", "Sarolangun", "film pernikahan"],
  openGraph: { title, description, type: "website", locale: "id_ID", images: ["/reels/DgmARlRyEU-.jpg"] },
  twitter: { card: "summary_large_image", title, description, images: ["/reels/DgmARlRyEU-.jpg"] },
};

export default async function Home() {
  let posts: GalleryPost[];
  try {
    posts = await getGallery();
  } catch {
    return <FilmGallery films={[]} feedError />;
  }
  return <FilmGallery films={posts} />;
}
