// The words and facts on the pages below the hero.
export const about = {
  bio: "Software developer with 6+ years of experience building production-grade web applications and AI-powered systems. I combine deep full-stack expertise, from React frontends to deep learning pipelines, with hands-on team leadership and a passion for teaching AI to the next generation.",
  now: ["CTO at Gulsher Group", "Duhok, Kurdistan, Iraq", "Available worldwide"],
  facts: [
    { value: "6+", name: "Years of experience", point: "chip 0 0 0.02" },
    { value: "45+", name: "Projects shipped", point: "eyes -0.28 0 0.2" },
    { value: "3", name: "Languages", more: "Kurdish (native), English and Arabic (professional)", point: "core 0.36 0.34 -0.1" },
    { value: "B.Sc.", name: "Electrical & Computer Engineering", more: "University of Duhok, 2020 – 2025", point: "earinL 0.1 0 0" },
  ],
  strengths: [
    { name: "Full-stack development", text: "React, Next.js, Node.js, TypeScript, PostgreSQL" },
    { name: "AI & machine learning", text: "PyTorch, OpenCV, Scikit-learn, computer vision" },
    { name: "Leadership & teaching", text: "CTO at Gulsher Group, taught AI at two schools" },
    { name: "Reliable delivery", text: "6+ years shipping impactful production software" },
  ],
};

export interface Role {
  title: string;
  company: string;
  type: string;
  place: string;
  period: string;
  /** Year and month, 1 = January. No end: until today. */
  from: [number, number];
  to?: [number, number];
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
    from: [2026, 5],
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
    from: [2026, 2],
    to: [2026, 5],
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
    from: [2025, 9],
    to: [2026, 7],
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
    from: [2026, 1],
    to: [2026, 6],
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
    from: [2021, 7],
    to: [2026, 1],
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
    from: [2021, 2],
    to: [2021, 6],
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
    from: [2020, 4],
    to: [2020, 11],
    did: [
      "Built custom control software that boosted robotics task-execution efficiency by 25%.",
      "Debugged and optimized machine-learning algorithms in real-time collaborative projects.",
    ],
    with: ["Python", "OpenCV", "Scikit-learn", "C++", "Arduino"],
  },
];

export const clients = [
  { name: "Algorithmics International Coding School", field: "Education", logo: "Algorithmics International Coding School.png" },
  { name: "Saziware Company", field: "Software company", logo: "Saziware Company.png" },
  { name: "Ozkanlar Baskul Company", field: "Industrial", logo: "Ozkanlar Baskul Company.png" },
  { name: "Environment Eagle Company", field: "Environmental", logo: "Environment Eagle Company.png" },
  { name: "Civic Company", field: "Civil services", logo: "Civic Company.png" },
  { name: "Shar Real Estate", field: "Real estate", logo: "Shar Real State.png" },
  { name: "Ministry of Peshmerga Affairs", field: "Government", logo: "Fixed_Emblem_of_the_Ministry_of_Peshmerga_Affairs.png" },
  { name: "Jehan Company", field: "Advertisement", logo: "Jehan logo white copy.png" },
  { name: "P2P Express", field: "Online shopping app", logo: "P2P express.png" },
  { name: "Pexira Company", field: "Fitness app", logo: "Pexira.png" },
  { name: "Huj Company", field: "Beauty online shop", logo: "Huj Company.png" },
  { name: "Business Lounge Cafe", field: "Coffee shop", logo: "Bussnise Lounge Cafe.png" },
];

export const contact = {
  email: "Daramistefa30@gmail.com",
  phone: "+964 750 192 0671",
  place: "Duhok, Iraq",
  github: "https://github.com/dara01x",
  linkedin: "https://www.linkedin.com/in/dara01/",
};
