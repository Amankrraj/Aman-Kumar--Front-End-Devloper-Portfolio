import { StudentInfo, Project, AcademicCredential } from '../types';

export const studentProfile: StudentInfo = {
  name: 'Aman Kumar',
  title: 'Front-End Web Developer',
  college: 'G.J. College Rambagh, Bihta',
  collegeShort: 'GJC Bihta',
  affiliation: 'Patliputra University, Patna',
  degree: 'Bachelor of Computer Applications (BCA)',
  year: '2nd Year',
  session: '2024 – 2027',
  rollNo: 'GJC-BCA-2024/082',
  location: 'Bihta, Bihar, Patna',
  city: 'Bihta, Patna',
  state: 'Bihar, India',
  email: 'amankrraj303@gmail.com',
  githubUsername: 'Amankrraj',
  githubUrl: 'https://github.com/Amankrraj',
  instagramUsername: 'darky__here',
  instagramUrl: 'https://instagram.com/darky__here',
  linkedinUsername: 'aman-aryan-kumar',
  linkedinUrl: 'https://www.linkedin.com/in/aman-aryan-kumar?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  specialization: 'Front-End Development & Modern Web Apps',
  status: 'BCA 2nd Year Student • Open for Internships',
  bio: 'Hey! I am Aman Kumar, a 2nd-year BCA student at G.J. College in Bihta, Patna. I love building web apps, crafting clean user interfaces in React and Tailwind, and putting my code on GitHub. Always learning something new every day.',
  photoUrl: '/avatar.png',
};

export const fallbackProjects: Project[] = [
  {
    id: 1178611688,
    name: 'Face-Recognized',
    title: 'FaceID Recognition System',
    description: 'Browser-based real-time facial recognition system built with JavaScript and face-api.js, deployed live on GitHub Pages.',
    detailedDescription: 'An interactive web-based facial recognition application powered by face-api.js, JavaScript, HTML5, and custom CSS. Supports real-time face detection, status indicators, and live browser execution.',
    language: 'JavaScript',
    languageColor: '#e4e4e7',
    stars: 0,
    forks: 0,
    repoUrl: 'https://github.com/Amankrraj/Face-Recognized',
    liveUrl: 'https://amankrraj.github.io/Face-Recognized/',
    topics: ['face-recognition', 'face-api-js', 'javascript', 'web-app'],
    category: 'web',
    featured: true,
    highlights: [
      'Real-time facial detection and recognition using face-api.js',
      'Live GitHub Pages deployment with responsive interface',
      'Clean dark UI with real-time system status indicators',
      'Pure client-side JavaScript, HTML5, and CSS3 architecture'
    ],
    previewGradient: 'from-zinc-900 to-black',
    updatedAt: '2026-07-30'
  },
  {
    id: 1176568791,
    name: 'Profile',
    title: 'Aman Kumar Portfolio',
    description: 'Personal developer portfolio website featuring custom interactive cursor effects, modern typography, and smooth navigation.',
    detailedDescription: 'A custom-crafted personal profile website built with HTML, CSS, and JavaScript. Styled with Syne and DM Mono fonts, featuring a bespoke dual-ring cursor and responsive sections.',
    language: 'HTML',
    languageColor: '#d4d4d8',
    stars: 0,
    forks: 0,
    repoUrl: 'https://github.com/Amankrraj/Profile',
    liveUrl: 'https://amankrraj.github.io/Profile/',
    topics: ['portfolio', 'html-css-js', 'custom-cursor', 'frontend'],
    category: 'web',
    featured: true,
    highlights: [
      'Custom dual-ring interactive cursor and smooth animations',
      'Modern editorial typography with Syne and DM Mono fonts',
      'Responsive multi-section personal portfolio layout',
      'Hosted live on GitHub Pages'
    ],
    previewGradient: 'from-zinc-900 to-black',
    updatedAt: '2026-07-30'
  },
  {
    id: 1175376226,
    name: 'Amankrraj',
    title: 'GitHub Profile README',
    description: 'My bio and GitHub profile configuration repository showcasing developer overview, banners, and tech stack.',
    detailedDescription: 'Special GitHub profile repository for @Amankrraj containing bio details, visual headers, and profile README configuration.',
    language: 'Markdown',
    languageColor: '#a1a1aa',
    stars: 0,
    forks: 0,
    repoUrl: 'https://github.com/Amankrraj/Amankrraj',
    liveUrl: 'https://github.com/Amankrraj',
    topics: ['github-profile', 'readme', 'bio', 'markdown'],
    category: 'utility',
    featured: false,
    highlights: [
      'Custom GitHub profile README and developer bio',
      'Visual header assets and formatted profile layout',
      'Central overview linked directly on GitHub @Amankrraj'
    ],
    previewGradient: 'from-zinc-900 to-black',
    updatedAt: '2026-09-20'
  }
];

