"use client";

import { useState } from "react";
import type { GalleryItem, GalleryPost } from "@/lib/gallery-films";
import styles from "./film-gallery.module.css";

export default function FilmPlayer({ film }: { film: GalleryPost }) {
  const [index, setIndex] = useState(0);
  const item = film.items[index];
  return <div>
    {item ? <Media key={index} item={item} title={film.title} />
      : <p role="status">Isi album belum tersedia.</p>}
    {film.items.length > 1 && <nav className={styles.albumNav} aria-label="Navigasi album">
      <button disabled={index === 0} onClick={() => setIndex(index - 1)}>Sebelumnya</button>
      <span aria-live="polite">{index + 1} / {film.items.length}</span>
      <button disabled={index === film.items.length - 1} onClick={() => setIndex(index + 1)}>Berikutnya</button>
    </nav>}
  </div>;
}

function Media({ item, title }: { item: GalleryItem; title: string }) {
  const [failed, setFailed] = useState(false);
  if (!item.source || failed) {
    return <>
      {item.poster && <img className={styles.mediaImage} src={item.poster} alt={title} />}
      <div role="status" className={styles.mediaStatus}>
        {failed ? <>Media gagal dimuat. <button onClick={() => setFailed(false)}>Coba lagi</button></>
          : item.kind === "video" && item.unavailableReason === "licensed-audio"
            ? "Pratinjau saja. Instagram membatasi URL video ini karena memakai audio berlisensi."
            : item.kind === "video" ? "Pratinjau saja. Instagram tidak menyediakan URL video ini melalui API."
              : "Foto ini belum tersedia."}
      </div>
    </>;
  }
  if (item.kind === "image") return <img className={styles.mediaImage} src={item.source} alt={title} onError={() => setFailed(true)} />;
  return <video aria-label={title} poster={item.poster ?? undefined} src={item.source}
    controls playsInline autoPlay preload="metadata" onError={() => setFailed(true)} />;
}
