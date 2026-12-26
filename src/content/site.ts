export const EMAIL = "contact@brends.me";

export const site = {
  name: "Brendon Franco",
  url: "https://brends.me",
  role: "Software Engineer",
  tagline: "Software Engineer focused on building high-quality interfaces",
  pitch: "I build interfaces that are precise, fast, and reliable.",
  experienceLine: "5+ years turning design into production-ready interfaces.",
  github: "https://github.com/Brendovisk",
  linkedin: "https://www.linkedin.com/in/brendonfranco",
  source: "https://github.com/Brendovisk/brendon-portfolio",
  resume: "/resume.pdf",
  about: [
    "With 5+ years of experience, I specialize in translating design into production-ready applications — working closely with designers and product teams to refine ideas and make them real.",
    "I’m not a designer, but I care deeply about how things look and feel.",
    "I focus on the execution: structure, motion, performance, and clarity.",
    "From early discussions to final implementation, I help shape solutions and deliver them with consistency and quality.",
  ],
  whatIDo: [
    "Turn design concepts into polished, production-ready interfaces",
    "Collaborate with designers to refine interactions and UX details",
    "Architect scalable and maintainable frontend systems",
    "Ensure performance, accessibility, and clean code standards",
  ],
  stack: ["Next.js", "TypeScript", "React", "Node.js", "Tailwind", "MongoDB", "AWS", "Linux", "Jest", "GitHub"],
  experience: [
    {
      role: "Software Engineer",
      company: "Resquared",
      period: "Jan 2025 — Present",
      place: "Remote (US)",
      summary:
        "Part of a very small team that rebuilt an entire legacy app in Next.js and TypeScript in roughly two months. Now evolving it closely with product and design, keeping the UI consistent and high quality.",
    },
    {
      role: "Fullstack Developer",
      company: "Freelancer",
      period: "May 2024 — Dec 2024",
      place: "Remote",
      summary:
        "Built web applications on my own, end to end: frontend, backend, architecture and deployment, including setting up and maintaining VPS servers.",
    },
    {
      role: "Frontend Developer",
      company: "Pride Innovations",
      period: "Apr 2021 — Feb 2024",
      place: "Brazil",
      summary:
        "Built websites and complete systems used by tens of thousands of people, across legacy and modern stacks, while improving frontend structure and development practices.",
    },
  ],
  recommendation: {
    quote: [
      "I hired Brendon at Resquared and worked with him through 2025. What stood out from his first weeks was his attention to detail. He’d test our redesign across browsers on his own initiative and make sure it looked right everywhere.",
      "When we decided to rebuild the frontend from scratch, he was one of the two engineers I trusted to start it. He’s thoughtful and proactive, and he cares about what he’s building and who it’s for, not just the code.",
      "He’s also extremely good to work with. He always brought good vibes to the team.",
    ],
    closing: "I’d hire him again in a heartbeat.",
    name: "Paulo André",
    title: "Former CTO @Resquared",
  },
  testimonials: [
    {
      quote:
        "Brendon combines technical excellence with clear communication and natural leadership, consistently raising the level of the team.",
      name: "William Spada",
      title: "Software Developer @Codeminer42",
    },
    {
      quote:
        "A highly dedicated professional with strong frontend expertise, always willing to share knowledge and improve the team’s workflow.",
      name: "Rafael Krueger",
      title: "Software Engineer @Google",
    },
  ],
} as const;

export const mailto = `mailto:${EMAIL}`;