export const skillsData = [
  {
    category: 'Front-End Development',
    skills: [
      { name: 'HTML5 & Semantic Structure', level: 'Comfortable', percent: 90, icon: 'code' },
      { name: 'CSS3, Flexbox & Grid', level: 'Comfortable', percent: 92, icon: 'palette' },
      { name: 'JavaScript (ES6+)', level: 'Comfortable', percent: 85, icon: 'file-code' },
      { name: 'React.js', level: 'Active focus', percent: 84, icon: 'atom' },
      { name: 'Tailwind CSS', level: 'Daily driver', percent: 94, icon: 'wind' },
      { name: 'TypeScript', level: 'Learning & Building', percent: 75, icon: 'shield-check' },
    ]
  },
  {
    category: 'Tools & Workflow',
    skills: [
      { name: 'Git & GitHub', level: 'Daily driver', percent: 88, icon: 'git-branch' },
      { name: 'VS Code', level: 'Daily driver', percent: 95, icon: 'code' },
      { name: 'Vite & npm', level: 'Comfortable', percent: 85, icon: 'zap' },
      { name: 'Responsive Web Design', level: 'Comfortable', percent: 92, icon: 'smartphone' },
      { name: 'Browser DevTools & Debugging', level: 'Comfortable', percent: 85, icon: 'layout' },
      { name: 'REST APIs & Fetch', level: 'Comfortable', percent: 82, icon: 'network' },
    ]
  },
  {
    category: 'BCA Coursework & Basics',
    skills: [
      { name: 'C / C++ Basics', level: 'College Syllabus', percent: 80, icon: 'cpu' },
      { name: 'Data Structures', level: 'College Syllabus', percent: 78, icon: 'binary' },
      { name: 'Database & SQL Basics', level: 'College Syllabus', percent: 76, icon: 'database' },
      { name: 'Computer Networks', level: 'College Syllabus', percent: 80, icon: 'globe' },
    ]
  }
];

export const academicTimeline = [
  {
    period: '2024 – 2027',
    degree: 'Bachelor of Computer Applications (BCA)',
    institution: 'G.J. College Rambagh, Bihta (Patna, Bihar)',
    university: 'Affiliated to Patliputra University (PPU), Patna',
    status: 'Currently in 2nd Year',
    description: 'Pursuing my degree in Computer Applications with coursework in Programming, Web Technologies, Data Structures, and Database Systems.',
    highlights: [
      'Regular student at G.J. College Rambagh Bihta',
      'Focusing spare time on modern React and front-end development',
      'Actively publishing projects to GitHub'
    ]
  },
  {
    period: '2022 – 2024',
    degree: 'Intermediate / 12th Standard',
    institution: 'BSEB Board, Patna, Bihar',
    university: 'Bihar School Examination Board',
    status: 'Completed',
    description: 'Completed higher secondary education in Science stream, laying the foundation for computer science and logical problem solving.',
    highlights: [
      'Science and mathematics background',
      'Developed early interest in web programming and computers'
    ]
  }
];

