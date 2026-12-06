import { useEffect, useRef, useState } from "react";
import { MusicPlayer } from "@/components/ui/MusicPlayer";
import byeCover from "../assets/images/audio/img/bye.webp";
import starboyCover from "../assets/images/audio/img/starboy.webp";
import byeAudio from "../assets/images/audio/mp3/bye.mp3";
import starboyAudio from "../assets/images/audio/mp3/starboy.mp3";

const MUSIC_SETTINGS = {
  AutoPlay: true, // true = musik otomatis putar saat buka web, false = tidak autoplay
};

const MUSIC_QUEUE = [
  {
    id: "1",
    title: "Bye",
    artist: "Ariana Grande",
    album: "Bye",
    artwork: byeCover,
    duration: 198,
    url: byeAudio,
  },
  {
    id: "2",
    title: "Starboy",
    artist: "The Weeknd",
    album: "Starboy",
    artwork: starboyCover,
    duration: 208,
    url: starboyAudio,
  },
];

const FAB_FILTER_ID = "music-fab-liquid-glass";
const FAB_MAP_ID = "music-fab-liquid-map";

function supportsSvgBackdropFilter() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isAppleWebKit =
    (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) || /CriOS|FxiOS/.test(ua);
  return !isAppleWebKit && window.CSS?.supports?.("backdrop-filter", `url(#${FAB_FILTER_ID})`);
}

function createCircleLiquidMap(size) {
  const s = Math.max(16, Math.round(size));
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(s, s);
  const data = img.data;
  const half = s * 0.5;
  const bevel = half * 0.72;

  for (let y = 0; y < s; y++) {
    const dy = y + 0.5 - half;
    for (let x = 0; x < s; x++) {
      const dx = x + 0.5 - half;
      const dist = Math.hypot(dx, dy);
      const inside = half - dist;
      const idx = (y * s + x) * 4;

      let r = 128;
      let g = 128;

      if (inside >= 0 && inside < bevel && dist > 0.001) {
        const u = 1 - inside / bevel;
        const curve = u * u * (0.45 + 0.55 * u);
        const nx = dx / dist;
        const ny = dy / dist;
        r = Math.max(0, Math.min(255, Math.round(128 - nx * curve * 127)));
        g = Math.max(0, Math.min(255, Math.round(128 - ny * curve * 127)));
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

export default function MusicWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lens, setLens] = useState({ enabled: false, size: 54, mapUrl: "" });
  const widgetRef = useRef(null);
  const fabRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (widgetRef.current && !widgetRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    const canRefract = supportsSvgBackdropFilter();
    const fabEl = fabRef.current;
    if (!canRefract || !fabEl) return undefined;

    const syncFabMap = () => {
      const size = Math.round(fabEl.offsetWidth || 54);
      setLens((prev) => {
        if (prev.enabled && prev.size === size && prev.mapUrl) return prev;
        return {
          enabled: true,
          size,
          mapUrl: createCircleLiquidMap(size),
        };
      });
    };

    const observer = new ResizeObserver(syncFabMap);
    observer.observe(fabEl);
    syncFabMap();

    return () => observer.disconnect();
  }, [isOpen]);

  return (
    <div className="music-widget" ref={widgetRef}>
      {lens.enabled && lens.mapUrl && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          style={{ position: "fixed", top: 0, left: 0, pointerEvents: "none", zIndex: 54 }}
        >
          <defs>
            <filter
              id={FAB_FILTER_ID}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
              x="0"
              y="0"
              width={lens.size}
              height={lens.size}
            >
              <feImage
                id={FAB_MAP_ID}
                width={lens.size}
                height={lens.size}
                href={lens.mapUrl}
                preserveAspectRatio="none"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2={FAB_MAP_ID}
                xChannelSelector="R"
                yChannelSelector="G"
                scale={Math.round(lens.size * 0.42)}
              />
            </filter>
          </defs>
        </svg>
      )}

      {!isOpen && (
        <button
          ref={fabRef}
          type="button"
          className={`music-fab ${isPlaying ? "is-playing" : ""}`}
          data-liquid-refract={lens.enabled ? "true" : undefined}
          onClick={() => setIsOpen(true)}
          aria-label="Buka pemutar musik"
          aria-expanded={isOpen}
        >
          <span className="music-fab-lens" aria-hidden="true" />
          <i className="fa-solid fa-music" aria-hidden="true" />
        </button>
      )}

      <div className={`music-panel-wrap ${isOpen ? "" : "is-hidden"}`}>
        <MusicPlayer
          currentTrack={MUSIC_QUEUE[0]}
          queue={MUSIC_QUEUE}
          currentIndex={0}
          autoPlay={MUSIC_SETTINGS.AutoPlay}
          className="rounded-xl"
          onHide={() => setIsOpen(false)}
          onPlayingChange={setIsPlaying}
        />
      </div>
    </div>
  );
}
