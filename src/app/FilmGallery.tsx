"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Search, UserRound, X } from "lucide-react";
import type { CorridorEnd, createFilmRoom } from "./film-room";
import styles from "./film-gallery.module.css";

import type { GalleryPost } from '@/lib/gallery-films';
import FilmPlayer from './FilmPlayer';

const profile = "https://www.instagram.com/oranyecapture/";

export default function FilmGallery({ films, feedError = false }: { films: GalleryPost[]; feedError?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<ReturnType<typeof createFilmRoom> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [list, setList] = useState(!films.length);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [focused, setFocused] = useState<number | null>(null);
  const [boundary, setBoundary] = useState<CorridorEnd>("start");
  const [playing, setPlaying] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const player = playing === null ? null : films[playing];

  useEffect(() => {
    if (!films.length) return;
    let disposed = false;
    function fallback() {
      setUnavailable(true);
      setList(true);
    }
    const element = canvas.current!;
    element.addEventListener("webglcontextlost", fallback);
    import("./film-room").then(({createFilmRoom}) => {
      if (disposed) return;
      // Only the first twelve exhibits need WebGL textures. The catalogue contains the full feed.
      room.current = createFilmRoom(element, films.slice(0, 12), setFocused, setPlaying, setBoundary);
      setReady(true);
    }).catch(() => { if (!disposed) fallback(); });
    return () => {
      disposed = true;
      element.removeEventListener("webglcontextlost", fallback);
      room.current?.dispose();
      room.current = null;
    };
  }, [films]);

  useEffect(() => {
    if (player) dialog.current?.showModal();
  }, [player]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (player) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); setList(true); search.current?.focus(); return;
      }
      if (e.target instanceof HTMLInputElement) return;
      if (list || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") room.current?.back();
      if (["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].includes(e.key)) {
        e.preventDefault(); room.current?.step(e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [list, player]);

  function index() { setQuery(""); setList(unavailable || !films.length); }
  const term = query.trim().toLocaleLowerCase("id");

  return (
    <main className={styles.page}>
      <header className={styles.header} data-paper={list}>
        <button className={styles.brand} onClick={index}>OranyeCapture</button>
        <nav aria-label="Navigasi utama">
          <button onClick={index}>Index</button>
          <button onClick={() => setList(true)}>Koleksi</button>
          <a href={profile}>Instagram</a>
        </nav>
        <label className={styles.search}><Search size={13}/>
          <input aria-label="Cari postingan" ref={search} placeholder="Cari postingan…" value={query}
            onFocus={() => setList(true)} onChange={e => setQuery(e.target.value)} /><kbd>⌘K</kbd>
        </label>
        <Link href="/login" className={styles.admin}><UserRound size={16}/> Login admin</Link>
      </header>

      <section hidden={list} aria-label="Lorong galeri film">
        <canvas ref={canvas} className={styles.room} aria-label="Lorong film tiga dimensi. Pilih Daftar untuk menjelajah dengan keyboard."/>
        <div className={styles.controls} data-ready={ready}>
          <div className={styles.arrows}>
            <button aria-label="Mundur" disabled={!ready || (focused === null && boundary === "start")} onClick={() => room.current?.step(-1)}><ArrowLeft /></button>
            <button aria-label="Maju" disabled={!ready || (focused === null && boundary === "end")} onClick={() => room.current?.step(1)}><ArrowRight /></button>
          </div>
          <div className={styles.caption}>
            <p>WCC ORANYECAPTURE · WEDDING FILMS</p>
            <div><h1>THE BIG TOP</h1><button onClick={() => setList(true)}>Jelajahi koleksi <ArrowRight size={15}/></button></div>
          </div>
          <div className={styles.hint} aria-live="polite">{focused === null
            ? boundary === "end" ? <>Ujung lorong<br/>Mundur untuk kembali</> : <>Gulir atau seret untuk berjalan<br/>Pilih film untuk mendekat</>
            : <><button onClick={() => setPlaying(focused)}>Lihat {films[focused].title} →</button><br/>Ketuk dinding untuk kembali</>}</div>
          <div className={styles.toggle}><button aria-pressed="true" onClick={() => room.current?.back()}>Galeri</button><button onClick={() => setList(true)}>Daftar</button></div>
        </div>
      </section>

      {list && <section className={styles.catalog}>
        <div className={styles.catalogHead}><h2>The Big Top — Koleksi</h2>
          {!!films.length && !unavailable && <button onClick={index}><ArrowLeft size={15}/> Galeri</button>}</div>
        {feedError ? <p role="status">Feed Instagram belum bisa dimuat. <a href="/">Coba lagi</a></p>
          : !films.length ? <p>Belum ada postingan.</p>
          : !films.some(film => matches(film, term)) && <p>Postingan tidak ditemukan.</p>}
        <div className={styles.grid}>{films.map((film, index) => matches(film, term) && <button key={film.code} onClick={() => setPlaying(index)}>
          {film.cover && <img loading="lazy" src={film.cover} alt=""/>}<strong>{film.title}</strong>
          <i>{film.album ? `Album · ${film.items.length} media` : film.items[0]?.kind === "image" ? "Foto" : film.items[0]?.source ? "Video" : "Pratinjau video"}</i>
        </button>)}</div>
      </section>}
      <dialog ref={dialog} aria-labelledby="film-title" className={styles.player} onClose={event => {
        if (!event.currentTarget.open) setPlaying(null);
      }}>
        {player && <><div className={styles.playerNav}><span>OranyeCapture</span><button onClick={() => dialog.current?.close()}><X size={18}/> Tutup</button></div>
          <div className={styles.screen}>
            <FilmPlayer key={player.code} film={player} />
            <div><p><time dateTime={player.timestamp}>{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(new Date(player.timestamp))}</time></p>
              <h2 id="film-title">{player.title}</h2><i>@oranyecapture</i>
              <div className={styles.postCaption}>{player.caption || "Postingan ini tidak memiliki caption."}</div></div>
          </div></>}
      </dialog>
    </main>);
}

function matches(film: GalleryPost, query: string) {
  return !query || (film.caption || film.title).toLocaleLowerCase("id").includes(query);
}