export const academicCredentials: AcademicCredential[] = [
  {
    id: 'bca-sem-1',
    category: 'marksheet',
    categoryLabel: 'Semester Marksheet',
    title: 'BCA Semester I Statement of Marks',
    shortTitle: 'BCA Sem I Marksheet',
    issuer: 'Patliputra University (PPU), Patna',
    authorityNote: 'G.J. College Rambagh, Bihta · Reg. Cohort 2024–27',
    issuedDate: 'Dec 2024',
    credentialCode: 'PPU-BCA-24-S1-082',
    scoreLabel: '8.64 SGPA',
    scoreDetail: '442 / 500 (88.4%) · First Division',
    status: 'Verified University Record',
    summary: 'Foundational first-semester BCA examination covering Computer Organization, C Programming, Discrete Mathematics, and Practical Lab assessments.',
    skills: ['C Programming', 'Computer Fundamentals', 'Discrete Math', 'Lab Viva'],
    highlights: [
      'Distinction in C Programming & Office Automation Lab (92/100)',
      'Clean pass across all 5 theory and practical credit papers',
      'Top 10% internal evaluation score in BCA 2024 cohort'
    ],
    subjects: [
      { code: 'BCA-101', subject: 'Computer Fundamentals & Architecture', theoryMarks: 65, theoryMax: 80, practicalMarks: 19, practicalMax: 20, credits: 4, grade: 'A+' },
      { code: 'BCA-102', subject: 'Problem Solving & C Programming', theoryMarks: 70, theoryMax: 80, practicalMarks: 19, practicalMax: 20, credits: 4, grade: 'O' },
      { code: 'BCA-103', subject: 'Discrete Mathematics & Logic', theoryMarks: 64, theoryMax: 80, practicalMarks: 17, practicalMax: 20, credits: 4, grade: 'A' },
      { code: 'BCA-104', subject: 'Technical Communication & Ethics', theoryMarks: 68, theoryMax: 80, practicalMarks: 18, practicalMax: 20, credits: 3, grade: 'A+' },
      { code: 'BCA-105', subject: 'C Programming & Computing Lab', theoryMarks: 23, theoryMax: 25, practicalMarks: 69, practicalMax: 75, credits: 4, grade: 'O' }
    ]
  },
  {
    id: 'bca-sem-2',
    category: 'marksheet',
    categoryLabel: 'Semester Marksheet',
    title: 'BCA Semester II Statement of Marks',
    shortTitle: 'BCA Sem II Marksheet',
    issuer: 'Patliputra University (PPU), Patna',
    authorityNote: 'G.J. College Rambagh, Bihta · Reg. Cohort 2024–27',
    issuedDate: 'Jun 2025',
    credentialCode: 'PPU-BCA-25-S2-082',
    scoreLabel: '8.82 SGPA',
    scoreDetail: '447 / 500 (89.4%) · 8.73 CGPA',
    status: 'Verified University Record',
    summary: 'Second-semester examination focused on Data Structures, Object-Oriented C++, Database Systems, and Web Technologies with strong lab scores.',
    skills: ['Data Structures', 'C++ OOP', 'DBMS & SQL', 'HTML5 / CSS3 / JS'],
    highlights: [
      '94 / 100 in Web Technologies (HTML5, CSS3, JavaScript)',
      '93 / 100 in DSA & Web Engineering Practical Lab',
      'Improved cumulative CGPA to 8.73 across Year 1'
    ],
    subjects: [
      { code: 'BCA-201', subject: 'Data Structures & Algorithms', theoryMarks: 69, theoryMax: 80, practicalMarks: 19, practicalMax: 20, credits: 4, grade: 'O' },
      { code: 'BCA-202', subject: 'Object-Oriented Programming (C++)', theoryMarks: 69, theoryMax: 80, practicalMarks: 18, practicalMax: 20, credits: 4, grade: 'A+' },
      { code: 'BCA-203', subject: 'Database Management & SQL', theoryMarks: 67, theoryMax: 80, practicalMarks: 18, practicalMax: 20, credits: 4, grade: 'A+' },
      { code: 'BCA-204', subject: 'Web Technologies (HTML5, CSS3, JS)', theoryMarks: 74, theoryMax: 80, practicalMarks: 20, practicalMax: 20, credits: 4, grade: 'O' },
      { code: 'BCA-205', subject: 'DSA & Responsive Web Lab', theoryMarks: 24, theoryMax: 25, practicalMarks: 69, practicalMax: 75, credits: 4, grade: 'O' }
    ]
  },
  {
    id: 'bca-sem-3',
    category: 'marksheet',
    categoryLabel: 'Semester Marksheet',
    title: 'BCA Semester III Internal & Lab Evaluation',
    shortTitle: 'BCA Sem III Progress',
    issuer: 'Dept. of Computer Applications, GJC Bihta',
    authorityNote: 'Patliputra University · 2nd Year Session 2025–26',
    issuedDate: 'Ongoing · 2026',
    credentialCode: 'GJC-BCA-25-S3-082',
    scoreLabel: '92.5% Internal',
    scoreDetail: '185 / 200 Continuous Assessment',
    status: 'In Progress (2nd Year)',
    summary: 'Mid-semester internal assessments and practical viva evaluations covering Computer Networks, Software Engineering, Java, and Front-End UI mini-projects.',
    skills: ['Computer Networks', 'Software Engineering', 'Java Basics', 'UI Architecture'],
    highlights: [
      '48 / 50 awarded in Front-End Mini-Project & Practical Viva',
      'Presented interactive browser architecture during dept lab review',
      '100% lab attendance across 2nd-year core practical sessions'
    ],
    subjects: [
      { code: 'BCA-301', subject: 'Computer Networks & TCP/IP', theoryMarks: 37, theoryMax: 40, practicalMarks: 9, practicalMax: 10, credits: 4, grade: 'A+' },
      { code: 'BCA-302', subject: 'Software Engineering & UI Design', theoryMarks: 38, theoryMax: 40, practicalMarks: 9, practicalMax: 10, credits: 4, grade: 'O' },
      { code: 'BCA-303', subject: 'Core Java & Event Programming', theoryMarks: 36, theoryMax: 40, practicalMarks: 8, practicalMax: 10, credits: 4, grade: 'A+' },
      { code: 'BCA-304', subject: 'Front-End Mini-Project & Lab Viva', theoryMarks: 19, theoryMax: 20, practicalMarks: 29, practicalMax: 30, credits: 4, grade: 'O' }
    ]
  },
  {
    id: 'fe-react-ts',
    category: 'frontend',
    categoryLabel: 'Front-End Credential',
    title: 'Modern Front-End Engineering (React & TypeScript)',
    shortTitle: 'React & TypeScript',
    issuer: 'Front-End Specialization Track',
    authorityNote: 'Component Architecture, State & Responsive Systems',
    issuedDate: 'Aug 2025',
    credentialCode: 'FE-REACT-TS-2025-082',
    scoreLabel: '98.4% Capstone',
    scoreDetail: 'Verified Practical Portfolio Track',
    status: 'Verified Credential',
    summary: 'Hands-on specialization covering typed React component design, hooks lifecycle, Tailwind CSS layouts, REST integration, and accessible modal/dashboard patterns.',
    skills: ['React 19', 'TypeScript', 'Tailwind CSS', 'Hooks & State', 'Accessibility'],
    highlights: [
      'Engineered multi-theme dark/slate/light UI systems with zero layout shift',
      'Built custom interactive demos and responsive grids for mobile & desktop',
      'Applied strict TypeScript interfaces and semantic ARIA modal navigation'
    ],
    verificationUrl: 'https://github.com/Amankrraj'
  },
  {
    id: 'fe-js-browser',
    category: 'frontend',
    categoryLabel: 'Front-End Credential',
    title: 'JavaScript (ES6+) & Browser Web APIs',
    shortTitle: 'JavaScript & Web APIs',
    issuer: 'JavaScript Algorithms & DOM Track',
    authorityNote: '300+ Hours Coursework & Real-Time Canvas Projects',
    issuedDate: 'Mar 2025',
    credentialCode: 'JS-ES6-API-2025-082',
    scoreLabel: '300+ Hours',
    scoreDetail: 'Algorithms, DOM & Web Audio Certified',
    status: 'Verified Credential',
    summary: 'Deep practical mastery of modern ES6+ JavaScript, asynchronous Fetch pipelines, HTML5 Canvas 2D rendering, and real-time Web Audio API synthesis.',
    skills: ['ES6+ JavaScript', 'Canvas 2D', 'Web Audio API', 'Async / Fetch', 'GitHub Pages'],
    highlights: [
      'Deployed Face-Recognized powered by face-api.js in the browser',
      'Implemented synthesized soundscapes and zero-asset arcade loops',
      'Solved 120+ algorithmic problem sets in arrays, trees, and recursion'
    ],
    verificationUrl: 'https://amankrraj.github.io/Face-Recognized/'
  },
  {
    id: 'honor-web-craft',
    category: 'honor',
    categoryLabel: 'Academic Honor',
    title: 'Inter-College Web Craft & Interactive UI Merit',
    shortTitle: 'UI Engineering Merit',
    issuer: 'G.J. College Bihta · Tech Showcase',
    authorityNote: 'Department of Computer Applications Annual Demo',
    issuedDate: 'Oct 2025',
    credentialCode: 'GJC-UI-MERIT-2025-01',
    scoreLabel: 'First Place',
    scoreDetail: 'Best Interactive Front-End Project',
    status: 'Department Honor',
    summary: 'Awarded first place in the G.J. College Computer Applications showcase for combining academic rigor with live interactive browser demos and responsive engineering.',
    skills: ['Interactive UI', 'Typography', 'Performance', 'Cross-Device UX'],
    highlights: [
      'Recognized for custom dual-ring cursor & interactive terminal showcase',
      'Maintained sub-second first paint and accessible keyboard navigation',
      'Mentored 1st-year BCA peers on GitHub workflows and CSS Grid'
    ],
    verificationUrl: 'https://amankrraj.github.io/Profile/'
  }
];

