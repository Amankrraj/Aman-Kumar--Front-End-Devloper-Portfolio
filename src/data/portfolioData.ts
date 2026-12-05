import { StudentInfo, Project } from '../types';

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
