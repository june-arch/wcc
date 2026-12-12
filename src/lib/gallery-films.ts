export type GalleryItem = {
  kind: "video" | "image";
  source: string | null;
  poster: string | null;
  unavailableReason?: "licensed-audio" | "restricted";
};

export type GalleryPost = {
  code: string;
  title: string;
  caption: string;
  timestamp: string;
  cover: string | null;
  album: boolean;
  items: GalleryItem[];
};
