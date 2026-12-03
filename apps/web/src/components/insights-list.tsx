import { Link } from 'react-router';
import { Calendar } from 'lucide-react';
import { articles, images } from '@/data/site';

const publishDates: Record<string, { label: string; iso: string }> = {
  'conversion-focused-website': { label: 'Nov 10, 2026', iso: '2026-11-10' },
  'local-seo-for-service-businesses': { label: 'Nov 11, 2026', iso: '2026-11-11' },
  'first-business-automation': { label: 'Nov 12, 2026', iso: '2026-11-12' },
  'geo-and-ai-search-ranking': { label: 'Nov 13, 2026', iso: '2026-11-13' },
  'core-web-vitals-business-impact': { label: 'Nov 14, 2026', iso: '2026-11-14' },
  'b2b-google-ads-ppc-scaling-playbook': { label: 'Nov 15, 2026', iso: '2026-11-15' },
  'ai-lead-qualification-and-crm-automation': { label: 'Nov 16, 2026', iso: '2026-11-16' },
  'headless-ecommerce-shopify-growth-architecture': { label: 'Nov 17, 2026', iso: '2026-11-17' },
  'b2b-website-redesign-strategy-and-roi': { label: 'Nov 18, 2026', iso: '2026-11-18' },
  'healthcare-patient-acquisition-funnels': { label: 'Nov 19, 2026', iso: '2026-11-19' },
};

function getSortTimestamp(article: any): number {
  const iso = article.publishedAt || publishDates[article.slug]?.iso || '2026-01-01';
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? 0 : ts;
}

function formatDisplayDate(dateStr?: string, slug?: string): string {
  if (slug && publishDates[slug]) {
    return publishDates[slug].label;
  }
  if (!dateStr) return 'Recent Post';
  try {
    const d = new Date(`${dateStr}T00:00:00Z`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return dateStr;
  }
}

const visualMap: Record<string, string> = {
  property: images.property,
  dental: images.dental,
  team: images.team,
  seo: images.seoAudit,
  ai: images.aiAutomation,
  web: images.webDevCorporate,
  marketing: images.digitalMarketing,
  ecommerce: images.ecommerceStore,
  design: images.uiUxDesign,
  branding: images.brandingIdentity,
  healthcare: images.dentalAesthetic,
};

export function InsightsList() {
  const sortedArticles = [...articles].sort((a: any, b: any) => getSortTimestamp(b) - getSortTimestamp(a));

  return (
    <section className="section insights-grid">
      {sortedArticles.map((a: any) => (
        <article className="insight-card" key={a.slug}>
          <Link to={`/blogs/${a.slug}`} className="insight-img-link">
            <img
              src={a.image || visualMap[a.visual] || images.team}
              width="800"
              height="600"
              loading="lazy"
              alt={`${(a.category || '').toLowerCase()} strategic engineering photography`}
            />
            <span className="insight-category-badge">{a.category}</span>
          </Link>
          <div className="insight-content">
            <div className="insight-meta">
              <span className="insight-read-time">
                <Calendar size={13} /> {formatDisplayDate(a.publishedAt, a.slug)}
              </span>
              <span className="meta-dot">·</span>
              <span className="insight-author">{a.author?.name || 'Klyro Works Strategy'}</span>
            </div>
            <h2>
              <Link to={`/blogs/${a.slug}`}>{a.title}</Link>
            </h2>
            <p>{a.intro || a.excerpt}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
