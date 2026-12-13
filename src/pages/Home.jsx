import { DepthCard, ScrollReveal as Reveal } from "../components/PublicMotion";
import BlueExperience from "../components/BlueExperience";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  Sparkles,
  Monitor,
  ChartNoAxesCombined,
  Layers,
  Check,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useSite } from "../context/SiteContext";
import { Button, Card, SectionHeading, Badge } from "../components/UI";
export const icons = { Sparkles, Monitor, ChartNoAxesCombined, Layers };
export function serviceImage(item) {
  if (item.image) return item.image;
  const name = item.title?.toLowerCase() || "";
  if (/local seo|google business/.test(name)) return "/service-images/local-v2.webp";
  if (/seo|search engine/.test(name)) return "/service-images/seo-v2.webp";
  if (/meta ads|google ads|paid ads/.test(name)) return "/service-images/ads-v2.webp";
  if (/social media/.test(name)) return "/service-images/social-v2.webp";
  if (/content/.test(name)) return "/service-images/content-v2.webp";
  if (/email|sms/.test(name)) return "/service-images/email-v2.webp";
  if (/influencer|affiliate/.test(name)) return "/service-images/influencer-v2.webp";
  if (/analytics|reporting/.test(name)) return "/service-images/analytics-v2.webp";
  if (/app building|app development/.test(name)) return "/service-images/app-v2.webp";
  if (/web/.test(name)) return "/service-images/web-v2.webp";
  if (/ui\/ux|product design/.test(name)) return "/service-images/uiux-v2.webp";
  if (/brand/.test(name)) return "/service-images/brand-v2.webp";
  if (/marketing/.test(name)) return "/service-images/ads-v2.webp";
  return "";
}
export function ServiceCard({ item }) {
  const { data } = useSite();
  const reduced = useReducedMotion();
  const Icon = icons[item.icon] || Sparkles;
  return (
    <motion.div className="public-depth-card service-motion-card" initial={reduced ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}>
      <Card className="service-card">
        {serviceImage(item) && <div className="service-card__visual"><img className="service-card__image" src={serviceImage(item)} alt={`${item.title} visual`} loading="lazy" width="1200" height="900" /></div>}
        <span className="service-icon">
          <Icon />
        </span>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
        <Button to={"/services/" + item.id} variant="text-button">
          {data.copy.home.exploreService}
          <span aria-hidden="true">+</span>
        </Button>
      </Card>
    </motion.div>
  );
}
export function ProjectCard({ item }) {
  const { data } = useSite();
  return (
    <DepthCard>
      <Card className="project-card">
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          width="700"
          height="500"
        />
        <div>
          <Badge>{item.category}</Badge>
          <h3>{item.title}</h3>
          <p>{item.client}</p>
          <p className="project-description">{item.description}</p>
        </div>
      </Card>
    </DepthCard>
  );
}
function Counter({ value }) {
  const ref = useRef();
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [number, setNumber] = useState(0);
  useEffect(() => {
    if (!visible) return;
    if (reduced) {
      setNumber(value);
      return;
    }
    let frame;
    const start = performance.now();
    const tick = (time) => {
      const progress = Math.min((time - start) / 1200, 1);
      setNumber(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, value, reduced]);
  return <span ref={ref}>{reduced ? value : number}+</span>;
}
export function Cta() {
  const { data } = useSite();
  return (
    <Reveal className="container">
      <div className="cta">
        <div>
          <p className="eyebrow">
            {data.copy.home.goodThingsStartWithAConversation}
          </p>
          <h2>{data.copy.home.haveAnIdeaLetSMakeIt}</h2>
          <p>{data.copy.home.tellUsWhatSOnYourMind}</p>
        </div>
        <Button to="/contact" variant="amber">
          {data.copy.home.startAConversation}
        </Button>
      </div>
    </Reveal>
  );
}
export default function Home() {
  const { data } = useSite();
  const h = data.home;
  const reduced = useReducedMotion();
  const [slide, setSlide] = useState(0);
  const t = data.testimonials[slide % Math.max(data.testimonials.length, 1)];
  return (
    <>
      <Helmet>
        <title>{data.settings.seoTitle}</title>
        <meta name="description" content={data.settings.seoDescription} />
      </Helmet>
      <BlueExperience />
      {h.showClients && (
        <Reveal className="client-strip">
          <div className="container">
            <p>{data.copy.home.goodCompanyGreatCollaborations}</p>
            <div className="marquee">
              {[0, 1].map((n) => (
                <div className="logo-track" key={n} aria-hidden={n === 1}>
                  {data.clients
                    .filter((x) => x.featured)
                    .map((x) => (
                      <span key={x.id}>
                        {x.logo ? (
                          <img src={x.logo} alt={x.name} loading="lazy" />
                        ) : (
                          x.name
                        )}
                      </span>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      )}
      {h.showAbout && (
        <Reveal className="container section about-preview">
          <div>
            <p className="eyebrow">{data.copy.home.aLittleAboutUs}</p>
            <h2>
              {data.copy.home.moreThanAService}
              <br />
              <span className="blue-text">
                {data.copy.home.aPartnerInYourGrowth}
              </span>
            </h2>
          </div>
          <div>
            <p>{data.about.story}</p>
            <Button to="/about" variant="text-button">
              {data.copy.home.getToKnowMannai360}
              <span aria-hidden="true">+</span>
            </Button>
          </div>
        </Reveal>
      )}
      {h.showServices && (
        <Reveal className="section tinted">
          <div className="container">
            <SectionHeading
              eyebrow={data.copy.home.whatWeBringToTheTable}
              title={data.copy.home.oneTeamEveryPossibility}
              description={data.copy.home.theRightMixOfCreativityAndExpertise}
            >
              <Button to="/services" variant="secondary">
                {data.copy.home.allServices}
              </Button>
            </SectionHeading>
            <div className="grid four service-grid">
              {data.services
                .filter((x) => x.visible)
                .sort((a, b) => a.order - b.order)
                .slice(0, 4)
                .map((x) => (
                  <ServiceCard key={x.id} item={x} />
                ))}
            </div>
          </div>
        </Reveal>
      )}
      {h.showStats && (
        <Reveal className="container stats">
          {h.stats.map((x) => (
            <div key={x.id}>
              <Counter value={Number(x.value)} />
              <p>{x.label}</p>
            </div>
          ))}
        </Reveal>
      )}
      {h.showTestimonials && t && (
        <Reveal className="container testimonial-section">
          <p className="eyebrow">
            {data.copy.home.kindWordsLastingConnections}
          </p>
          <h2>{data.copy.home.goodWorkStartsWithGreatPeople}</h2>
          <div className="testimonial">
            <span className="quote-mark">“</span>
            <div className="star-row" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} size={16} fill="currentColor" />
              ))}
            </div>
            <blockquote>{t.quote}</blockquote>
            <strong>{t.name}</strong>
            <p>{t.role}</p>
            <div className="row carousel-controls">
              <button
                className="icon-button"
                aria-label="Previous testimonial"
                onClick={() =>
                  setSlide(
                    (slide - 1 + data.testimonials.length) %
                      data.testimonials.length,
                  )
                }
              >
                <ChevronLeft size={18} />
              </button>
              <span aria-live="polite">
                {(slide % data.testimonials.length) + 1} /{" "}
                {data.testimonials.length}
              </span>
              <button
                className="icon-button"
                aria-label="Next testimonial"
                onClick={() => setSlide(slide + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </Reveal>
      )}
      {h.showCta && <Cta />}
    </>
  );
}
