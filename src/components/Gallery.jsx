import { useEffect, useRef, useState } from "react";
import galeri1 from "../assets/images/galeri/Galeri1.jpeg";
import galeri2 from "../assets/images/galeri/Galeri2.jpeg";
import galeri3 from "../assets/images/galeri/Galeri3.jpeg";
import galeri4 from "../assets/images/galeri/Galeri4.jpeg";
import galeri5 from "../assets/images/galeri/Galeri5.jpeg";
import galeri6 from "../assets/images/galeri/Galeri6.jpeg";
import galeri7 from "../assets/images/galeri/Galeri7.jpeg";
import galeri8 from "../assets/images/galeri/Galeri8.jpeg";
import galeri9 from "../assets/images/galeri/Galeri9.jpeg";
import galeri10 from "../assets/images/galeri/Galeri10.jpeg";
import galeri11 from "../assets/images/galeri/Galeri11.jpeg";

const GALLERY_IMAGES = [
  { src: galeri1, alt: "Galeri foto 1", caption: "Moment 01" },
  { src: galeri2, alt: "Galeri foto 2", caption: "Moment 02" },
  { src: galeri3, alt: "Galeri foto 3", caption: "Moment 03" },
  { src: galeri4, alt: "Galeri foto 4", caption: "Moment 04" },
  { src: galeri5, alt: "Galeri foto 5", caption: "Moment 05" },
  { src: galeri6, alt: "Galeri foto 6", caption: "Moment 06" },
  { src: galeri7, alt: "Galeri foto 7", caption: "Moment 07" },
  { src: galeri8, alt: "Galeri foto 8", caption: "Moment 08" },
  { src: galeri9, alt: "Galeri foto 9", caption: "Moment 09" },
  { src: galeri10, alt: "Galeri foto 10", caption: "Moment 10" },
  { src: galeri11, alt: "Galeri foto 11", caption: "Moment 11" },
];

const COLUMNS_DESKTOP = [
  GALLERY_IMAGES.filter((_, index) => index % 3 === 0),
  GALLERY_IMAGES.filter((_, index) => index % 3 === 1),
  GALLERY_IMAGES.filter((_, index) => index % 3 === 2),
];

const COLUMNS_MOBILE = [
  GALLERY_IMAGES.filter((_, index) => index % 2 === 0),
  GALLERY_IMAGES.filter((_, index) => index % 2 === 1),
];

const START_OFFSETS_DESKTOP = [0.38, 0.14, 0.29];
const START_OFFSETS_MOBILE = [0.44, 0.30];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function Gallery() {
  const sectionRef = useRef(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 760px)").matches : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 760px)");
    const onChange = (event) => setIsMobile(event.matches);
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  const columnsData = isMobile ? COLUMNS_MOBILE : COLUMNS_DESKTOP;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const columnEls = [...section.querySelectorAll(".gallery-column")];
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let frame = 0;
    let lastWidth = window.innerWidth;
    let metrics = {
      viewportH: document.documentElement.clientHeight || window.innerHeight,
      scrollable: 0,
      maxColH: 0,
      columns: [],
    };

    function measure() {
      const viewportH = document.documentElement.clientHeight || window.innerHeight;
      const scrollable = Math.max(0, section.offsetHeight - viewportH);
      let maxColH = 0;

      const columns = columnEls.map((colEl) => {
        const colH = colEl.offsetHeight;
        if (colH > maxColH) maxColH = colH;
        const photos = isMobile
          ? []
          : [...colEl.querySelectorAll(".gallery-photo")].map((photoEl) => ({
            el: photoEl,
            centerOffset: photoEl.offsetTop + photoEl.offsetHeight / 2,
          }));
        return { el: colEl, photos };
      });

      metrics = { viewportH, scrollable, maxColH, columns };
    }

    function applyFrame() {
      frame = 0;
      const { viewportH, scrollable, maxColH, columns } = metrics;
      const sectionTop = section.getBoundingClientRect().top;
      const progress =
        scrollable > 0 ? clamp(-sectionTop / scrollable, 0, 1) : 0;

      const offsets = isMobile ? START_OFFSETS_MOBILE : START_OFFSETS_DESKTOP;
      const travelY = prefersReducedMotion
        ? 0
        : isMobile
          ? Math.max(viewportH * 1.25, maxColH - viewportH * 0.42)
          : Math.max(viewportH * 1.45, maxColH - viewportH * 0.35);

      const photoUpdates = [];

      columns.forEach(({ el, photos }, index) => {
        const startY = viewportH * (offsets[index] ?? 0.3);
        const driftX = isMobile ? 0 : (index - 1) * progress * 2.5;
        const colY = startY - progress * travelY;

        el.style.transform = `translate3d(${driftX}vw, ${colY}px, 0)`;

        if (!isMobile && !prefersReducedMotion) {
          photos.forEach((photo) => {
            const center = (colY + photo.centerOffset) / viewportH;
            const crest = Math.max(0, 1 - Math.abs(center - 0.5) / 0.5);
            const lift = Math.sin(crest * Math.PI) * 20;
            const tilt = (0.5 - center) * 8;
            photoUpdates.push({
              el: photo.el,
              lift,
              tilt,
              scale: 1 + crest * 0.025,
            });
          });
        }
      });

      photoUpdates.forEach(({ el, lift, tilt, scale }) => {
        el.style.setProperty("--crest-lift", `${-lift.toFixed(2)}px`);
        el.style.setProperty("--crest-tilt", `${tilt.toFixed(2)}deg`);
        el.style.setProperty("--crest-scale", `${scale.toFixed(4)}`);
      });
    }

    function scheduleUpdate() {
      if (!frame) {
        frame = requestAnimationFrame(applyFrame);
      }
    }

    function onResize() {
      const nextWidth = window.innerWidth;
      if (nextWidth !== lastWidth) {
        lastWidth = nextWidth;
        measure();
      }
      scheduleUpdate();
    }

    measure();
    scheduleUpdate();

    const resizeObserver = new ResizeObserver(() => {
      measure();
      scheduleUpdate();
    });
    columnEls.forEach((colEl) => resizeObserver.observe(colEl));

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", onResize);
    };
  }, [isMobile]);

  return (
    <section
      className="gallery-section"
      id="gallery"
      ref={sectionRef}
      aria-labelledby="gallery-title"
    >
      <div className="gallery-sticky">
        <div className="gallery-stream" aria-label="Galeri foto">
          {columnsData.map((column, columnIndex) => (
            <div
              className="gallery-column"
              data-column={columnIndex}
              key={`gallery-column-${isMobile ? "m" : "d"}-${columnIndex}`}
            >
              {column.map((photo, photoIndex) => {
                const number = isMobile
                  ? photoIndex * 2 + columnIndex + 1
                  : photoIndex * 3 + columnIndex + 1;
                return (
                  <figure
                    className={`gallery-photo gallery-photo-${photoIndex % 3}`}
                    key={`${photo.caption}-${columnIndex}-${photoIndex}`}
                  >
                    <img src={photo.src} alt={photo.alt} loading="lazy" />
                    <figcaption>
                      <span>{photo.caption}</span>
                      <span>{String(number).padStart(2, "0")}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="gallery-heading-stick">
        <header className="gallery-heading">
          <span>VISUAL JOURNAL</span>
          <h2 id="gallery-title">Gallery</h2>
        </header>
      </div>
    </section>
  );
}
