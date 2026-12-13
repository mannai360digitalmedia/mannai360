import "./blue-palette.css";
import { PublicMotionProvider } from "./PublicMotion";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X, Instagram, Linkedin, ChevronUp } from "lucide-react";
import { useSite } from "../context/SiteContext";
import { subscribe } from "../services/store";
import { Button } from "./UI";
import { motion, useReducedMotion } from "framer-motion";
const links = [
  ["/", "Home"],
  ["/about", "About us"],
  ["/services", "Services"],
  ["/clients", "Our clients"],
  ["/contact", "Contact"],
];
export function Logo() {
  const { data } = useSite();
  const uploadedLogo = data.settings.logo;
  return (
    <Link
      to="/"
      className="logo brand-image-logo"
      aria-label={data.settings.company + " home"}
    >
      <span
        className={
          uploadedLogo
            ? "brand-logo-frame custom-brand-logo"
            : "brand-logo-frame"
        }
      >
        <img
          src={uploadedLogo || "/mannai360-logo.png"}
          alt={data.settings.company + " Digital Media"}
        />
      </span>
    </Link>
  );
}
export default function Layout() {
  const { data, notify } = useSite();
  const s = data.settings;
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 100);
    window.addEventListener("scroll", update);
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <PublicMotionProvider>
      <div className="public-blue">
        <a className="skip-link" href="#main">
          {data.copy.layout.skipToContent}
        </a>
        <header className={scrolled ? "site-header scrolled" : "site-header"}>
          <div className="container nav">
            <Logo />
            <nav
              aria-label="Main navigation"
              className={open ? "nav-links open" : "nav-links"}
            >
              {links.map(([path, label]) => (
                <NavLink end={path === "/"} key={path} to={path}>
                  {label}
                </NavLink>
              ))}
            </nav>
            <Button to="/contact" className="nav-cta">
              {data.copy.layout.letSTalk}
            </Button>
            <button
              className="menu-toggle icon-button"
              aria-label={open ? "Close navigation" : "Open navigation"}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <main id="main">
          <motion.div
            key={location.pathname}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.div>
        </main>
        <footer>
          <div className="container footer-grid">
            <div>
              <Logo />
              <p>{s.footer}</p>
              <div className="row">
                <a href={s.linkedin} aria-label="LinkedIn">
                  <Linkedin size={20} />
                </a>
                <a href={s.instagram} aria-label="Instagram">
                  <Instagram size={20} />
                </a>
              </div>
            </div>
            <div>
              <h3>{data.copy.layout.explore}</h3>
              {links.slice(1).map(([path, label]) => (
                <Link key={path} to={path}>
                  {label}
                </Link>
              ))}
            </div>
            <div>
              <h3>{data.copy.layout.whatWeDo}</h3>
              {data.services
                .filter((x) => x.visible)
                .map((x) => (
                  <Link key={x.id} to={"/services/" + x.id}>
                    {x.title}
                  </Link>
                ))}
            </div>
            <div>
              <h3>{data.copy.layout.stayInTheLoop}</h3>
              <p>{data.copy.layout.aLittleInspirationDeliveredOccasionally}</p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  try {
                    await subscribe(new FormData(form).get("email"));
                    notify("Thanks for subscribing!");
                    form.reset();
                  } catch (err) {
                    notify(err.message);
                  }
                }}
              >
                <label className="sr-only" htmlFor="newsletter">
                  {data.copy.layout.emailAddress}
                </label>
                <div className="newsletter">
                  <input
                    id="newsletter"
                    name="email"
                    type="email"
                    placeholder="Your email address"
                    required
                  />
                  <button aria-label="Subscribe">
                    {data.copy.layout.join}
                  </button>
                </div>
              </form>
              <a href={"mailto:" + s.email}>{s.email}</a>
              <a href={"tel:" + s.phone}>{s.phone}</a>
              <p>{s.address}</p>
            </div>
          </div>
          <div className="container footer-bottom">
            <span>
              © {new Date().getFullYear()} {s.company}
              {data.copy.layout.allRightsReserved}
            </span>
            <span>
              <Link to="/privacy">{data.copy.layout.privacyPolicy}</Link> ·{" "}
              <Link to="/terms">{data.copy.layout.terms}</Link>
            </span>
            <span>
              Designed &amp; Developed by{" "}
              <a
                href="https://uxonicdigital.com"
                target="_blank"
                rel="noreferrer"
              >
                Uxonic
              </a>
            </span>
          </div>
          <p className="demo-note">
            {
              data.copy.layout
                .demonstrationWebsiteClientsTeamTestimonialsResultsAnd
            }
          </p>
        </footer>
        {scrolled && (
          <button
            className="scroll-top icon-button"
            aria-label="Scroll to top"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              })
            }
          >
            <ChevronUp />
          </button>
        )}
      </div>
    </PublicMotionProvider>
  );
}
