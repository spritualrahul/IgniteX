'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  Instagram,
  Linkedin,
  Mail,
  Rocket,
  Smile,
  Star,
  UsersRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type TeamMemberImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  priority?: boolean;
  loading?: 'lazy' | 'eager';
};

type TeamMember = {
  name: string;
  role: string;
  image: TeamMemberImage;
  bio: string;
  skills: string[];
  imagePosition?: string;
  social: {
    linkedin: string;
    github?: string;
    instagram?: string;
    email: string;
  };
};

const teamStats: { value: string; label: string; icon: LucideIcon }[] = [
  { value: '12+', label: 'Team Members', icon: UsersRound },
  { value: '50+', label: 'Projects Delivered', icon: Star },
  { value: '98%', label: 'Client Satisfaction', icon: Smile },
  { value: '5+', label: 'Years of Excellence', icon: Rocket },
];

export const teamMembers: TeamMember[] = [
  {
    name: 'Rahul Kumar Mahato',
    role: 'Founder & CEO',
    image: {
      src: '/images/team/Rahul.png',
      width: 500,
      height: 500,
      alt: 'Rahul Kumar Mahato - Founder & CEO',
      priority: true,
      loading: 'eager',
    },
    bio: "Leading IgniteX's vision, technology strategy, and product innovation. Focused on building scalable web applications, AI-powered systems, and reliable client outcomes.",
    skills: ['Next.js', 'Node.js', 'AWS', 'AI'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      github: 'https://github.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Abhuday Pratap Singh',
    role: 'Co-Founder & Growth Director',
    image: {
      src: '/images/team/Abhuday.webp',
      width: 500,
      height: 500,
      alt: 'Abhuday Pratap Singh - Co-Founder & Growth Director',
      loading: 'lazy',
    },
    bio: 'Driving business growth through performance marketing, brand strategy, technical SEO, and structured customer acquisition initiatives.',
    skills: ['Digital Marketing', 'SEO', 'Brand Strategy', 'Growth'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Tejaswini Gohil',
    role: 'Head of Engineering',
    image: {
      src: '/images/team/Tejaswini.png',
      width: 500,
      height: 500,
      alt: 'Tejaswini Gohil - Head of Engineering',
      loading: 'lazy',
    },
    bio: 'Leading technology execution, system architecture, and scalable product engineering across web and digital platforms.',
    skills: ['React', 'TypeScript', 'System Design', 'AI'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://www.linkedin.com/in/tejaswini-g-43751429b/',
      github: 'https://github.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Trinath Panigrahi',
    role: 'Director of Strategy & PMO',
    image: {
      src: '/images/team/Trinath.webp',
      width: 500,
      height: 500,
      alt: 'Trinath Panigrahi - Director of Strategy & PMO',
      loading: 'lazy',
    },
    bio: 'Overseeing business processes, project milestones, data analytics, and operational execution to ensure dependable delivery.',
    skills: ['Data Analysis', 'Power BI', 'SQL', 'Project Management'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://www.linkedin.com/in/trinath-panigrahi-07602b118/',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Nitesh Sahani',
    role: 'Content & Growth Lead',
    image: {
      src: '/images/team/Nitesh.webp',
      width: 500,
      height: 500,
      alt: 'Nitesh Sahani - Content & Growth Lead',
      loading: 'lazy',
    },
    bio: 'Crafting compelling brand stories, content strategies, and digital campaigns that engage audiences and reinforce brand trust.',
    skills: ['Content Strategy', 'Social Media', 'Branding', 'Campaigns'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      instagram: 'https://instagram.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Saurabh Pandey',
    role: 'Finance & Business Strategy Lead',
    image: {
      src: '/Saurav.webp',
      width: 500,
      height: 500,
      alt: 'Saurabh Pandey - Finance & Business Strategy Lead',
      loading: 'lazy',
    },
    bio: 'Supporting strategic decision-making through financial planning, market analysis, and sustainable business growth initiatives.',
    skills: ['Financial Planning', 'Business Strategy', 'Market Analysis', 'MBA Finance'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Tannu Vats',
    role: 'Creative Design Lead',
    image: {
      src: '/Tannu.webp',
      width: 500,
      height: 500,
      alt: 'Tannu Vats - Creative Design Lead',
      loading: 'lazy',
    },
    bio: 'Creating impactful visual identities, clean UI systems, and creative assets that strengthen client brands across web and social.',
    skills: ['Graphic Design', 'Branding', 'Illustrator', 'Photoshop'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      email: 'contact@ignitexsolution.com',
    },
  },
  {
    name: 'Rakhi Kumari',
    role: 'Chief People & Operations Officer',
    image: {
      src: '/images/team/Rakhi.webp',
      width: 500,
      height: 500,
      alt: 'Rakhi Kumari - Chief People & Operations Officer',
      loading: 'lazy',
    },
    bio: 'Building strong teams, managing talent, and ensuring operational excellence across every client engagement.',
    skills: ['HR Strategy', 'Operations', 'Talent Acquisition', 'Leadership'],
    imagePosition: 'center top',
    social: {
      linkedin: 'https://linkedin.com',
      email: 'contact@ignitexsolution.com',
    },
  },
];

const getMailLink = (email: string) => (email.startsWith('mailto:') ? email : `mailto:${email}`);

function TeamCard({ member, index }: { member: TeamMember; index: number }) {
  const socialLinks = [
    { label: `${member.name} on LinkedIn`, href: member.social.linkedin, icon: Linkedin },
    { label: `Email ${member.name}`, href: getMailLink(member.social.email), icon: Mail },
    member.social.github ? { label: `${member.name} on GitHub`, href: member.social.github, icon: Github } : null,
    member.social.instagram
      ? { label: `${member.name} on Instagram`, href: member.social.instagram, icon: Instagram }
      : null,
  ].filter(Boolean) as { label: string; href: string; icon: LucideIcon }[];

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4, delay: index * 0.04, ease: 'easeOut' }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-[0_18px_40px_-14px_rgba(15,23,42,0.1)]"
    >
      {/* Clean Portrait Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
        <Image
          src={member.image.src}
          alt={member.image.alt}
          fill
          priority={member.image.priority}
          loading={member.image.priority ? undefined : member.image.loading}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          style={{ objectPosition: member.imagePosition ?? 'center top' }}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>

      {/* Member Info */}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-600">{member.role}</p>
        <h3 className="mt-1.5 text-xl font-bold text-slate-950 tracking-tight">{member.name}</h3>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 flex-1">{member.bio}</p>

        {/* Skills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {member.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>

        {/* Social Links */}
        <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
          {socialLinks.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target={href.startsWith('mailto:') ? undefined : '_blank'}
              rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              aria-label={label}
            >
              <Icon className="h-4 w-4" strokeWidth={2} />
            </a>
          ))}
        </div>
      </div>
    </motion.article>
  );
}

const TeamSection = () => {
  return (
    <section id="team" className="relative bg-white text-slate-900">
      {/* Modern Split Editorial Hero */}
      <div className="border-b border-slate-100 bg-gradient-to-b from-slate-50/75 via-white to-white pt-16 pb-14 sm:pt-20 sm:pb-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-5"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              Our People &amp; Leadership
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-950 leading-[1.08]">
              Meet the Builders Behind <span className="text-red-600">IgniteX</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              A focused team of engineers, designers, and growth strategists collaborating directly with clients across
              India and international markets.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/contact?type=web_dev"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors"
              >
                Work With Us
                <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:border-slate-400 px-6 py-3.5 text-sm font-semibold text-slate-900 transition-colors"
              >
                Read Our Story
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-100 shadow-sm">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/team.webp"
                  alt="IgniteX engineering and design team"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Clean Metrics Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.4 }}
          className="mx-auto mt-12 max-w-7xl grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {teamStats.map(({ value, label, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <Icon className="h-5 w-5" strokeWidth={2.1} />
              </span>
              <div>
                <span className="block text-2xl font-bold tracking-tight text-slate-950">{value}</span>
                <span className="block text-xs font-medium text-slate-500">{label}</span>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Team Members Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">Core Team</p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
            Engineering, Design &amp; Strategy Leadership
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {teamMembers.map((member, index) => (
            <TeamCard key={member.name} member={member} index={index} />
          ))}
        </div>

        {/* Clean Bottom CTA */}
        <div className="mt-16 rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-red-50/45 p-8 sm:p-12 text-center shadow-sm">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
            Want to Collaborate With Our Team?
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Whether you are launching a new website, scaling SEO, or integrating Salesforce CRM, talk directly with the people building your solution.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact?type=web_dev"
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors"
            >
              Start a Project <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/careers"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-6 py-3 text-sm font-semibold text-slate-900 transition-colors"
            >
              Explore Careers
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TeamSection;
