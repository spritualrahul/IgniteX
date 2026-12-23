'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  UsersRound,
  Boxes,
  GraduationCap,
  CircleCheck,
  CalendarDays,
  Activity,
} from 'lucide-react';

const views = [
  {
    title: 'Sales CRM',
    Icon: UsersRound,
    metric: 'New enquiries',
    note: 'Follow-ups booked',
    values: [14, 25, 21, 34, 27, 42, 36],
    secondary: [6, 11, 8, 23, 16, 28, 24],
    activity: ['Added a website enquiry', 'Scheduled a discovery call', 'Sent a project proposal'],
    description: 'Route enquiries to the right person, schedule calls and track each proposal.',
    href: '/web-application-development',
    cta: 'Explore custom software',
  },
  {
    title: 'Inventory',
    Icon: Boxes,
    metric: 'Orders received',
    note: 'Orders dispatched',
    values: [83, 98, 70, 76, 94, 100, 86],
    secondary: [72, 80, 61, 67, 88, 92, 82],
    activity: ['Reserved a linen roll', 'Updated stock after cutting', 'Packed a curtain order'],
    description: 'See what’s in stock, reserve materials for orders and track dispatches.',
    href: '/contact',
    cta: 'Discuss an inventory tool',
  },
  {
    title: 'School ERP',
    Icon: GraduationCap,
    metric: 'Students enrolled',
    note: 'Students present',
    values: [412, 412, 412, 414, 414, 420, 420],
    secondary: [358, 384, 374, 391, 400, 393, 404],
    activity: ['Recorded class attendance', 'Updated the timetable', 'Published the exam schedule'],
    description:
      'Keep attendance, timetables and school records together. Explore our EduTrack prototype.',
    href: '/work/edutrack-platform',
    cta: 'See EduTrack',
  },
];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export default function Workspace() {
  const [view, choose] = useState(0),
    [day, pick] = useState(4);
  const { title, metric, note, values, secondary, activity, description, href, cta } = views[view];
  const progress = secondary[day] / values[day];
  const scale = Math.max(...values);
  const points = values.map((v, i) => [((i + 0.5) * 408) / 7, 145 - (v / scale) * 126]);
  return (
    <section className="ix-lab space">
      <div className="wrap">
        <div className="between">
          <h2 className="display">
            Beyond websites.
            <br />
            <em>Inside your business.</em>
          </h2>
          <p>
            Try a sample workspace. Choose a tool and select a day to see what your team could track.
          </p>
        </div>
        <div className="ix-app" data-reveal>
          <div className="ix-sidebar">
            <strong>
              <Activity /> Workspace
            </strong>
            {views.map(({ title, Icon }, i) => (
              <button key={title} aria-pressed={view === i} onClick={() => choose(i)}>
                <Icon />
                {title}
              </button>
            ))}
          </div>
          <div className="ix-board" key={title}>
            <div className="ix-toolbar">
              <h3>{title}</h3>
              <small>
                <CalendarDays />
                Sample data
              </small>
            </div>
            <div className="ix-panels">
              <div className="ix-mainchart">
                <div aria-live="polite">
                  <small>
                    {metric} · {days[day]}
                  </small>
                  <strong key={day}>{values[day]}</strong>
                </div>
                <div className="ix-plot">
                  <svg viewBox="0 0 408 150" preserveAspectRatio="none" aria-hidden="true">
                    <motion.polyline
                      fill="none"
                      stroke="#315bff"
                      strokeWidth="3"
                      points={points.map((p) => p.join(',')).join(' ')}
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9 }}
                    />
                  </svg>
                  {days.map((d, i) => (
                    <button
                      key={d}
                      aria-label={d + ', ' + values[i] + ' ' + metric}
                      aria-pressed={i === day}
                      onClick={() => pick(i)}
                    >
                      <motion.i
                        initial={{ scaleY: 0 }}
                        whileInView={{ scaleY: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.05 }}
                        style={{ height: 100 - points[i][1] / 1.5 + '%' }}
                      />
                      <span>{d}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="ix-feed">
                <div aria-live="polite">
                  <small>{note}</small>
                  <strong>
                    {secondary[day]} <small>of {values[day]}</small>
                  </strong>
                  <div className="ix-track">
                    <motion.i animate={{ scaleX: progress }} />
                  </div>
                </div>
                <div>
                  <small>Recent activity</small>
                  {activity.map((a) => (
                    <p key={a}>
                      <CircleCheck />
                      {a}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="ix-detail">
          <p>{description}</p>
          <Link href={href} className="line">
            {cta}
            <ArrowUpRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
