'use client';

import { useState } from 'react';

/* ── Types ── */
interface JobPosition {
  id: string;
  title: string;
  department: string;
  departmentColor: string;
  type: 'Internship' | 'Full-Time';
  duration: string;
  experience: string;
  location: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
}

/* ── Data ── */
const jobs: JobPosition[] = [
  {
    id: 'full-stack-intern',
    title: 'Full Stack Developer Intern',
    department: 'Engineering',
    departmentColor: '#DC2626',
    type: 'Internship',
    duration: '3 Months',
    experience: 'Fresher',
    location: 'Remote',
    description:
      'Build real-world applications across the full stack using React, Next.js, and Node.js alongside our senior engineers.',
    responsibilities: [
      'Develop web apps with React/Next.js and Node.js',
      'Write clean, tested, well-documented code',
      'Collaborate on responsive UI implementations',
      'Work with REST APIs and databases',
    ],
    requirements: [
      'Pursuing or completed CS/IT degree',
      'Basic HTML, CSS, JavaScript knowledge',
      'Familiarity with React or similar framework',
      'Strong communication skills',
    ],
  },
  {
    id: 'frontend-nextjs-intern',
    title: 'Frontend Developer Intern — Next.js',
    department: 'Engineering',
    departmentColor: '#DC2626',
    type: 'Internship',
    duration: '3 Months',
    experience: 'Fresher',
    location: 'Remote',
    description:
      'Specialize in building performant, pixel-perfect user interfaces with Next.js and modern CSS frameworks.',
    responsibilities: [
      'Build UI components with Next.js & Tailwind CSS',
      'Implement responsive, cross-device designs',
      'Optimize Core Web Vitals & performance',
      'Integrate frontend with backend APIs',
    ],
    requirements: [
      'Pursuing or completed CS/IT degree',
      'Basic React.js and TypeScript knowledge',
      'Understanding of responsive design',
      'Attention to visual detail',
    ],
  },
  {
    id: 'backend-fastapi-intern',
    title: 'Backend Developer Intern — FastAPI & Python',
    department: 'Engineering',
    departmentColor: '#DC2626',
    type: 'Internship',
    duration: '3 Months',
    experience: 'Fresher',
    location: 'Remote',
    description:
      'Design and build robust APIs with Python and FastAPI. Work with databases, auth systems, and cloud deployments.',
    responsibilities: [
      'Design RESTful APIs using FastAPI',
      'Work with PostgreSQL/MongoDB',
      'Implement auth and authorization',
      'Write unit tests and API docs',
    ],
    requirements: [
      'Pursuing or completed CS/IT degree',
      'Basic Python proficiency',
      'SQL and database fundamentals',
      'Familiarity with Git',
    ],
  },
  {
    id: 'graphic-designer-intern',
    title: 'Graphic Designer Intern',
    department: 'Design',
    departmentColor: '#7C3AED',
    type: 'Internship',
    duration: '3 Months',
    experience: 'Fresher',
    location: 'Remote',
    description:
      'Create compelling visual assets for digital campaigns, social media, and brand collateral for our clients.',
    responsibilities: [
      'Design social media graphics and marketing assets',
      'Create brand identity materials and presentations',
      'Develop visual concepts for client campaigns',
      'Maintain brand consistency across deliverables',
    ],
    requirements: [
      'Pursuing or completed degree in Design/Visual Arts',
      'Proficiency in Adobe Creative Suite or Canva',
      'Strong sense of color theory and typography',
      'Portfolio of design work (academic or personal)',
    ],
  },
  {
    id: 'figma-designer-intern',
    title: 'UI/UX Designer Intern — Figma',
    department: 'Design',
    departmentColor: '#7C3AED',
    type: 'Internship',
    duration: '3 Months',
    experience: 'Fresher',
    location: 'Remote',
    description:
      'Design intuitive user interfaces and interactive prototypes in Figma for web and mobile applications.',
    responsibilities: [
      'Create wireframes, mockups, and prototypes in Figma',
      'Design responsive UI for web and mobile apps',
      'Build and maintain reusable component libraries',
      'Conduct basic user research and usability testing',
    ],
    requirements: [
      'Pursuing or completed degree in Design/HCI',
      'Working knowledge of Figma',
      'Understanding of UI/UX design principles',
      'Portfolio showcasing UI/UX projects',
    ],
  },
  {
    id: 'sales-executive',
    title: 'Sales Executive',
    department: 'Sales',
    departmentColor: '#D97706',
    type: 'Full-Time',
    duration: 'Permanent',
    experience: '1+ Year',
    location: 'Jamshedpur',
    description:
      'Drive business growth by connecting our digital solutions with businesses. Build relationships and close deals.',
    responsibilities: [
      'Identify and reach out to potential clients',
      'Present and pitch IgniteX services',
      'Meet monthly and quarterly sales targets',
      'Prepare proposals and sales reports',
    ],
    requirements: [
      '1+ year sales experience (IT/digital preferred)',
      'Excellent communication and negotiation',
      'Self-motivated, results-driven approach',
      "Bachelor's degree in any discipline",
    ],
  },
];

const departments = ['All', 'Engineering', 'Design', 'Sales'];

/* ── Component ── */
export default function CareersClient() {
  const [filter, setFilter] = useState('All');
  const filtered = filter === 'All' ? jobs : jobs.filter((j) => j.department === filter);

  const handleApply = (title: string) => {
    const subject = encodeURIComponent(`Application for ${title} — IgniteX`);
    const body = encodeURIComponent(
      `Hi IgniteX Team,\n\nI would like to apply for the "${title}" position.\n\nName:\nPhone:\nEducation:\nRelevant Experience:\n\nI have attached my resume.\n\nBest regards`,
    );
    window.location.href = `mailto:contact@ignitexsolution.com?subject=${subject}&body=${body}`;
  };

  return (
    <main className="wrap inner">
      <div className="page-head">
        <h1 className="display">
          Join <em>IgniteX.</em>
        </h1>
        <p className="intro">Explore openings and send your CV and portfolio by email.</p>
      </div>
      <div className="filters">
        {departments.map((d) => (
          <button key={d} aria-pressed={filter === d} onClick={() => setFilter(d)}>
            {d}
          </button>
        ))}
      </div>
      {filtered.map((j) => (
        <details key={j.id}>
          <summary>
            {j.title} · {j.location}
          </summary>
          <p>
            {j.type} · {j.duration} · {j.experience}
          </p>
          <p>{j.description}</p>
          <h2>Responsibilities</h2>
          <p>{j.responsibilities.join(' · ')}</p>
          <h2>Requirements</h2>
          <p>{j.requirements.join(' · ')}</p>
          <button className="action" onClick={() => handleApply(j.title)}>
            Apply by email ↗
          </button>
        </details>
      ))}
      <a className="line mt-10" href="mailto:contact@ignitexsolution.com?subject=General%20Application">
        General application ↗
      </a>
    </main>
  );
}
