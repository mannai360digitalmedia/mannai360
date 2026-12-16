import { usePublicMotion } from "./PublicMotion";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  useInView,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "./UI";
import { useSite } from "../context/SiteContext";
import "./blue-experience.css";
const studies = [
  {
    name: "Design",
    caption: "Brand identities and visual storytelling.",
    image: "design",
    alt: "Creative design illustration with a stylus and color swatches",
  },
  {
    name: "Social",
    caption: "Content made for your audience.",
    image: "social",
    alt: "Social media illustration with a phone and conversation icons",
  },
  {
    name: "Video",
    caption: "From the first frame to the final cut.",
    image: "video",
    alt: "Video production illustration with camera lenses and editing tracks",
  },
  {
    name: "Content",
    caption: "Stories worth watching and hearing.",
    image: "content",
    alt: "Content creation illustration with a microphone and studio light",
  },
  {
    name: "Marketing",
    caption: "Creative ideas with a clear direction.",
    image: "marketing",
    alt: "Digital marketing illustration with a target and blue chart",
  },
];
function MediaPicture({ study, hero = false }) {
  return (
    <img
      className="digital-media-picture"
      src={"/images/digital-media/" + study.image + ".jpg"}
      alt={hero ? "" : study.alt}
      width="1200"
      height="896"
      loading={hero ? "eager" : "lazy"}
      decoding="async"
    />
  );
}
export default function BlueExperience() {
  const { data } = useSite();
  const reduced = useReducedMotion();
  const { paused, setPaused } = usePublicMotion();
  const [active, setActive] = useState(2);
  const heroRef = useRef(null);
  const galleryRef = useRef(null);
  const galleryVisible = useInView(galleryRef, { amount: 0.35 });
  const [autoRotate, setAutoRotate] = useState(true);
  const [hovered, setHovered] = useState(false);
  const { scrollYProgress: galleryScroll } = useScroll({
    target: galleryRef,
    offset: ["start end", "center center"],
  });
  const galleryScale = useTransform(galleryScroll, [0, 1], [0.78, 1]);
  const galleryRotate = useTransform(galleryScroll, [0, 1], [16, 0]);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const orbitY = useTransform(scrollYProgress, [0, 1], [0, 220]);
  const still = reduced || paused;
  useEffect(() => {
    if (still || !autoRotate || hovered || !galleryVisible) return;
    const timer = setInterval(
      () => setActive((v) => (v + 1) % studies.length),
      2500,
    );
    return () => clearInterval(timer);
  }, [still, autoRotate, hovered, galleryVisible]);
  const home = data.home;
  const heading =
    home.heading && home.heading !== "Mannai360"
      ? home.heading
      : "A different angle.\nA whole new possibility.";
  function move(step) {
    setAutoRotate(false);
    setActive((v) => (v + step + studies.length) % studies.length);
  }
  return (
    <div className={"blue-experience" + (still ? " motion-paused" : "")}>
      <section
        ref={heroRef}
        className="blue-hero"
        aria-labelledby="blue-hero-title"
      >
        <div className="blue-ambient" aria-hidden="true" />
        <div className="blue-light-sweep" aria-hidden="true" />
        <motion.div
          className="blue-parallax-layer"
          style={{ y: still ? 0 : orbitY }}
        >
          <div className="blue-orbit" aria-hidden="true">
            <div className="blue-orbit-ticks" />
            {studies.map((study, i) => (
              <div
                className={"blue-orbit-card orbit-card-" + i}
                key={study.name}
              >
                <div className="orbit-card-inner">
                  <MediaPicture study={study} hero />
                  <span>{study.name}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
        <motion.div
          className="blue-hero-copy"
          initial={still ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="blue-kicker">
            <span aria-hidden="true">✳</span>{" "}
            {home.eyebrow || "MANNAI360 · A FRESH PERSPECTIVE"}
          </span>
          <h1 id="blue-hero-title">
            {heading.split("\n").map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </h1>
          <p>
            {home.subtext ||
              "Bring your next idea into focus. Let’s create something worth experiencing."}
          </p>
          <div className="blue-hero-actions">
            <Button to="/contact">
              {home.primaryCta || "Let’s create together"}
            </Button>
            <a className="blue-explore-link" href="#visual-playground">
              Explore the experience
            </a>
          </div>
        </motion.div>
        <div className="blue-hero-footer">
          <span>ONE BRAND. EVERY DIMENSION.</span>
          <button
            className="blue-motion-toggle"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            disabled={!!reduced}
          >
            {still ? <Play size={14} /> : <Pause size={14} />}{" "}
            {reduced
              ? "Reduced motion"
              : paused
                ? "Resume motion"
                : "Pause motion"}
          </button>
          <span className="blue-scroll-note">SCROLL TO DISCOVER</span>
        </div>
      </section>
      <section
        className="blue-playground"
        id="visual-playground"
        aria-labelledby="blue-playground-title"
      >
        <div className="blue-section-top">
          <span className="blue-kicker">DIGITAL MEDIA IN FOCUS</span>
          <h2 id="blue-playground-title">
            Ideas with <em>dimension.</em>
          </h2>
          <p>A little light. A little movement. A different way to see.</p>
        </div>
        <motion.div
          ref={galleryRef}
          style={{
            scale: still ? 1 : galleryScale,
            rotateX: still ? 0 : galleryRotate,
          }}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocusCapture={() => setAutoRotate(false)}
          className="blue-gallery"
          role="region"
          aria-roledescription="carousel"
          aria-label="Digital media creative disciplines"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              move(1);
            }
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              move(-1);
            }
          }}
        >
          <div className="blue-gallery-halo" aria-hidden="true" />
          {studies.map((study, i) => {
            let distance = (i - active + 5) % 5;
            if (distance > 2) distance -= 5;
            return (
              <button
                type="button"
                key={study.name}
                className={
                  "blue-glass-card" + (distance === 0 ? " is-selected" : "")
                }
                style={{
                  "--offset": distance,
                  "--depth": Math.abs(distance),
                }}
                onClick={() => {
                  setAutoRotate(false);
                  setActive(i);
                }}
                aria-label={"Explore " + study.name}
                aria-pressed={distance === 0}
              >
                <div className="blue-card-art">
                  <MediaPicture study={study} />
                </div>
                <div className="blue-card-copy">
                  <span>DIGITAL MEDIA</span>
                  <h3>{study.name}</h3>
                  <p>{study.caption}</p>
                </div>
              </button>
            );
          })}
        </motion.div>
        <p className="blue-art-note">
          Design, video, social media, content and digital marketing.
        </p>
      </section>
    </div>
  );
}
