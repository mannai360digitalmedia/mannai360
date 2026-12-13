import { copy } from "../../src/data/copy.js";
import { defaultPermissions } from "../../src/erp/context/permissions.js";
import { tables } from "./schema.js";

// Production initialization contains structure only, never invented business records.
export function emptyErp() {
  return {
    ...Object.fromEntries(Object.keys(tables).map((key) => [key, []])),
    permissions: defaultPermissions(),
    company: {
      name: "Mannai360",
      logo: "",
      address: "",
      email: "",
      phone: "",
      gstin: "",
      pan: "",
      bankName: "",
      accountNumber: "",
      ifsc: "",
      invoicePrefix: "M360",
      nextInvoice: 1,
      currency: "INR",
      financialYear: "",
      terms: "",
    },
  };
}
export function emptyWebsite() {
  const text = structuredClone(copy);
  text.layout.demonstrationWebsiteClientsTeamTestimonialsResultsAnd = "";
  text.pages.thisDemonstrationStoresContactMessagesNewsletterSubscriptions =
    "Contact messages and newsletter subscriptions are stored on our server so our team can respond.";
  text.pages.forQuestionsDemoRecordsCanBeDeleted =
    " for privacy and deletion requests.";
  text.pages.thankYouForReachingOutYourMessage =
    "Thank you for reaching out. Your message has been received.";
  text.pages.mapPreviewIllustrativeOfficeLocation = "";
  text.pages.demonstrationUse = "Website use";
  text.pages.thisSiteIsAWorkingDemonstrationOf =
    "Published information is managed by Mannai360. Contact us for current service availability.";
  text.pages.contentIsSuppliedForEvaluationNoCommercial =
    "Sending a message does not create a commercial agreement. Project scope and terms are agreed separately.";
  text.pages.fontsLoadFromGoogleFontsAndSample =
    "Fonts may load from Google Fonts. External links follow the destination’s policies.";
  text.pages.illustrativeCollaborationsAcrossIndustriesUnitedByA =
    "Published client information appears here.";
  return {
    copy: text,
    settings: {
      company: "Mannai360",
      tagline: "",
      email: "",
      phone: "",
      address: "",
      footer: "",
      logo: "",
      instagram: "",
      linkedin: "",
      seoTitle: "Mannai360",
      seoDescription: "",
    },
    home: {
      eyebrow: "",
      heading: "Mannai360",
      subtext: "",
      primaryCta: "Contact us",
      secondaryCta: "View projects",
      image: "",
      showAbout: false,
      showServices: false,
      showProjects: false,
      showStats: false,
      showClients: false,
      showTestimonials: false,
      showCta: true,
      stats: [],
    },
    about: {
      heading: "About Mannai360",
      story: "",
      mission: "",
      vision: "",
      values: [],
      timeline: [],
    },
    services: [],
    projects: [],
    clients: [],
    testimonials: [],
    team: [],
    messages: [],
    subscribers: [],
    media: [],
    activity: [],
  };
}

// Public website examples are intentionally separate from private ERP records.
export async function initialWebsite() {
  const { seed } = await import("../../src/data/seed.js");
  const site = structuredClone(seed);
  site.messages = [];
  site.subscribers = [];
  site.media = [];
  site.activity = [];
  const currentCopy = emptyWebsite().copy.pages;
  for (const key of [
    "thisDemonstrationStoresContactMessagesNewsletterSubscriptions",
    "forQuestionsDemoRecordsCanBeDeleted",
    "thankYouForReachingOutYourMessage",
  ])
    site.copy.pages[key] = currentCopy[key];
  return site;
}
