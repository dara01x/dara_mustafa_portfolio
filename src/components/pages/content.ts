// The words and facts on the pages below the hero.
/** Keeps words like "X-ray" on one line. */
export const whole = (text: string) => text.replace(/-(?=\w)/g, "-\u2060");

export const about = {
  bio: "Software developer in Duhok, Kurdistan, with 6+ years of experience building production-grade web applications and AI-powered systems.",
  more: "I combine deep full-stack expertise, from React frontends to deep learning pipelines, with hands-on team leadership and a passion for teaching AI to the next generation.",
  now: ["CTO at Gulsher Group", "Duhok, Kurdistan, Iraq", "Available worldwide"],
  facts: [
    { value: "45+", name: "Projects shipped" },
    { value: "6+", name: "Years of experience" },
    { value: "3", name: "Languages", more: "Kurdish (native), English and Arabic (professional)" },
    { value: "B.Sc.", name: "Electrical & Computer Engineering", more: "University of Duhok, 2020\u00a0–\u2060\u00a02025" },
  ],
  strengths: [
    { name: "Full-stack development", text: "React, Next.js, Node.js, TypeScript, PostgreSQL" },
    { name: "AI & machine learning", text: "PyTorch, OpenCV, Scikit-learn, computer vision" },
    { name: "Leadership & teaching", text: "CTO at Gulsher Group, taught AI at two schools" },
    { name: "Reliable delivery", text: "6+ years shipping\u00a0impactful production software" },
  ],
};

export interface Role {
  title: string;
  company: string;
  type: string;
  place: string;
  period: string;
  /** The job of today. */
  now?: boolean;
  did: string[];
  with: string[];
}
export const roles: Role[] = [
  {
    title: "Chief Technology Officer",
    company: "Gulsher Group",
    type: "Full-time",
    place: "Duhok, Iraq",
    period: "May 2026 – Present",
    now: true,
    did: [
      "Lead an engineering organization of 7+ developers, owning technology strategy and end-to-end software delivery across the group's product portfolio.",
      "Set technical architecture, development standards, and the long-term technology roadmap governing all engineering work.",
      "Allocate engineering capacity across concurrent projects and grow the team through code review, technical guidance, and direct mentorship.",
    ],
    with: ["Technology Strategy", "Architecture", "Team Leadership", "Mentoring"],
  },
  {
    title: "Lead Software Developer",
    company: "Gulsher Group",
    type: "Full-time",
    place: "Duhok, Iraq",
    period: "February 2026 – May 2026",
    did: [
      "Led development of the company's internal business platforms and enterprise applications.",
      "Designed and implemented scalable full-stack solutions using Next.js, Node.js, and PostgreSQL.",
      "Mentored developers through code reviews and technical guidance.",
    ],
    with: ["Next.js", "Node.js", "PostgreSQL", "Code Review", "Mentoring"],
  },
  {
    title: "Tech Instructor",
    company: "Algorithmic International School",
    type: "Contract",
    place: "Duhok, Iraq",
    period: "September 2025 – July 2026",
    did: [
      "Taught AI, visual programming, and Python through hands-on, project-based curriculum.",
      "Designed lesson plans and coding projects that developed students' problem-solving, logic, and creativity.",
    ],
    with: ["Python", "AI/ML", "Visual Programming", "Project-Based Learning"],
  },
  {
    title: "AI Instructor",
    company: "Da Vinci International School",
    type: "Part-time",
    place: "Duhok, Iraq",
    period: "January 2026 – June 2026",
    did: [
      "Taught students aged 15–18 AI concepts, including how models learn from data and how to evaluate model outputs.",
      "Delivered practical lessons on responsible and safe AI use, output verification, and real-world applications.",
    ],
    with: ["AI Literacy", "Machine Learning", "Responsible AI"],
  },
  {
    title: "Software Developer",
    company: "Saziware Company",
    type: "Full-time",
    place: "Duhok, Iraq",
    period: "July 2021 – January 2026",
    did: [
      "Built and shipped full-stack web applications across multiple client products, owning features from database schema through frontend delivery.",
      "Designed and integrated RESTful APIs connecting frontends to databases and third-party services.",
      "Profiled and optimized database queries and frontend render paths to reduce page load times on high-traffic views.",
    ],
    with: ["React", "Node.js", "MongoDB", "Express.js", "TypeScript"],
  },
  {
    title: "Full-Stack Web Developer Intern",
    company: "Lelav Company",
    type: "Internship",
    place: "Duhok, Iraq",
    period: "February 2021 – June 2021",
    did: [
      "Delivered new features and seamless API integrations that improved application usability.",
      "Diagnosed and fixed bugs across the stack under the guidance of senior developers.",
      "Achieved 100% of sprint goals, contributing to on-time product releases.",
    ],
    with: ["React", "PHP", "MySQL", "REST APIs", "CSS3"],
  },
  {
    title: "Robotics & AI Engineering Intern",
    company: "Robotics and AI Club",
    type: "Internship",
    place: "University of Duhok",
    period: "April 2020 – November 2020",
    did: [
      "Built custom control software that boosted robotics task-execution efficiency by 25%.",
      "Debugged and optimized machine-learning algorithms in real-time collaborative projects.",
    ],
    with: ["Python", "OpenCV", "Scikit-learn", "C++", "Arduino"],
  },
];

