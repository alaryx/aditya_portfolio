/**
 * Initial content — sourced from the resume and the first version of the site.
 * Only verified facts. Unknown details are left null/empty, and projects
 * without enough verified detail are seeded as DRAFT.
 */

type Arch = {
  nodes: { id: string; label: string; kind: "client" | "server" | "service" | "data" | "external"; detail?: string }[];
  edges: { from: string; to: string; label?: string }[];
};

export const profile = {
  name: "Aditya Kumar Singh",
  headline: "Computer Science Student | Full-Stack Developer | Frontend Engineer",
  professionalSummary:
    "Computer Science student with strong foundations in programming, data structures and full-stack web development. I build modern applications with React, Next.js, TypeScript, Node.js and MongoDB, care about polished user experiences, and enjoy solving engineering problems end to end.",
  biography:
    "I'm a Computer Science student at Birla Institute of Technology, Jaipur, pursuing a B.Tech from 2024 to 2028.\n\nI enjoy the point where engineering fundamentals meet modern web technology — taking an idea, modelling its data, building the API behind it and shaping the interface people actually use.\n\nI completed the Amazon Junior Software Developer program on Coursera, which reinforced software engineering principles and object-oriented design, and I've started exploring AI/ML and cybersecurity alongside web development.",
  location: "Pune, India",
  email: "yashsinghnjr@gmail.com",
  githubUrl: "https://github.com/alaryx",
  linkedinUrl: "https://www.linkedin.com/in/aditya-singh-7a8732305",
  availabilityStatus: null,
};

export const settings = {
  seo: {
    siteTitle: "Aditya Kumar Singh — Full-Stack Developer & Frontend Engineer",
    siteDescription:
      "Computer Science student at BIT Jaipur and Full-Stack Developer building complete digital products with React, Next.js, TypeScript, Node.js and PostgreSQL.",
    keywords: ["Aditya Kumar Singh", "Full-Stack Developer", "Frontend Engineer", "Next.js", "React", "TypeScript", "Portfolio"],
  },
  footer: { tagline: "Designed with intent. Built with code." },
};

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skillCategories = [
  { slug: "programming-languages", name: "Programming Languages", description: "Foundations from coursework, DSA practice and project work." },
  { slug: "frontend-development", name: "Frontend Development", description: "Markup, styling and layouts that adapt to every screen." },
  { slug: "backend-development", name: "Backend Development", description: "APIs and server logic behind the interface." },
  { slug: "databases", name: "Databases", description: "Document and relational data modelling and access." },
  { slug: "frameworks-and-libraries", name: "Frameworks and Libraries", description: "The frameworks applications are built on." },
  { slug: "authentication-and-security", name: "Authentication and Security", description: "Identity, sessions and access control." },
  { slug: "state-management", name: "State Management", description: "Keeping client state predictable." },
  { slug: "data-fetching", name: "Data Fetching", description: "Synchronising the UI with server data." },
  { slug: "ui-and-animation", name: "UI and Animation", description: "Motion and visualisation with a purpose." },
  { slug: "developer-tools", name: "Developer Tools", description: "Version control and automation." },
  { slug: "cloud-and-deployment", name: "Cloud and Deployment", description: "Hosting, delivery and media infrastructure." },
  { slug: "ai-assisted-development", name: "AI-Assisted Development", description: "Used for rapid prototyping and day-to-day development workflows." },
];

type SeedSkill = { name: string; slug: string; category: string; description: string; officialUrl?: string; featured?: boolean };

