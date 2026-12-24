import { meta, PageHead, Process, SectionTitle } from '@/components/studio/Editorial';
import RadialCards from '@/components/studio/RadialCards';
import { team } from '@/data/team';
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
          <RadialCards
            ariaLabel="IgniteX leadership and creative team"
            itemNoun="team member"
            items={team.map((m) => ({
              id: m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              image: m.image,
              alt: `${m.name}, ${m.role}`,
              label: m.name.split(' ')[0],
              title: m.name,
              subtitle: m.role,
              imagePosition: 'center 22%',
            }))}
          />
        </section>
      </div>
      <Process />
    </main>
  );
}