interface Client {
  name: string;
  field: string;
  /** Its shape in assets/clients.svg, which can take any colour. */
  logo: string;
  size: [number, number];
  /** Its width compared with the space for a logo, so that all of them look equally large. */
  wide: number;
}
/** In this order on the page. 24 of them fill the rows of four, three and two. */
export const clients: Client[] = [
  { name: "Gulsher Group", field: "Business group", logo: "gulsher", size: [1000, 296], wide: 0.84 },
  { name: "Saziware Company", field: "Software company", logo: "saziware", size: [1000, 116], wide: 0.94 },
  { name: "Algorithmics International Coding School", field: "Education", logo: "algorithmics", size: [1000, 362], wide: 0.86 },
  { name: "Vonex", field: "Creative agency", logo: "vonex", size: [1000, 200], wide: 0.84 },
  { name: "Shaheen Oil", field: "Fuel station", logo: "shaheen-oil", size: [1000, 155], wide: 0.94 },
  { name: "Nawafith Alemaar", field: "General contracting", logo: "nawafith", size: [1000, 1039], wide: 0.54 },
  { name: "Wan Hotel", field: "Hotel", logo: "wan-hotel", size: [1000, 997], wide: 0.55 },
  { name: "Ozkanlar Baskul Company", field: "Industrial", logo: "ozkanlar", size: [1000, 393], wide: 0.84 },
  { name: "Azeen", field: "Real estate", logo: "azeen", size: [1000, 360], wide: 0.78 },
  { name: "Fast Aqar", field: "Real estate portal", logo: "fast-aqar", size: [1000, 1081], wide: 0.46 },
  { name: "PLING Energy", field: "Energy drink", logo: "pling", size: [1000, 976], wide: 0.58 },
  { name: "American International School", field: "Education", logo: "ais", size: [1000, 1000], wide: 0.58 },
  { name: "Ministry of Peshmerga Affairs", field: "Government", logo: "peshmerga", size: [1000, 1123], wide: 0.5 },
  { name: "Cafe De Caret", field: "Cafe", logo: "cafe-de-caret", size: [1000, 118], wide: 0.98 },
  { name: "Deutschland Boutique", field: "Fashion store", logo: "deutschland", size: [1000, 764], wide: 0.62 },
  { name: "Wan Lounge", field: "Lounge", logo: "wan-lounge", size: [1000, 957], wide: 0.46 },
  { name: "Dasinya Private School", field: "Education", logo: "dasinya", size: [1000, 1158], wide: 0.52 },
  { name: "P2P Express", field: "Online shopping app", logo: "p2p", size: [1000, 878], wide: 0.5 },
  { name: "A.M.B Barber Shop", field: "Barber", logo: "amb", size: [1000, 1041], wide: 0.52 },
  { name: "Environment Eagle Company", field: "Environmental", logo: "eagle", size: [1000, 449], wide: 0.82 },
  { name: "Jehan Company", field: "Advertisement", logo: "jehan", size: [1000, 839], wide: 0.56 },
  { name: "Huj Company", field: "Beauty online shop", logo: "huj", size: [1000, 406], wide: 0.94 },
  { name: "Shar Real Estate", field: "Real estate", logo: "shar", size: [1000, 1566], wide: 0.34 },
  { name: "Business Lounge Cafe", field: "Coffee shop", logo: "lounge", size: [1000, 1170], wide: 0.42 },
];

export const contact = {
  email: "Daramistefa30@gmail.com",
  phone: "+964 750 192 0671",
  place: "Duhok, Iraq",
  github: "https://github.com/dara01x",
  linkedin: "https://www.linkedin.com/in/dara01/",
};
