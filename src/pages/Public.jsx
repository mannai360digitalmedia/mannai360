import { useState } from "react";
import { useLocation, useParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useForm } from "react-hook-form";
import { Mail, Phone, MapPin, Check } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useSite } from "../context/SiteContext";
import { submitMessage } from "../services/store";
import {
  Button,
  Card,
  Input,
  Reveal,
  SectionHeading,
  Badge,
} from "../components/UI";
import { Cta, ProjectCard, ServiceCard, serviceImage } from "./Home";

function clientBackdrop(client) {
  if (client.image) return client.image;
  const name = client.name.toLowerCase();
  const industry = client.industry?.toLowerCase() || "";
  if (/bakery/.test(name)) return "/client-images/bakery.webp";
  if (/paint/.test(name + industry)) return "/client-images/paints.webp";
  if (/furniture|annai traders/.test(name + industry)) return "/client-images/furniture.webp";
  if (/finance/.test(industry)) return "/client-images/finance.webp";
  if (/electronics/.test(industry)) return "/client-images/electronics.webp";
  if (/automotive|motors|tyres/.test(name + industry)) return "/client-images/automotive.webp";
  if (/hospitality|hotel|palace/.test(name + industry)) return "/client-images/hospitality.webp";
  if (/fashion|retail/.test(industry)) return "/client-images/fashion.webp";
  if (/beauty|wellness/.test(industry)) return "/client-images/beauty.webp";
  if (/food|beverage/.test(industry)) return "/client-images/food.webp";
  if (/digital|media/.test(industry)) return "/client-images/digital.webp";
  if (/enterprise/.test(industry)) return "/client-images/enterprise.webp";
  return "/client-images/digital.webp";
}

