import { useEffect, useRef } from "react";

const HUES = [210, 28, 150, 330, 260, 190];
const TABS = [
  { key: "projects", label: "Projects" },
  { key: "certs", label: "Certificates" },
];

export default function Portfolio({
  data,
  activeTab,
  onTabChange,
  bigRef,
  bigSurfaceRef,
  bigTitleRef,
  plistRef,
}) {
  const trackRef = useRef(null);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [activeTab]);

  function scrollTrack(offset) {
    trackRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  }

  return (
    <div id="portfolio">
      <div className="big" id="big" ref={bigRef}>
        <div className="stick">
          <div className="big-surface" ref={bigSurfaceRef} aria-hidden="true" />
          <h2 id="bigt" ref={bigTitleRef}>
            PORTOFOLIO
          </h2>
        </div>
      </div>

      <section className="light-s pad" id="plist" ref={plistRef}>
        <h2 className="title">Portofolio</h2>

        <div className="tabs" id="tabs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              data-k={tab.key}
              className={activeTab === tab.key ? "on" : undefined}
              onClick={() => onTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="car">
          <button
            type="button"
            className="arr l"
            aria-label="Sebelumnya"
            id="pv"
            onClick={() => scrollTrack(-340)}
          >
            &#8249;
          </button>

          <div className="track" id="track" ref={trackRef}>
            {data[activeTab].map((entry, index) => {
              const hueA = HUES[index % 6];
              const hueB = HUES[(index + 2) % 6];
              const [title, description, image] = entry;

              return (
                <article className="card" key={`${activeTab}-${title}-${index}`}>
                  <div
                    className="thumb"
                    style={
                      image
                        ? undefined
                        : {
                            background: `linear-gradient(135deg, hsl(${hueA} 70% 55%), hsl(${hueB} 65% 38%))`,
                          }
                    }
                  >
                    {image ? (
                      <img
                        className="thumb-img"
                        src={image}
                        alt={title}
                        loading="lazy"
                      />
                    ) : (
                      title.slice(-1)
                    )}
                  </div>
                  <h4>{title}</h4>
                  <p>{description}</p>
                </article>
              );
            })}
          </div>

          <button
            type="button"
            className="arr r"
            aria-label="Berikutnya"
            id="nx"
            onClick={() => scrollTrack(340)}
          >
            &#8250;
          </button>
        </div>
      </section>
    </div>
  );
}
