import { useEffect, useMemo, useState } from "react";
import avatarImg from "../assets/images/avatar.png";
import forestPhoto from "../assets/images/forest-frame.webp";
import mountainPhoto from "../assets/images/hero-mountain.webp";
import skyPhoto from "../assets/images/hero-sky.jpg";
import personPhoto from "../assets/images/person.webp";
import nusaLogo from "../assets/images/timeline/nusa-2-roleplay.jpg";
import yomartLogo from "../assets/images/timeline/yomart.png";
import disnakerLogo from "../assets/images/timeline/disnaker-jabar.jpg";
import politeknikLogo from "../assets/images/timeline/politeknik-pajajaran.png";
import smknLogo from "../assets/images/timeline/smkn1-majalaya.jpg";
import Folder from "@/components/ui/Folder";
import TechText from "@/components/ui/TechText";

const FOLDER_PHOTOS = [forestPhoto, mountainPhoto, skyPhoto, personPhoto, avatarImg];

const FOLDER_CATEGORIES = [
  { key: "projects", label: "Projects" },
  { key: "certs", label: "Certificates" },
];

const TIMELINE_LOGOS = {
  edu: [politeknikLogo, smknLogo],
  exp: [nusaLogo, yomartLogo, disnakerLogo],
};

function splitNameLines(name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return [];
  const words = trimmed.split(/\s+/);
  if (words.length <= 1 || trimmed.length <= 12) return [trimmed];
  const target = Math.ceil(trimmed.length / 2);
  let firstLine = words[0];
  let splitIndex = 1;
  while (splitIndex < words.length - 1 && (firstLine + " " + words[splitIndex]).length <= target + 2) {
    firstLine += " " + words[splitIndex];
    splitIndex++;
  }
  return [firstLine, words.slice(splitIndex).join(" ")];
}

function TimelineList({ id, items, activeIndex, itemRefs }) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const currentIndex = selectedIndex ?? hoveredIndex ?? activeIndex;

  useEffect(() => {
    setSelectedIndex(null);
  }, [activeIndex]);

  return (
    <div id={id} className="timeline-list">
      {items.map((entry, index) => {
        const logo = TIMELINE_LOGOS[id]?.[index];
        return (
          <button
            type="button"
            key={`${entry[0]}-${entry[1]}-${index}`}
            className={index === currentIndex ? "it on" : "it"}
            aria-current={index === currentIndex ? "step" : undefined}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex(null)}
            onClick={() => setSelectedIndex(index)}
            onKeyDown={(event) => {
              const step = ["ArrowDown", "ArrowRight"].includes(event.key)
                ? 1
                : ["ArrowUp", "ArrowLeft"].includes(event.key)
                  ? -1
                  : 0;
              if (!step || items.length < 2) return;
              event.preventDefault();
              const nextIndex = (index + step + items.length) % items.length;
              setSelectedIndex(nextIndex);
              itemRefs.current[nextIndex]?.focus();
            }}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
          >
            <span className="num">{index + 1}</span>
            <div className="timeline-entry">
              <div className="r">
                <span className="company-name">
                  {logo && <img className="timeline-logo" src={logo} alt="" />}
                  <span>{entry[0]}</span>
                </span>
                <span className="timeline-year">{entry[1]}</span>
              </div>
              <b>{entry[2]}</b>
              {entry[3] && entry[3] !== "Keterangan" && (
                <small className="timeline-meta">{entry[3]}</small>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function About({
  data,
  activeEduIndex,
  activeExpIndex,
  eduRefs,
  expRefs,
  onSelectFolder,
}) {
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

  const folderItems = useMemo(
    () =>
      Object.fromEntries(
        FOLDER_CATEGORIES.map(({ key }, categoryIndex) => [
          key,
          data[key].slice(0, 6).map(([title, description, image], itemIndex) => ({
            title,
            description,
            image: image || FOLDER_PHOTOS[(categoryIndex + itemIndex) % FOLDER_PHOTOS.length],
            alt: `${title} preview`,
          })),
        ])
      ),
    [data]
  );

  return (
    <section id="about" className="dark pad">
      <h2 className="title">About Me</h2>

      <div className="profile">
        <div>
          <div className="profile-name" id="nm">
            <div className="tech-text-row">
              <TechText
                text="Hi, I'm"
                align={isMobile ? "center" : "left"}
                fontWeight={700}
                fontSize={isMobile ? 42 : 52}
                letterSpacing={-0.03}
                color="#f4f7fb"
                accentColor="#2f5fe0"
                reveal="letter"
                dashLength={4}
                dashGap={2}
                specks={15}
                intro="none"
                introDuration={2}
                draggable={!isMobile}
                sweep={!isMobile}
                clickKick={!isMobile}
                guides={false}
              />
            </div>
            {splitNameLines(data.name).map((line, index) => (
              <div className="tech-text-row" key={`${line}-${index}`}>
                <TechText
                  text={line}
                  align={isMobile ? "center" : "left"}
                  fontWeight={700}
                  fontSize={isMobile ? 42 : 52}
                  letterSpacing={-0.03}
                  color="#2f5fe0"
                  accentColor="#f4f7fb"
                  reveal="letter"
                  dashLength={4}
                  dashGap={2}
                  specks={15}
                  intro="none"
                  introDuration={2}
                  draggable={!isMobile}
                  sweep={!isMobile}
                  clickKick={!isMobile}
                  guides={false}
                />
              </div>
            ))}
          </div>
          <a className="btn" href="#">
            View CV
          </a>
        </div>

        <div className="avatar" id="av">
          <img
            className="avatar-img"
            src={avatarImg}
            alt={data.name ? `${data.name} avatar` : "Avatar"}
          />
        </div>

        <div>
          <p id="bio">{data.bio}</p>
          <a className="btn" href="#portfolio">
            &lt;/&gt; View Projects
          </a>
        </div>
      </div>

      <div className="tls">
        <div>
          <h3>Education</h3>
          <TimelineList
            id="edu"
            items={data.edu}
            activeIndex={activeEduIndex}
            itemRefs={eduRefs}
          />
        </div>

        <div>
          <h3>Experience</h3>
          <TimelineList
            id="exp"
            items={data.exp}
            activeIndex={activeExpIndex}
            itemRefs={expRefs}
          />
        </div>
      </div>

      <div className="folders" id="folders">
        {FOLDER_CATEGORIES.map(({ key, label }) => (
          <div
            key={key}
            className="folder-card"
            data-k={key}
          >
            <Folder
              items={folderItems[key]}
              mode="flap"
              variant={isMobile ? "solid" : "glass"}
              layout={isMobile ? "stack" : "spread"}
              color="#383a40"
              paperColor="#c8c9cd"
              size={isMobile ? 1.12 : 1.38}
              label={label}
              theme="dark"
              frost={0.55}
              draggable={false}
              zoomOnClick={false}
              peek={!isMobile}
              tilt={isMobile ? 0 : 0.25}
              onItemClick={() => onSelectFolder(key)}
            />
            <div className="folder-summary" aria-hidden="true">
              <b>{folderItems[key].length}</b>
              <span>{label}</span>
            </div>
            <span className="folder-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
