import heroSkyImg from "../assets/images/hero-sky.jpg";
import heroMountainImg from "../assets/images/hero-mountain.webp";
import personImg from "../assets/images/person.webp";
import forestFrameImg from "../assets/images/forest-frame.webp";

export default function Hero({ refs }) {
  const {
    heroRef,
    skyRef,
    mtnRef,
    personGroupRef,
    forestRef,
    shadeRef,
    welcomeRef,
  } = refs;

  return (
    <section id="home" className="hero" ref={heroRef}>
      <div className="stick">
        {/* Layer 1: Cloudy Sky Background */}
        <img
          className="layer hero-sky"
          id="sky"
          ref={skyRef}
          src={heroSkyImg}
          alt=""
          aria-hidden="true"
        />

        {/* Layer 2: Welcome Title (in front of sky, behind mountain peaks) */}
        <h1 className="welcome" id="welcome" ref={welcomeRef}>
          WELCOME TO MY
          <br />
          PORTOFOLIO
        </h1>

        {/* Layer 3: Cutout Mountain Peaks */}
        <img
          className="layer hero-mtn"
          id="mtn"
          ref={mtnRef}
          src={heroMountainImg}
          alt=""
          aria-hidden="true"
        />

        {/* Subtle Atmospheric Vignette */}
        <div className="layer shade" id="shade" ref={shadeRef} />

        {/* Layer 4: Person Silhouette + Jagged Black Rocky Mound SVG */}
        <div className="layer person-group" id="personGroup" ref={personGroupRef}>
          <div className="person-wrap">
            <img
              className="person-img"
              id="man"
              src={personImg}
              alt="Ginar"
            />
          </div>
          <svg
            className="soil-mound"
            viewBox="0 0 1440 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Back rocky ridge silhouette */}
            <path
              d="M0 98 L130 78 L235 88 L360 62 L490 74 L605 44 L710 34 L820 46 L945 36 L1085 60 L1215 48 L1340 72 L1440 86 L1440 200 L0 200 Z"
              fill="#070c16"
            />
            {/* Main dark rocky earth mound */}
            <path
              d="M0 118 C110 108, 195 88, 295 82 C390 76, 465 56, 555 50 C630 44, 675 36, 725 38 C795 40, 865 62, 960 66 C1070 70, 1175 52, 1285 66 C1360 76, 1405 88, 1440 96 L1440 200 L0 200 Z"
              fill="#02060f"
            />
          </svg>
          <div className="mound-base" aria-hidden="true" />
        </div>

        {/* Layer 5: Dark Blurred Foreground Forest Frame */}
        <img
          className="layer forest-shade"
          id="forestShade"
          ref={forestRef}
          src={forestFrameImg}
          alt=""
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
