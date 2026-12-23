import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="wrap inner">
      <div className="page-head">
        <p className="label">
          <i />
          404
        </p>
        <h1 className="display">
          Page <em>not found.</em>
        </h1>
        <p className="intro">The link may have changed. Explore our work or head back home.</p>
        <div className="actions">
          <Link className="action" href="/">
            Go home ↗
          </Link>
          <Link className="line" href="/work">
            Explore work
          </Link>
        </div>
      </div>
    </main>
  );
}
