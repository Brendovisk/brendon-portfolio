export const EMAIL = "contact@brends.me";

export const site = {
  name: "Brendon Franco",
  role: "Frontend Engineer",
  tagline: "Frontend Engineer focused on building high-quality interfaces",
  pitch: "I build interfaces that are precise, fast, and reliable.",
  experienceLine: "5+ years turning design into production-ready interfaces.",
  github: "https://github.com/Brendovisk",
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
        "Building and maintaining scalable frontend applications using Next.js and TypeScript. Working closely with product and design to deliver consistent, high-quality UI.",
    },
    {
      role: "Fullstack Developer",
      company: "Freelancer",
      period: "May 2024 — Jan 2025",
      place: "Remote",
      summary:
        "Delivered complete web applications—from backend to frontend — focusing on reliability and clean architecture.",
    },
    {
      role: "Frontend Developer",
      company: "Pride Innovations",
      period: "Apr 2021 — Feb 2024",
      place: "Brazil",
      summary:
        "Worked across both legacy and modern stacks, helping improve frontend structure and development practices.",
    },
  ],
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
      title: "Software Engineer @Pride Global",
    },
  ],
} as const;

export const mailto = `mailto:${EMAIL}`;
