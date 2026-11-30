import { Link } from 'react-router';
import { Calendar } from 'lucide-react';
import { articles, images } from '@/data/site';

const publishDates: Record<string, string> = {
  'conversion-focused-website': 'Nov 10, 2026',
  'local-seo-for-service-businesses': 'Nov 11, 2026',
  'first-business-automation': 'Nov 12, 2026',
  'geo-and-ai-search-ranking': 'Nov 13, 2026',
  'core-web-vitals-business-impact': 'Nov 14, 2026',
  'b2b-google-ads-ppc-scaling-playbook': 'Nov 15, 2026',
  'ai-lead-qualification-and-crm-automation': 'Nov 16, 2026',
  'headless-ecommerce-shopify-growth-architecture': 'Nov 17, 2026',
  'b2b-website-redesign-strategy-and-roi': 'Nov 18, 2026',
  'healthcare-patient-acquisition-funnels': 'Nov 19, 2026',
};

function formatDisplayDate(dateStr?: string, slug?: string): string {
  if (slug && publishDates[slug]) {
    return publishDates[slug];
  }
  if (!dateStr) return 'Recent Post';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
  return (
    <section className="section insights-grid">
      {articles.map((a: any) => (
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
