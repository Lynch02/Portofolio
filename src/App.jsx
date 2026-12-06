import { useCallback, useEffect, useRef, useState } from "react";
import { PORTFOLIO_DATA } from "./data/portfolioData";
import { Topography } from "@/components/ui/topography";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Portfolio from "./components/Portfolio";
import Gallery from "./components/Gallery";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import MusicWidget from "./components/MusicWidget";

const SECTION_IDS = ["home", "about", "portfolio", "gallery", "contact"];

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function scrollRatio(el, scrollYFloat) {
  if (!el) return 0;
  const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
  const scrollable = el.offsetHeight - viewportHeight;
  return scrollable > 0 ? clamp((scrollYFloat - el.offsetTop) / scrollable) : 0;
}

function findClosestTimelineIndex(items) {
  let bestIndex = 0;
  let bestDistance = Infinity;
  const centerY = window.innerHeight / 2;

  items.forEach((el, index) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const distance = Math.abs(rect.top + rect.height / 2 - centerY);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });

  return bestIndex;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("projects");
  const [activeSection, setActiveSection] = useState("home");
  const [activeEduIndex, setActiveEduIndex] = useState(0);
  const [activeExpIndex, setActiveExpIndex] = useState(0);
  const [toast, setToast] = useState({ message: "", visible: false });

  const toastTimerRef = useRef(null);
  const lenisRef = useRef(null);
  const topoMixRef = useRef(0);
  const topoScrollRef = useRef(0);

  const heroRefs = {
    heroRef: useRef(null),
    skyRef: useRef(null),
    mtnRef: useRef(null),
    personGroupRef: useRef(null),
    forestRef: useRef(null),
    shadeRef: useRef(null),
    welcomeRef: useRef(null),
  };

  const eduRefs = useRef([]);
  const expRefs = useRef([]);

  const bigRef = useRef(null);
  const bigSurfaceRef = useRef(null);
  const bigTitleRef = useRef(null);
  const plistRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast({ message, visible: true });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2200);
  }, []);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    const mobileViewport = window.matchMedia("(max-width: 760px)");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const Lenis = window.Lenis;
    let lastMobileUiUpdate = 0;

    if (!gsap || !ScrollTrigger || !Lenis) {
      throw new Error("GSAP, ScrollTrigger, or Lenis failed to load from the CDN.");
    }

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const hero = heroRefs.heroRef.current;
    const forest = heroRefs.forestRef.current;
    const welcome = heroRefs.welcomeRef.current;
    const personGroup = heroRefs.personGroupRef.current;
    const mtn = heroRefs.mtnRef.current;
    const sky = heroRefs.skyRef.current;
    const shade = heroRefs.shadeRef.current;

    function updateVisuals(scrollYFloat) {
      topoScrollRef.current = scrollYFloat;
      const big = bigRef.current;
      const bigSurface = bigSurfaceRef.current;
      const bigTitle = bigTitleRef.current;
      const plist = plistRef.current;

      if (big && bigSurface && bigTitle && plist) {
        const q = scrollRatio(big, scrollYFloat);
        const titleX = mobileViewport.matches ? 28 - q * 85 : 55 - q * 140;
        const titleRotation = mobileViewport.matches ? 0 : -4 + q * 4;
        bigTitle.style.transform = `translate3d(${titleX}vw, 0, 0) rotate(${titleRotation}deg)`;

        const mix = clamp((q - 0.55) / 0.35);
        topoMixRef.current = mix;
        bigSurface.style.opacity = String(mix);
        bigTitle.style.color = mix > 0.5 ? "#111" : "#f4f7fb";

        document.body.classList.toggle(
          "light",
          q > 0.6 || scrollYFloat > plist.offsetTop - 200
        );
      }

      let currentSection = "home";
      const now = performance.now();
      if (!mobileViewport.matches || now - lastMobileUiUpdate >= 150) {
        lastMobileUiUpdate = now;
        SECTION_IDS.forEach((id) => {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) {
            currentSection = id;
          }
        });
        setActiveSection((prev) => (prev === currentSection ? prev : currentSection));

        const nextEduIndex = findClosestTimelineIndex(eduRefs.current);
        setActiveEduIndex((prev) => (prev === nextEduIndex ? prev : nextEduIndex));

        const nextExpIndex = findClosestTimelineIndex(expRefs.current);
        setActiveExpIndex((prev) => (prev === nextExpIndex ? prev : nextExpIndex));
      }
    }

    const media = gsap.matchMedia();
    if (hero && forest && welcome && personGroup && mtn && sky && shade) {
      const createHeroTimeline = (isMobile) => {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        timeline.fromTo(
          forest,
          { scale: 1, opacity: 1 },
          { scale: isMobile ? 1.45 : 2.85, opacity: 0, duration: 0.28, ease: "none" },
          0
        );
        timeline.fromTo(
          welcome,
          { opacity: 0, y: isMobile ? "4vh" : "6vh", scale: isMobile ? 0.96 : 0.92 },
          { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "none" },
          isMobile ? 0.26 : 0.32
        );

        const exitStart = isMobile ? 0.54 : 0.58;
        const exitDuration = 1 - exitStart;
        timeline.to(welcome, { y: isMobile ? "-14vh" : "-18vh", duration: exitDuration, ease: "none" }, exitStart);
        timeline.to(
          welcome,
          { opacity: 0, duration: isMobile ? 0.18 : 0.168, ease: "none" },
          isMobile ? 0.78 : 0.811
        );
        timeline.to(
          personGroup,
          { y: isMobile ? "-50vh" : "-54vh", scale: 1.02, duration: exitDuration, ease: "none" },
          exitStart
        );
        timeline.to(
          mtn,
          { y: isMobile ? "9vh" : "13vh", scale: isMobile ? 1.02 : 1.025, opacity: isMobile ? 0.78 : 0.75, duration: exitDuration, ease: "none" },
          exitStart
        );
        timeline.to(
          sky,
          { y: isMobile ? "4vh" : "5vh", scale: isMobile ? 1.03 : 1.04, duration: exitDuration, ease: "none" },
          exitStart
        );
        timeline.to(shade, { opacity: isMobile ? 0.86 : 0.88, duration: exitDuration, ease: "none" }, exitStart);

        return timeline;
      };

      media.add("(max-width: 760px)", () => createHeroTimeline(true));
      media.add("(min-width: 761px)", () => createHeroTimeline(false));
    }

    const lenis = new Lenis({
      autoRaf: false,
      anchors: !prefersReducedMotion,
      lerp: prefersReducedMotion ? 1 : 0.1,
      smoothWheel: !prefersReducedMotion,
    });
    lenisRef.current = lenis;

    const unsubscribeScroll = lenis.on("scroll", () => {
      ScrollTrigger.update();
      updateVisuals(lenis.scroll);
    });
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    let lastWidth = window.innerWidth;
    function onResize() {
      const nextWidth = window.innerWidth;
      if (nextWidth !== lastWidth) {
        lastWidth = nextWidth;
        ScrollTrigger.refresh();
      }
      updateVisuals(lenis.scroll);
    }

    function onOrientationChange() {
      lastWidth = window.innerWidth;
      ScrollTrigger.refresh();
      updateVisuals(lenis.scroll);
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onOrientationChange);
    updateVisuals(lenis.scroll);

    return () => {
      unsubscribeScroll();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onOrientationChange);
      gsap.ticker.remove(raf);
      media.revert();
      lenis.destroy();
      lenisRef.current = null;
      document.body.classList.remove("light");
    };
  }, []);

  function handleSelectFolder(categoryKey) {
    setActiveTab(categoryKey);
    const plistEl = plistRef.current;
    if (plistEl && lenisRef.current) {
      lenisRef.current.scrollTo(plistEl, {
        immediate: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    }
  }

  return (
    <>
      <Topography
        className="min-h-[32rem]"
        angle={90}
        detail={0}
        fill={0.14}
        lineWidth={0.75}
        warp={0}
        mixRef={topoMixRef}
        scrollYRef={topoScrollRef}
      />
      <Navbar activeSection={activeSection} />
      <Hero refs={heroRefs} />
      <About
        data={PORTFOLIO_DATA}
        activeEduIndex={activeEduIndex}
        activeExpIndex={activeExpIndex}
        eduRefs={eduRefs}
        expRefs={expRefs}
        onSelectFolder={handleSelectFolder}
      />
      <Portfolio
        data={PORTFOLIO_DATA}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        bigRef={bigRef}
        bigSurfaceRef={bigSurfaceRef}
        bigTitleRef={bigTitleRef}
        plistRef={plistRef}
      />
      <Gallery />
      <Contact links={PORTFOLIO_DATA.links} onShowToast={showToast} />
      <Footer />
      <MusicWidget />
      <Toast message={toast.message} visible={toast.visible} />
    </>
  );
}
