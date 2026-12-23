import { meta, PageHead, Process, SectionTitle } from '@/components/studio/Editorial';
import { team } from '@/data/team';
import Image from 'next/image';
export const metadata = meta(
  '/about',
  'About IgniteX Solution — Digital Agency in Jamshedpur',
  'Meet Rahul Kumar Mahato and the IgniteX Solution team behind our design, engineering and digital marketing work.',
);
export default function About() {
  return (
    <main>
      <div className="wrap inner">
        <PageHead title="About" path="/about">
          Made in <em>Jamshedpur.</em>
        </PageHead>
        <div className="split story">
          <h2>Our story</h2>
          <div>
            <p>
              Rahul Kumar Mahato founded IgniteX Solution in Jamshedpur, Jharkhand, to bring design,
              engineering and marketing together for business owners.
            </p>
            <p>
              For a school, a useful website helps parents find the right course. For a showroom, it
              helps someone choose a collection and plan a visit. Those everyday decisions shape what we
              build.
            </p>
          </div>
          <h2>Working together</h2>
          <p>
            We sketch the customer journey with you, share working previews and ask for feedback while
            changes are still easy. Our designers, developers and marketers stay involved from the first
            conversation through launch.
          </p>
        </div>
        <section id="team" className="space">
          <SectionTitle href="/careers" label="Careers">
            The <em>team.</em>
          </SectionTitle>
          <div className="team">
            {team.map((m) => (
              <article key={m.name}>
                <Image
                  width={400}
                  height={480}
                  sizes="(max-width:740px) 45vw,22vw"
                  src={m.image}
                  alt={m.name}
                />
                <h3>{m.name}</h3>
                <p>{m.role}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <Process />
    </main>
  );
}