function ClientGrid({ clients }) {
  const reduced = useReducedMotion();

  return (
    <div className="client-showcase-grid">
      {clients.map((x, index) => (
            <motion.div
              key={x.id}
              className="client-showcase-cell"
              initial={reduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: (index % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
            >
              <article className="client-showcase-card" tabIndex={0} aria-label={`${x.name}, ${x.industry}`}>
                <div className="client-showcase-media">
                  <img className="client-showcase-backdrop" src={clientBackdrop(x)} alt="" loading="lazy" />
                  <div className="client-showcase-logo">
                    {x.logo ? (
                      <img
                        src={x.logo}
                        alt={`${x.name} logo`}
                        className={/^(Bismi Electronics Trichy|Annai Traders|ASM Motors|Mannai360 Digital Media)$/i.test(x.name) ? "client-showcase-logo--portrait" : undefined}
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <span>{x.name}</span>
                    )}
                  </div>
                </div>
                <div className="client-showcase-details">
                  <span className="client-showcase-index">CLIENT #{String(index + 1).padStart(2, "0")}</span>
                  <h3>{x.name}</h3>
                  <span className="client-showcase-industry">{x.industry}</span>
                  {x.testimonial && <p>{x.testimonial}</p>}
                </div>
              </article>
            </motion.div>
      ))}
    </div>
  );
}

function Contact() {
  const { data, notify } = useSite();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();
  const [sent, setSent] = useState(false);
  return (
    <div className="grid contact-grid">
      <Card>
        <h2>{data.copy.pages.tellUsAboutYourNextChapter}</h2>
        <p>{data.copy.pages.shareALittleAboutYourIdeaWe}</p>
        {sent ? (
          <div className="success" role="status">
            <Check />
            <h3>{data.copy.pages.yourMessageIsInGoodHands}</h3>
            <p>{data.copy.pages.thankYouForReachingOutYourMessage}</p>
            <Button onClick={() => setSent(false)}>
              {data.copy.pages.sendAnotherMessage}
            </Button>
          </div>
        ) : (
          <form
            className="form-grid"
            onSubmit={handleSubmit(async (values) => {
              try {
                await submitMessage(values);
                reset();
                setSent(true);
                notify("Message sent successfully.");
              } catch (e) {
                notify(e.message);
              }
            })}
          >
            <Input
              label="Your name"
              {...register("name", {
                required: "Please enter your name.",
                maxLength: 100,
              })}
              error={errors.name?.message}
            />
            <Input
              label="Email address"
              type="email"
              {...register("email", {
                required: "Please enter your email.",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email.",
                },
              })}
              error={errors.email?.message}
            />
            <Input label="Company (optional)" {...register("company")} />
            <Input
              label="Subject"
              {...register("subject", { required: "Please enter a subject." })}
              error={errors.subject?.message}
            />
            <div className="full">
              <Input
                label="What do you have in mind?"
                textarea
                rows={5}
                {...register("message", {
                  required: "Tell us about your idea.",
                  minLength: {
                    value: 10,
                    message: "Please write at least 10 characters.",
                  },
                })}
                error={errors.message?.message}
              />
            </div>
            <label className="checkbox full">
              <input type="checkbox" required />
              {data.copy.pages.iAgreeToThe}
              <Link to="/privacy">{data.copy.pages.privacyPolicy}</Link>.
            </label>
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send message"}
            </Button>
          </form>
        )}
      </Card>
      <aside className="contact-details">
        <p className="eyebrow">{data.copy.pages.letSConnect}</p>
        <h2>
          {data.copy.pages.greatThingsBegin}
          <br />
          {data.copy.pages.withAHello}
        </h2>
        {data.settings.email && (
          <a href={"mailto:" + data.settings.email}>
            <Mail />
            {data.settings.email}
          </a>
        )}
        {data.settings.phone && (
          <a href={"tel:" + data.settings.phone}>
            <Phone />
            {data.settings.phone}
          </a>
        )}
        <p>
          <MapPin />
          {data.settings.address}
        </p>
        {data.settings.address && (
          <div className="map-panel">
            <MapPin size={32} />
            <strong>{data.settings.address}</strong>
            <a
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(data.settings.address)
              }
              target="_blank"
              rel="noreferrer"
            >
              {data.copy.pages.exploreOnGoogleMaps}
            </a>
            <small>
              {data.copy.pages.mapPreviewIllustrativeOfficeLocation}
            </small>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function Public() {
  const { data } = useSite();
  const path = useLocation().pathname.split("/")[1];
  const { id } = useParams();
  const [filter, setFilter] = useState("All");
  const service = data.services.find((x) => x.id === id && x.visible);
  const titles = {
    about: data.copy.pages.builtOnCuriosityDrivenByPurpose,
    services: service?.title || data.copy.pages.yourNextChapterStartsHere,
    clients: data.copy.pages.goodCompanySharedSuccess,
    projects: data.copy.pages.aLittleOfWhatWeMakePossible,
    contact: data.copy.pages.letSCreateSomethingMeaningful,
    privacy: data.copy.pages.privacyPolicy,
    terms: data.copy.pages.termsOfUse,
  };
  const title = titles[path] || "A little off the beaten path.";
  return (
    <>
      <Helmet>
        <title>
          {title} | {data.settings.company}
        </title>
        <meta
          name="description"
          content={service?.description || data.settings.seoDescription}
        />
      </Helmet>
      <Reveal className="page-heading">
        <div className="container">
          <p className="eyebrow">
            {path === "projects" ? "OUR WORK" : path.toUpperCase()}
          </p>
          <h1>{title}</h1>
          <p>
            {path === "about"
              ? data.about.heading
              : path === "contact"
                ? "A new idea, a big question, or just a hello. We're listening."
                : path === "projects"
                  ? "Thoughtful work for ambitious brands. Explore a few of our collaborations."
                  : "A complete perspective, with people at the heart of everything."}
          </p>
        </div>
      </Reveal>
      <Reveal className="container section">
        {path === "about" && (
          <>
            <div className="about-preview">
              <SectionHeading
                eyebrow={data.copy.pages.ourStory}
                title={data.about.heading}
              />
              <p>{data.about.story}</p>
            </div>
            <div className="grid two section-small">
              {["mission", "vision"].map((key) => (
                <Card key={key}>
                  <p className="eyebrow">OUR {key.toUpperCase()}</p>
                  <h3>{data.about[key]}</h3>
                </Card>
              ))}
            </div>
            <SectionHeading
              eyebrow={data.copy.pages.whatGuidesUs}
              title={data.copy.pages.ourValuesInEverythingWeDo}
            />
            <div className="grid three">
              {data.about.values.map((v) => (
                <Card key={v.id}>
                  <h3>{v.title}</h3>
                  <p>{v.description}</p>
                </Card>
              ))}
            </div>
            <div className="section-small">
              <SectionHeading
                eyebrow={data.copy.pages.thePeopleBehindThePossibilities}
                title={data.copy.pages.meetYourCollaborators}
              />
              <div className="grid three">
                {[...data.team]
                  .sort((a, b) => a.order - b.order)
                  .map((x) => (
                    <Card className="team-card" key={x.id}>
                      <img src={x.image} alt={x.name} loading="lazy" />
                      <h3>{x.name}</h3>
                      <p>{x.role}</p>
                    </Card>
                  ))}
              </div>
            </div>
            <SectionHeading
              title={data.copy.pages.aJourneyOfSmallStepsAndBig}
            />
            <div className="timeline">
              {data.about.timeline.map((x) => (
                <div key={x.id}>
                  <Badge>{x.year}</Badge>
                  <h3>{x.title}</h3>
                  <p>{x.description}</p>
                </div>
              ))}
            </div>
          </>
        )}
        {["services", "clients", "projects"].includes(path) &&
          !id &&
          !data[path]?.length && (
            <p role="status" className="empty">
              No {path} published yet.
            </p>
          )}
        {path === "services" &&
          (id ? (
            service ? (
              <div className="service-detail">
                <Badge>{data.copy.pages.ourExpertise}</Badge>
                <h2>{service.title}</h2>
                <p>{service.description}</p>
                {serviceImage(service) && (
                  <img src={serviceImage(service)} alt={`${service.title} visual`} loading="lazy" />
                )}
                <p>{service.detail}</p>
                <Button to="/contact">
                  {data.copy.pages.discussYourProject}
                </Button>
              </div>
            ) : (
              <>
                <h2>{data.copy.pages.serviceNotFound}</h2>
                <Button to="/services">{data.copy.pages.browseServices}</Button>
              </>
            )
          ) : (
            <div className="grid service-grid">
              {data.services
                .filter((x) => x.visible)
                .sort((a, b) => a.order - b.order)
                .map((x) => (
                  <ServiceCard key={x.id} item={x} />
                ))}
            </div>
          ))}
        {path === "clients" && (
          <>
            <SectionHeading
              title={data.copy.pages.betterTogether}
              description={
                data.copy.pages
                  .illustrativeCollaborationsAcrossIndustriesUnitedByA
              }
            />
            <ClientGrid clients={data.clients} />
            <div className="section-small">
              <SectionHeading
                title={data.copy.pages.fromASharedIdeaToAFinished}
              />
              <div className="grid three">
                {data.projects.map((x) => (
                  <ProjectCard key={x.id} item={x} />
                ))}
              </div>
            </div>
          </>
        )}
        {path === "projects" && (
          <>
            <div className="filters" aria-label="Filter projects">
              {["All", ...new Set(data.projects.map((x) => x.category))].map(
                (x) => (
                  <button
                    className={filter === x ? "active" : ""}
                    aria-pressed={filter === x}
                    key={x}
                    onClick={() => setFilter(x)}
                  >
                    {x}
                  </button>
                ),
              )}
            </div>
            <div className="grid three">
              {data.projects
                .filter((x) => filter === "All" || filter === x.category)
                .map((x) => (
                  <ProjectCard key={x.id} item={x} />
                ))}
            </div>
          </>
        )}
        {path === "contact" && <Contact />}
        {path === "privacy" && (
          <article className="prose">
            <h2>{data.copy.pages.yourInformation}</h2>
            <p>
              {
                data.copy.pages
                  .thisDemonstrationStoresContactMessagesNewsletterSubscriptions
              }
            </p>
            <h2>{data.copy.pages.externalServices}</h2>
            <p>{data.copy.pages.fontsLoadFromGoogleFontsAndSample}</p>
            <h2>{data.copy.pages.questionsAndDeletion}</h2>
            <p>
              {data.copy.pages.contact}
              {data.settings.email}
              {data.copy.pages.forQuestionsDemoRecordsCanBeDeleted}
            </p>
          </article>
        )}
        {path === "terms" && (
          <article className="prose">
            <h2>{data.copy.pages.demonstrationUse}</h2>
            <p>{data.copy.pages.thisSiteIsAWorkingDemonstrationOf}</p>
            <h2>{data.copy.pages.contentAndAvailability}</h2>
            <p>{data.copy.pages.contentIsSuppliedForEvaluationNoCommercial}</p>
          </article>
        )}
        {!titles[path] && (
          <div className="empty">
            <h2>{data.copy.pages["404PageNotFound"]}</h2>
            <p>{data.copy.pages.letSGetYouBackToSomething}</p>
            <Button to="/">{data.copy.pages.backToHome}</Button>
          </div>
        )}
      </Reveal>
      {["about", "services", "projects", "clients"].includes(path) && <Cta />}
    </>
  );
}