export const skills: SeedSkill[] = [
  { name: "C", slug: "c", category: "programming-languages", description: "A low-level, procedural systems programming language." },
  { name: "C++", slug: "cpp", category: "programming-languages", description: "A compiled language extending C with object-oriented and generic programming.", officialUrl: "https://isocpp.org/" },
  { name: "Java", slug: "java", category: "programming-languages", description: "A statically typed, object-oriented language that runs on the JVM.", officialUrl: "https://dev.java/" },
  { name: "Python", slug: "python", category: "programming-languages", description: "A general-purpose language widely used for web backends, scripting and data work.", officialUrl: "https://docs.python.org/3/" },
  { name: "JavaScript", slug: "javascript", category: "programming-languages", description: "The programming language of the web, used on both client and server.", officialUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript", featured: true },
  { name: "TypeScript", slug: "typescript", category: "programming-languages", description: "JavaScript with a static type system for safer, more maintainable code.", officialUrl: "https://www.typescriptlang.org/docs/", featured: true },
  { name: "SQL", slug: "sql", category: "programming-languages", description: "The standard language for querying and managing relational databases." },

  { name: "HTML5", slug: "html5", category: "frontend-development", description: "The markup language that structures content on the web.", officialUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML" },
  { name: "CSS3", slug: "css3", category: "frontend-development", description: "The language for styling and laying out web pages.", officialUrl: "https://developer.mozilla.org/en-US/docs/Web/CSS" },
  { name: "Tailwind CSS", slug: "tailwind-css", category: "frontend-development", description: "A utility-first CSS framework for building custom designs quickly.", officialUrl: "https://tailwindcss.com/docs", featured: true },
  { name: "Responsive Design", slug: "responsive-design", category: "frontend-development", description: "Designing layouts that adapt to every screen size and input method." },

  { name: "Node.js", slug: "nodejs", category: "backend-development", description: "A JavaScript runtime for building servers and tooling.", officialUrl: "https://nodejs.org/docs/latest/api/", featured: true },
  { name: "Express.js", slug: "expressjs", category: "backend-development", description: "A minimal web framework for building APIs on Node.js.", officialUrl: "https://expressjs.com/" },
  { name: "FastAPI", slug: "fastapi", category: "backend-development", description: "A modern Python framework for building typed APIs.", officialUrl: "https://fastapi.tiangolo.com/" },
  { name: "Flask", slug: "flask", category: "backend-development", description: "A lightweight Python web framework.", officialUrl: "https://flask.palletsprojects.com/" },
  { name: "REST APIs", slug: "rest-apis", category: "backend-development", description: "Resource-oriented HTTP APIs that exchange JSON between client and server." },

  { name: "MongoDB", slug: "mongodb", category: "databases", description: "A document-oriented NoSQL database.", officialUrl: "https://www.mongodb.com/docs/", featured: true },
  { name: "PostgreSQL", slug: "postgresql", category: "databases", description: "An open-source relational database known for reliability and standards compliance.", officialUrl: "https://www.postgresql.org/docs/", featured: true },
  { name: "Firebase", slug: "firebase", category: "databases", description: "Google's app platform with hosted databases, auth and storage.", officialUrl: "https://firebase.google.com/docs" },
  { name: "Prisma ORM", slug: "prisma", category: "databases", description: "A type-safe ORM for Node.js and TypeScript with schema-driven migrations.", officialUrl: "https://www.prisma.io/docs" },

  { name: "React", slug: "react", category: "frameworks-and-libraries", description: "A JavaScript library for building user interfaces from components.", officialUrl: "https://react.dev/", featured: true },
  { name: "Next.js", slug: "nextjs", category: "frameworks-and-libraries", description: "A React framework for full-stack web applications with server rendering and routing.", officialUrl: "https://nextjs.org/docs", featured: true },
  { name: "Vite", slug: "vite", category: "frameworks-and-libraries", description: "A fast frontend build tool and development server.", officialUrl: "https://vite.dev/" },
  { name: "Radix UI", slug: "radix-ui", category: "frameworks-and-libraries", description: "Unstyled, accessible UI primitives for React.", officialUrl: "https://www.radix-ui.com/" },
  { name: "Lucide React", slug: "lucide-react", category: "frameworks-and-libraries", description: "An open-source icon library for React.", officialUrl: "https://lucide.dev/" },

  { name: "JWT Authentication", slug: "jwt-authentication", category: "authentication-and-security", description: "Stateless authentication using signed JSON Web Tokens.", officialUrl: "https://jwt.io/introduction" },
  { name: "NextAuth.js", slug: "nextauth", category: "authentication-and-security", description: "An authentication library for Next.js applications.", officialUrl: "https://authjs.dev/" },

  { name: "Zustand", slug: "zustand", category: "state-management", description: "A small, hook-based state management library for React.", officialUrl: "https://zustand.docs.pmnd.rs/" },
  { name: "Context API", slug: "context-api", category: "state-management", description: "React's built-in mechanism for sharing state across a component tree.", officialUrl: "https://react.dev/learn/passing-data-deeply-with-context" },

  { name: "TanStack Query", slug: "tanstack-query", category: "data-fetching", description: "Server-state management: fetching, caching and synchronising remote data.", officialUrl: "https://tanstack.com/query/latest" },

  { name: "GSAP", slug: "gsap", category: "ui-and-animation", description: "A high-performance JavaScript animation library with timeline orchestration.", officialUrl: "https://gsap.com/docs/v3/" },
  { name: "Framer Motion", slug: "framer-motion", category: "ui-and-animation", description: "A declarative animation library for React.", officialUrl: "https://motion.dev/" },
  { name: "Three.js", slug: "threejs", category: "ui-and-animation", description: "A JavaScript library for 3D graphics in the browser.", officialUrl: "https://threejs.org/docs/" },
  { name: "Recharts", slug: "recharts", category: "ui-and-animation", description: "A composable charting library built on React and SVG.", officialUrl: "https://recharts.org/" },

  { name: "Git", slug: "git", category: "developer-tools", description: "Distributed version control.", officialUrl: "https://git-scm.com/doc" },
  { name: "GitHub", slug: "github", category: "developer-tools", description: "Hosting and collaboration for Git repositories.", officialUrl: "https://docs.github.com/" },
  { name: "GitHub Actions", slug: "github-actions", category: "developer-tools", description: "CI/CD workflows that run directly from a GitHub repository.", officialUrl: "https://docs.github.com/actions" },

  { name: "Vercel", slug: "vercel", category: "cloud-and-deployment", description: "A cloud platform for deploying frontend and full-stack web apps.", officialUrl: "https://vercel.com/docs" },
  { name: "Cloudinary", slug: "cloudinary", category: "cloud-and-deployment", description: "Cloud media management: storage, transformation and delivery.", officialUrl: "https://cloudinary.com/documentation" },

  { name: "GitHub Copilot", slug: "github-copilot", category: "ai-assisted-development", description: "An AI pair programmer integrated into the editor.", officialUrl: "https://docs.github.com/copilot" },
  { name: "ChatGPT", slug: "chatgpt", category: "ai-assisted-development", description: "OpenAI's conversational AI assistant." },
  { name: "Claude", slug: "claude", category: "ai-assisted-development", description: "Anthropic's AI assistant." },
  { name: "Cursor", slug: "cursor", category: "ai-assisted-development", description: "An AI-assisted code editor." },
];

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

type SeedProject = {
  slug: string;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  problemStatement?: string;
  proposedSolution?: string;
  architecture?: Arch;
  keyFeatures?: string[];
  contributions: string[];
  csConcepts?: string[];
  role?: string;
  startDate?: string;
  endDate?: string;
  featured?: boolean;
  status: "DRAFT" | "PUBLISHED";
  displayOrder: number;
  accentColor?: string;
  previewKey?: string;
  skills: string[];
};

export const projects: SeedProject[] = [
  {
    slug: "signbridge",
    title: "SignBridge",
    category: "Accessibility",
    shortDescription: "A sign-language learning platform that turns text into sign-language video.",
    fullDescription:
      "An accessibility-focused learning platform: a user types a phrase and SignBridge plays it back as sign-language video, drawn from a curated video dataset. Built as a team project, it pairs a React frontend with a Flask backend and MongoDB.",
    problemStatement: "Make sign language more accessible — give hearing-impaired users and learners a way to see how written phrases are signed.",
    proposedSolution: "A web platform that maps typed text to clips from a curated sign-language video dataset and plays them back in sequence.",
    architecture: {
      nodes: [
        { id: "ui", label: "React frontend", kind: "client", detail: "Text input and video playback" },
        { id: "api", label: "Flask backend", kind: "server", detail: "Maps text to video clips" },
        { id: "db", label: "MongoDB", kind: "data", detail: "Text-to-video mappings" },
        { id: "dataset", label: "Sign-language video dataset", kind: "external", detail: "Curated clips" },
      ],
      edges: [
        { from: "ui", to: "api", label: "Typed phrase" },
        { from: "api", to: "db", label: "Look up mappings" },
        { from: "db", to: "dataset", label: "References clips" },
        { from: "api", to: "ui", label: "Video sequence" },
      ],
    },
    keyFeatures: ["Text input converted to sign-language video", "Playback drawn from a curated video dataset", "Stored text-to-video mappings for retrieval"],
    contributions: [
      "Collaborated with a team to build a platform that converts text into sign-language videos for hearing-impaired users.",
      "Developed the React frontend and integrated it with the Flask backend.",
      "Connected text input to a curated sign-language video dataset.",
      "Used MongoDB to store and retrieve the text-to-video mappings.",
    ],
    role: "Team project — frontend and integration",
    featured: true,
    status: "PUBLISHED",
    displayOrder: 1,
    accentColor: "#5EEAD4",
    previewKey: "signbridge",
    skills: ["react", "flask", "python", "mongodb"],
  },
  {
    slug: "inchi-and-indi",
    title: "Inchi & Indi",
    category: "Commerce",
    shortDescription: "A premium Indo-Chinese spice store with a cinematic, animation-driven interface.",
    fullDescription:
      "A commerce platform for Indo-Chinese spice products, designed to feel editorial and premium — motion-led browsing backed by a solid client state and data layer. Built on Next.js 16, React 19 and TypeScript.",
    architecture: {
      nodes: [
        { id: "ui", label: "Next.js 16 / React 19 UI", kind: "client", detail: "Cart, modals, layout flows" },
        { id: "store", label: "Zustand store", kind: "service", detail: "Global product filters" },
        { id: "query", label: "TanStack Query", kind: "service", detail: "Server-state synchronisation" },
      ],
      edges: [
        { from: "ui", to: "store", label: "Filter state" },
        { from: "ui", to: "query", label: "Product data" },
      ],
    },
    keyFeatures: ["Cinematic, animation-driven browsing", "Cart and modal interactions", "Global product filtering"],
    contributions: [
      "Architected the commerce experience on Next.js 16, React 19 and TypeScript.",
      "Engineered the cart, modal and layout interaction flows.",
      "Implemented global product filtering with Zustand.",
      "Used TanStack Query for server-state synchronisation.",
      "Improved accessibility, responsiveness and overall production quality.",
    ],
    role: "Architecture and frontend engineering",
    featured: true,
    status: "PUBLISHED",
    displayOrder: 2,
    accentColor: "#E8833A",
    previewKey: "inchi-indi",
    skills: ["nextjs", "react", "typescript", "tailwind-css", "zustand", "tanstack-query", "responsive-design"],
  },
  {
    slug: "mayaverse",
    title: "Mayaverse",
    category: "Events",
    shortDescription: "The complete frontend for a college technical fest, from event discovery to ticketing.",
    fullDescription:
      "Independently engineered the full frontend for a large-scale college technical fest platform serving hundreds of concurrent users, with scroll-driven animation and integrated ticket checkout.",
    architecture: {
      nodes: [
        { id: "spa", label: "React + Vite frontend", kind: "client", detail: "Event discovery and registration" },
        { id: "razorpay", label: "Razorpay Checkout", kind: "external", detail: "Ticket payments" },
      ],
      edges: [{ from: "spa", to: "razorpay", label: "Registration & ticket purchase" }],
    },
    keyFeatures: ["Event discovery", "Scroll-driven animations and page transitions", "Event registration and ticket purchasing"],
    contributions: [
      "Built the complete frontend experience independently.",
      "Implemented advanced scroll-driven animations.",
      "Used GSAP timelines and Framer Motion for page transitions.",
      "Integrated the Razorpay Checkout SDK for event registration and ticket purchasing.",
    ],
    role: "Sole frontend engineer",
    featured: true,
    status: "PUBLISHED",
    displayOrder: 3,
    accentColor: "#C084FC",
    previewKey: "mayaverse",
    skills: ["react", "vite", "tailwind-css", "gsap", "framer-motion"],
  },
  {
    slug: "studio-portfolio",
    title: "Studio Portfolio",
    category: "Full-Stack Platform",
    shortDescription: "A studio portfolio with dynamic showcases, authentication and lead management.",
    fullDescription:
      "A full-stack portfolio platform built with Next.js 14: public project showcases on the front, an authenticated admin dashboard with leads and analytics behind it.",
    architecture: {
      nodes: [
        { id: "web", label: "Next.js 14 app", kind: "client", detail: "Showcases and admin dashboard" },
        { id: "auth", label: "NextAuth.js", kind: "service", detail: "Session handling" },
        { id: "orm", label: "Prisma ORM", kind: "server", detail: "Typed data access" },
        { id: "db", label: "PostgreSQL", kind: "data", detail: "Projects, leads" },
      ],
      edges: [
        { from: "web", to: "auth", label: "Admin sign-in" },
        { from: "web", to: "orm", label: "Showcases, leads, analytics" },
        { from: "orm", to: "db", label: "Relational queries" },
      ],
    },
    keyFeatures: ["Dynamic project showcases", "Secure admin authentication", "Lead management", "Analytics visualisations"],
    contributions: [
      "Built the full-stack portfolio platform with dynamic project showcases.",
      "Implemented secure authentication and session handling with NextAuth.js.",
      "Created an admin dashboard backed by Prisma ORM and PostgreSQL.",
      "Built a structured lead management system.",
      "Added analytics visualisations with Recharts and interactive project displays with Framer Motion.",
    ],
    csConcepts: ["Relational data modelling", "Session-based authentication"],
    role: "Independent full-stack build",
    featured: true,
    status: "PUBLISHED",
    displayOrder: 4,
    accentColor: "#60A5FA",
    previewKey: "studio",
    skills: ["nextjs", "typescript", "prisma", "postgresql", "nextauth", "recharts", "framer-motion"],
  },
  {
    slug: "c2c-ecommerce-platform",
    title: "C2C E-commerce Platform",
    category: "Full-Stack Platform",
    shortDescription: "A MERN consumer-to-consumer marketplace with customer, seller and admin dashboards.",
    fullDescription:
      "Built independently during the Capgemini internship: a full-stack MERN platform supporting end-to-end product listing, buying and selling between users, with role-based dashboards and JWT authentication.",
    problemStatement:
      "Let users list, buy and sell products with each other on one platform, with distinct capabilities for customers, sellers and administrators.",
    proposedSolution:
      "A MERN application with JWT authentication, a REST API and separate customer, seller and admin dashboards covering products, orders, stock and listing moderation.",
    architecture: {
      nodes: [
        { id: "spa", label: "React frontend", kind: "client", detail: "Role dashboards · Context API · Tailwind CSS" },
        { id: "api", label: "Express.js REST API", kind: "server", detail: "Node.js" },
        { id: "auth", label: "JWT auth", kind: "service", detail: "Access + refresh tokens" },
        { id: "db", label: "MongoDB", kind: "data", detail: "Users, products, orders, stock" },
      ],
      edges: [
        { from: "spa", to: "api", label: "REST (JSON)" },
        { from: "api", to: "auth", label: "Issue / verify tokens" },
        { from: "api", to: "db", label: "Read / write" },
      ],
    },
    keyFeatures: [
      "End-to-end product listing, buying and selling between users",
      "Customer, seller and admin dashboards",
      "Product, order and stock management",
      "Admin-side listing moderation",
    ],
    contributions: [
      "Independently designed and built the platform on MongoDB, Express.js, React and Node.js.",
      "Implemented JWT authentication with access and refresh tokens.",
      "Developed the REST APIs and used Context API for application state.",
      "Built role-based dashboards covering product creation and management, order management and stock management.",
      "Built admin-side listing moderation.",
      "Styled a fully responsive UI with Tailwind CSS and Lucide React; used Git and GitHub throughout.",
    ],
    csConcepts: ["Token-based authentication (access + refresh)", "Role-based access control", "REST API design"],
    role: "Sole developer (internship)",
    startDate: "2026-05",
    endDate: "2026-07",
    featured: false,
    status: "PUBLISHED",
    displayOrder: 5,
    accentColor: "#4F7DFF",
    previewKey: "c2c",
    skills: ["mongodb", "expressjs", "react", "nodejs", "javascript", "jwt-authentication", "rest-apis", "context-api", "tailwind-css", "lucide-react", "git", "github", "responsive-design"],
  },
  {
    slug: "student-study-career-guide",
    title: "AI Student Study Career Guide",
    category: "Hackathon",
    shortDescription: "An AI-powered guide for academic planning, career guidance and skill development.",
    fullDescription:
      "Winning project at HackRepo Hackathon 2025: an AI-powered guide that helps students with academic planning, career guidance and skill development. (Draft — technical details to be verified before publishing.)",
    contributions: [],
    status: "DRAFT",
    displayOrder: 6,
    skills: [],
  },
  {
    slug: "ai-resume-analyzer",
    title: "AI Resume Analyzer",
    category: "Hackathon",
    shortDescription: "A team-built AI resume analyser — I worked on resume parsing and scoring logic.",
    fullDescription:
      "Smart India Hackathon 2025 team project. I contributed to the resume parsing and scoring logic. (Draft — technical details to be verified before publishing.)",
    contributions: ["Contributed to the resume parsing and scoring logic."],
    status: "DRAFT",
    displayOrder: 7,
    skills: [],
  },
];

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export const experiences = [
  {
    slug: "capgemini-full-stack-developer-intern",
    company: "Capgemini Technology Services India Limited",
    role: "Full-Stack Developer Intern",
    employmentType: "INTERNSHIP" as const,
    location: "Hinjewadi Phase 3, Pune, Maharashtra",
    startDate: "2026-05",
    endDate: "2026-07",
    mentor: "Mr. Aliakbar Bohari",
    summary:
      "Independently designed and built a full-stack MERN C2C e-commerce platform — listing, buying and selling between users — owning it from schema design to deployment-ready feature completion.",
    description:
      "Over a two-month internship I independently designed and built a full-stack MERN (MongoDB, Express.js, React, Node.js) consumer-to-consumer e-commerce platform supporting end-to-end product listing, buying and selling between users. The platform was hand-coded end to end without AI-assisted tooling.",
    responsibilities: [
      "Independently designed and built a full-stack MERN (MongoDB, Express.js, React, Node.js) C2C e-commerce platform.",
      "Implemented JWT authentication with access and refresh tokens.",
      "Developed REST APIs for the platform.",
      "Used Context API for application state management.",
      "Created role-based customer, seller and admin dashboards.",
      "Implemented product, order and stock management.",
      "Built admin-side listing moderation.",
      "Developed responsive interfaces with Tailwind CSS and Lucide React.",
      "Used Git and GitHub for version control throughout development.",
    ],
    achievements: [
      "Delivered a fully functional, production-style platform, hand-coded end to end without AI-assisted tooling.",
      "Owned the complete development lifecycle from schema design to deployment-ready feature completion.",
    ],
    lifecycle: ["Schema", "REST API", "Auth", "Dashboards", "Interface", "Deployment-ready"],
    highlights: [
      { title: "Authentication", detail: "JWT authentication using access and refresh tokens." },
      { title: "APIs & state", detail: "REST APIs on Express and Node.js; Context API for application state." },
      { title: "Role dashboards", detail: "Separate customer, seller and admin dashboards on one platform." },
      { title: "Commerce operations", detail: "Product, order and stock management, plus admin listing moderation." },
    ],
    userRoles: [
      { name: "Customer", scope: "Browse listings and buy from other users" },
      { name: "Seller", scope: "Create and manage products, stock" },
      { name: "Admin", scope: "Moderate listings across the platform" },
    ],
    featured: true,
    published: true,
    displayOrder: 1,
    skills: ["mongodb", "expressjs", "react", "nodejs", "javascript", "jwt-authentication", "rest-apis", "context-api", "tailwind-css", "lucide-react", "git", "github", "responsive-design"],
    projects: ["c2c-ecommerce-platform"],
  },
];

/* ------------------------------------------------------------------ */
/* Education, certifications, achievements, leadership                 */
/* Dates known only to the year are stored as YYYY-01-01 and rendered  */
/* as years only.                                                      */
/* ------------------------------------------------------------------ */

export const education = [
  {
    key: "bit-jaipur-btech",
    institution: "Birla Institute of Technology, Jaipur",
    qualification: "B.Tech",
    fieldOfStudy: "Computer Science",
    location: "Jaipur, Rajasthan",
    startDate: "2024-01",
    endDate: "2028-01",
    grade: null,
    board: null,
    displayOrder: 1,
  },
  {
    key: "dps-pune-xii",
    institution: "Delhi Public School, Pune",
    qualification: "Class XII",
    fieldOfStudy: null,
    location: "Pune, Maharashtra",
    startDate: null,
    endDate: "2024-01",
    grade: "80.2%",
    board: "CBSE",
    displayOrder: 2,
  },
  {
    key: "dps-pune-x",
    institution: "Delhi Public School, Pune",
    qualification: "Class X",
    fieldOfStudy: null,
    location: "Pune, Maharashtra",
    startDate: null,
    endDate: "2022-01",
    grade: "90.2%",
    board: "CBSE",
    displayOrder: 3,
  },
];

export const certifications = [
  {
    slug: "introduction-to-software-development",
    title: "Introduction to Software Development",
    issuer: "Amazon / Coursera",
    issueDate: "2025-06",
    description: "Part of the Amazon Junior Software Developer program.",
    displayOrder: 1,
    skills: [] as string[],
  },
  {
    slug: "programming-with-java",
    title: "Programming with Java",
    issuer: "Amazon / Coursera",
    issueDate: "2025-06",
    description: "Part of the Amazon Junior Software Developer program.",
    displayOrder: 2,
    skills: ["java"],
  },
  {
    slug: "data-structures-and-algorithms",
    title: "Data Structures and Algorithms",
    issuer: "Amazon / Coursera",
    issueDate: "2025-06",
    description: "Part of the Amazon Junior Software Developer program.",
    displayOrder: 3,
    skills: [] as string[],
  },
];

export const achievements = [
  {
    slug: "hackrepo-hackathon-2025-winner",
    title: "AI-powered Student Study Career Guide",
    organisation: "HackRepo Hackathon 2025",
    outcome: "Winner",
    date: null,
    description: "Built an AI-powered guide that helps students with academic planning, career guidance and skill development.",
    category: "Hackathon",
    featured: true,
    displayOrder: 1,
    project: "student-study-career-guide",
  },
  {
    slug: "smart-india-hackathon-2025",
    title: "AI Resume Analyzer",
    organisation: "Smart India Hackathon 2025",
    outcome: "Participant",
    date: null,
    description: "Contributed to a team-built AI Resume Analyzer, focusing on the resume parsing and scoring logic.",
    category: "Hackathon",
    featured: true,
    displayOrder: 2,
    project: "ai-resume-analyzer",
  },
];

export const leadership = [
  {
    slug: "technical-committee-bit-jaipur",
    role: "Technical & Sponsorship Team Member",
    organisation: "Technical Committee — BIT Jaipur",
    startDate: "2025-01",
    endDate: "2026-01",
    description: "Handled development tasks for the college techfest website and coordinated corporate sponsorship outreach.",
    responsibilities: ["Managed development tasks for the college techfest website.", "Coordinated corporate sponsorship outreach across 10+ organisations."],
    displayOrder: 1,
  },
  {
    slug: "google-developers-group-bit-jaipur",
    role: "Member",
    organisation: "Google Developers Group — BIT Jaipur",
    startDate: "2025-01",
    endDate: "2026-01",
    description: "Helped plan and organise technical workshops and developer-focused community events.",
    responsibilities: ["Helped plan and organise technical workshops.", "Supported developer-focused community events and peer learning initiatives."],
    displayOrder: 2,
  },
  {
    slug: "nss-unit-bit-jaipur",
    role: "Team Co-Coordinator",
    organisation: "NSS Unit — BIT Jaipur",
    startDate: "2024-01",
    endDate: "2025-01",
    description: "Led and participated in community service campaigns.",
    responsibilities: ["Managed volunteer coordination.", "Handled event logistics for social impact programmes."],
    displayOrder: 3,
  },
];
