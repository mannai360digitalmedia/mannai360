import { copy } from "./copy.js";
const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`;
export const seed = {
  copy,
  settings: {
    company: "Mannai360",
    tagline: "Ideas into impact.",
    email: "hello@mannai360.com",
    phone: "+91 98765 43210",
    address: "Mannargudi, Tamil Nadu, India",
    footer:
      "A fresh perspective. A complete solution. Your partner in building what comes next.",
    logo: "",
    instagram: "https://www.instagram.com/",
    linkedin: "https://www.linkedin.com/",
    seoTitle: "Mannai360 — Ideas into impact",
    seoDescription:
      "Thoughtful design, purposeful technology, and digital experiences that move your business forward.",
  },
  home: {
    eyebrow: "YOUR VISION. OUR 360° APPROACH.",
    heading: "Big ideas.\nBeautifully brought to life.",
    subtext:
      "We blend strategy, design, and technology to build brands and digital experiences that make a difference.",
    primaryCta: "Let’s build something",
    secondaryCta: "Explore our work",
    image: photo("photo-1522071820081-009f0129c71c"),
    showAbout: true,
    showServices: true,
    showProjects: true,
    showStats: true,
    showClients: true,
    showTestimonials: true,
    showCta: true,
    stats: [
      { id: "st1", label: "Projects delivered", value: 120 },
      { id: "st2", label: "Happy clients", value: 80 },
      { id: "st3", label: "Years of experience", value: 8 },
      { id: "st4", label: "Creative minds", value: 15 },
    ],
  },
  about: {
    heading: "Different perspectives.\nOne shared purpose.",
    story:
      "Mannai360 began with a simple idea: ambitious businesses deserve thoughtful digital experiences. From our roots in Mannargudi, we bring local understanding and a global perspective to every collaboration.",
    mission:
      "To turn meaningful ideas into accessible, useful digital experiences.",
    vision: "A world where every ambitious business has the tools to thrive.",
    values: [
      {
        id: "v1",
        title: "Stay curious",
        description: "We ask better questions before we design answers.",
      },
      {
        id: "v2",
        title: "Build together",
        description:
          "Open conversations and shared ownership make better work.",
      },
      {
        id: "v3",
        title: "Make it matter",
        description: "Every decision connects to a real business outcome.",
      },
    ],
    timeline: [
      {
        id: "tl1",
        year: "2018",
        title: "A small studio, a big idea",
        description:
          "Our journey started with brand design and a shared love of craft.",
      },
      {
        id: "tl2",
        year: "2021",
        title: "A complete digital partner",
        description:
          "We expanded into websites, products, and digital strategy.",
      },
      {
        id: "tl3",
        year: "2026",
        title: "Looking ahead, together",
        description:
          "Helping the next generation of businesses find their voice.",
      },
    ],
  },
  services: [
    {
      id: "s1",
      title: "Brand strategy & identity",
      description:
        "A clear story. A distinct identity. A brand that feels unmistakably you.",
      icon: "Sparkles",
      image: "",
      order: 1,
      visible: true,
      detail:
        "Discovery workshops, positioning, visual identity, brand guidelines, and everything your team needs to show up consistently.",
    },
    {
      id: "s2",
      title: "Web design & development",
      description:
        "Fast, intuitive websites that turn first impressions into lasting connections.",
      icon: "Monitor",
      image: "",
      order: 2,
      visible: true,
      detail:
        "Responsive UX and UI, accessible development, content management, performance optimization, and launch support.",
    },
    {
      id: "s3",
      title: "Digital marketing",
      description: "Find your people. Start a conversation. Grow with purpose.",
      icon: "ChartNoAxesCombined",
      image: "",
      order: 3,
      visible: true,
      detail:
        "Search strategy, social campaigns, content planning, and measurement that connects creative work to business goals.",
    },
    {
      id: "s4",
      title: "Product & UI/UX design",
      description:
        "Human-centered experiences that make the complex feel effortless.",
      icon: "Layers",
      image: "",
      order: 4,
      visible: true,
      detail:
        "User research, journey mapping, interactive prototypes, design systems, and usability testing.",
    },
  ],
  projects: [
    {
      id: "p1",
      title: "A fresh take on everyday living",
      client: "Forma Living",
      category: "Branding",
      image: photo("photo-1600210492486-724fe5c67fb0"),
      description:
        "A warm, considered identity for a new generation of interiors.",
      status: "Completed",
    },
    {
      id: "p2",
      title: "Good food. Great experiences.",
      client: "Harvest & Co.",
      category: "Web design",
      image: photo("photo-1498837167922-ddd27525d352"),
      description:
        "An inviting digital storefront for seasonal, thoughtfully sourced food.",
      status: "Completed",
    },
    {
      id: "p3",
      title: "Making room for better ideas",
      client: "Orbit Workspace",
      category: "UI/UX design",
      image: photo("photo-1497366754035-f200968a6e72"),
      description:
        "A simple booking experience for a more flexible working world.",
      status: "Completed",
    },
  ],
  clients: [
    {
      id: "c1",
      name: "Forma",
      industry: "Interiors",
      logo: "",
      testimonial:
        "Thoughtful from the first conversation to the final detail.",
      featured: true,
    },
    {
      id: "c2",
      name: "Harvest & Co.",
      industry: "Food & beverage",
      logo: "",
      testimonial: "A digital experience that feels exactly like us.",
      featured: true,
    },
    {
      id: "c3",
      name: "orbit",
      industry: "Workspaces",
      logo: "",
      testimonial: "They made a complicated journey feel effortless.",
      featured: true,
    },
    {
      id: "c4",
      name: "NOVA",
      industry: "Technology",
      logo: "",
      testimonial: "A collaborative team with a sharp eye for design.",
      featured: true,
    },
    {
      id: "c5",
      name: "terra",
      industry: "Lifestyle",
      logo: "",
      testimonial: "An identity we are proud to share.",
      featured: true,
    },
  ],
  testimonials: [
    {
      id: "t1",
      quote:
        "The team understood our vision from day one and turned it into something even better than we imagined. Thoughtful, collaborative, and a pleasure to work with.",
      name: "Ananya Raman",
      role: "Founder, Forma Living",
    },
    {
      id: "t2",
      quote:
        "Our new website captures the warmth of our brand. The whole process felt clear, collaborative, and genuinely personal.",
      name: "Karthik S.",
      role: "Co-founder, Harvest & Co.",
    },
  ],
  team: [
    {
      id: "tm1",
      name: "Arjun Kumar",
      role: "Strategy & partnerships",
      image: photo("photo-1500648767791-00dcc994a43e"),
      order: 1,
    },
    {
      id: "tm2",
      name: "Meera Iyer",
      role: "Design lead",
      image: photo("photo-1580489944761-15a19d654956"),
      order: 2,
    },
    {
      id: "tm3",
      name: "Rahul Dev",
      role: "Technology lead",
      image: photo("photo-1506794778202-cad84cf45f1d"),
      order: 3,
    },
  ],
  messages: [],
  subscribers: [],
  media: [],
  activity: [
    {
      id: "a1",
      text: "Welcome to your Mannai360 workspace",
      date: new Date().toISOString(),
    },
  ],
};
