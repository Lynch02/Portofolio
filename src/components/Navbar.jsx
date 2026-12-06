import { useEffect, useLayoutEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "portfolio", label: "Portfolio" },
  { id: "gallery", label: "Gallery" },
  { id: "contact", label: "Contact" },
];

const FILTER_ID = "nav-liquid-glass-filter";
const MAP_ID = "nav-liquid-glass-map";

function supportsSvgBackdropFilter() {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isAppleWebKit =
    (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) || /CriOS|FxiOS/.test(ua);
  return !isAppleWebKit && window.CSS?.supports?.("backdrop-filter", `url(#${FILTER_ID})`);
}

function roundedBoxSdf(px, py, halfW, halfH, radius) {
  const qx = Math.abs(px) - halfW + radius;
  const qy = Math.abs(py) - halfH + radius;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - radius;
}

function createLiquidGlassMap(width, height) {
  const w = Math.max(4, Math.round(width));
  const h = Math.max(4, Math.round(height));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const radius = halfH;
  const bevel = Math.max(6, Math.min(halfH * 0.92, 20));
  const eps = 0.75;

  for (let y = 0; y < h; y++) {
    const py = y + 0.5 - halfH;
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - halfW;
      const idx = (y * w + x) * 4;
      const dist = roundedBoxSdf(px, py, halfW, halfH, radius);
      const inside = -dist;

      let r = 128;
      let g = 128;

      if (inside >= 0 && inside < bevel) {
        const u = 1 - inside / bevel;
        const curve = u * u * (0.45 + 0.55 * u);
        const gx =
          roundedBoxSdf(px + eps, py, halfW, halfH, radius) -
          roundedBoxSdf(px - eps, py, halfW, halfH, radius);
        const gy =
          roundedBoxSdf(px, py + eps, halfW, halfH, radius) -
          roundedBoxSdf(px, py - eps, halfW, halfH, radius);
        const len = Math.hypot(gx, gy) || 1;
        const nx = gx / len;
        const ny = gy / len;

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

export default function Navbar({ activeSection }) {
  const navRef = useRef(null);
  const faceRef = useRef(null);
  const pillRef = useRef(null);
  const linkRefs = useRef({});

  const [glassLens, setGlassLens] = useState({
    enabled: false,
    width: 300,
    height: 46,
    scale: 22,
    mapUrl: "",
  });

  function updateIndicators() {
    const activeEl = linkRefs.current[activeSection];
    const faceEl = faceRef.current;
    const pillEl = pillRef.current;
    if (!activeEl) return;

    if (faceEl) {
      const faceX = activeEl.offsetLeft + activeEl.offsetWidth / 2 - 13;
      faceEl.style.transform = `translate3d(${faceX}px, 0, 0)`;
    }
    if (pillEl) {
      pillEl.style.width = `${activeEl.offsetWidth}px`;
      pillEl.style.transform = `translate3d(${activeEl.offsetLeft}px, 0, 0)`;
    }
  }

  useLayoutEffect(() => {
    updateIndicators();
  }, [activeSection]);

  useEffect(() => {
    const navEl = navRef.current;
    const canRefract = supportsSvgBackdropFilter();

    const syncNavGeometry = () => {
      updateIndicators();
      if (!navEl || !canRefract) return;
      const width = Math.round(navEl.offsetWidth);
      const height = Math.round(navEl.offsetHeight);
      if (width < 8 || height < 8) return;

      setGlassLens((prev) => {
        if (prev.enabled && prev.width === width && prev.height === height && prev.mapUrl) {
          return prev;
        }
        return {
          enabled: true,
          width,
          height,
          scale: Math.round(Math.min(height * 0.65, 28)),
          mapUrl: createLiquidGlassMap(width, height),
        };
      });
    };

    const resizeObserver = navEl ? new ResizeObserver(syncNavGeometry) : null;
    if (navEl && resizeObserver) resizeObserver.observe(navEl);

    syncNavGeometry();
    window.addEventListener("resize", syncNavGeometry);
    document.fonts?.ready.then(syncNavGeometry);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncNavGeometry);
    };
  }, [activeSection]);

  return (
    <>
      {glassLens.enabled && glassLens.mapUrl && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          style={{ position: "fixed", top: 0, left: 0, pointerEvents: "none", zIndex: 49 }}
        >
          <defs>
            <filter
              id={FILTER_ID}
              filterUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
              x="0"
              y="0"
              width={glassLens.width}
              height={glassLens.height}
            >
              <feImage
                id={MAP_ID}
                width={glassLens.width}
                height={glassLens.height}
                href={glassLens.mapUrl}
                preserveAspectRatio="none"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2={MAP_ID}
                xChannelSelector="R"
                yChannelSelector="G"
                scale={glassLens.scale}
              />
            </filter>
          </defs>
        </svg>
      )}

      <nav id="nav" ref={navRef} data-liquid-refract={glassLens.enabled ? "true" : undefined}>
        <div className="nav-glass-lens" aria-hidden="true" />
        <span className="nav-pill" ref={pillRef} aria-hidden="true" />
        <i className="face" id="face" ref={faceRef} aria-hidden="true" />
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={activeSection === item.id ? "on" : undefined}
            ref={(el) => {
              linkRefs.current[item.id] = el;
            }}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </>
  );
}
