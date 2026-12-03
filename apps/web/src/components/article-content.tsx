import React from 'react';
import { Link } from 'react-router';
import { articles, images } from '@/data/site';
import { Clock, UserCheck, CheckCircle2, ArrowUpRight, HelpCircle } from 'lucide-react';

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

const serviceLinkMap: Record<string, { title: string; href: string; label: string }> = {
  'conversion-focused-website': {
    title: 'Website Development & Engineering',
    href: '/services/website-development',
    label: 'Connected Core Service',
  },
  'local-seo-for-service-businesses': {
    title: 'Technical & Commercial SEO Architecture',
    href: '/services/seo',
    label: 'Connected Core Service',
  },
  'first-business-automation': {
    title: 'AI Automation & CRM Synchronisation',
    href: '/services/ai-automation',
    label: 'Connected Core Service',
  },
  'geo-and-ai-search-ranking': {
    title: 'Technical & Generative SEO (GEO)',
    href: '/services/seo',
    label: 'Connected Core Service',
  },
  'core-web-vitals-business-impact': {
    title: 'Sub-Second React & Next.js Platforms',
    href: '/services/website-development',
    label: 'Connected Core Service',
  },
  'b2b-google-ads-ppc-scaling-playbook': {
    title: 'Data-Driven Google Ads & PPC Management',
    href: '/services/digital-marketing',
    label: 'Connected Core Service',
  },
  'ai-lead-qualification-and-crm-automation': {
    title: 'AI Workflow Automation & CRM Sync',
    href: '/services/ai-automation',
    label: 'Connected Core Service',
  },
  'headless-ecommerce-shopify-growth-architecture': {
    title: 'High-Performance Headless Ecommerce',
    href: '/services/ecommerce',
    label: 'Connected Core Service',
  },
  'b2b-website-redesign-strategy-and-roi': {
    title: 'Enterprise Corporate Web Development',
    href: '/services/website-development',
    label: 'Connected Core Service',
  },
  'healthcare-patient-acquisition-funnels': {
    title: 'Healthcare & Dental Practice Growth',
    href: '/industries/dental-clinics',
    label: 'Connected Core Service',
  },
};

/**
 * Parses markdown-style links [Anchor Text](/path) or [Anchor Text](https://...)
 * into accessible internal React Router <Link> or external <a> elements.
 */
function renderRichText(text: string): React.ReactNode {
  if (!text || typeof text !== 'string') return text;
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  if (!regex.test(text)) return text;
  regex.lastIndex = 0;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const label = match[1];
    const href = match[2];

    if (href.startsWith('/')) {
      parts.push(
        <Link key={match.index} to={href} className="article-inline-link">
          {label}
        </Link>
      );
    } else {
      parts.push(
        <a key={match.index} href={href} target="_blank" rel="noopener noreferrer" className="article-inline-link">
          {label}
        </a>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function renderAdaptiveBlock(block: any, idx: number): React.ReactNode {
  if (!block || !block.type) return null;

  switch (block.type) {
    case 'heading':
      return <h2 key={idx}>{block.text}</h2>;
    case 'subheading':
      return (
        <h3 key={idx} className="article-subheading">
          {block.text}
        </h3>
      );
    case 'paragraph':
      return (
        <p key={idx} className="article-para">
          {renderRichText(block.text)}
        </p>
      );
    case 'list': {
      const items = Array.isArray(block.items) ? block.items : [];
      if (block.ordered) {
        return (
          <ol key={idx} className="article-ordered-list">
            {items.map((item: string, i: number) => (
              <li key={i}>{renderRichText(item)}</li>
            ))}
          </ol>
        );
      }
      return (
        <ul key={idx} className="article-bullets-list">
          {items.map((item: string, i: number) => (
            <li key={i} className="article-bullet-item">
              <CheckCircle2 size={16} className="bullet-check-icon" />
              <span>{renderRichText(item)}</span>
            </li>
          ))}
        </ul>
      );
    }
    case 'checklist': {
      const items = Array.isArray(block.items) ? block.items : [];
      return (
        <ul key={idx} className="article-checklist">
          {items.map((item: string, i: number) => (
            <li key={i} className="article-checklist-item">
              <CheckCircle2 size={16} className="bullet-check-icon" />
              <span>{renderRichText(item)}</span>
            </li>
          ))}
        </ul>
      );
    }
    case 'steps': {
      const steps = Array.isArray(block.items) ? block.items : [];
      return (
        <ol key={idx} className="article-steps-list">
          {steps.map((step: { title: string; detail: string }, stIdx: number) => (
            <li key={stIdx} className="article-step-card">
              <span className="article-step-num">{stIdx + 1}</span>
              <div className="article-step-body">
                <strong>{step.title}</strong>
                <p>{renderRichText(step.detail)}</p>
              </div>
            </li>
          ))}
        </ol>
      );
    }
    case 'table':
      if (!block.headers || !block.rows) return null;
      return (
        <div key={idx} className="article-table-wrap">
          <table className="article-table">
            <thead>
              <tr>
                {block.headers.map((h: string, hIdx: number) => (
                  <th key={hIdx}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row: string[], rIdx: number) => (
                <tr key={rIdx}>
                  {row.map((cell: string, cIdx: number) => (
                    <td key={cIdx}>{renderRichText(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'infographic':
      if (!Array.isArray(block.nodes) || block.nodes.length === 0) return null;
      return (
        <div key={idx} className="article-infographic-card">
          <div className="article-infographic-header">
            <span className="article-infographic-eyebrow">{block.eyebrow || 'VISUAL FRAMEWORK'}</span>
            <h3>{block.title}</h3>
            {block.subtitle && <p>{block.subtitle}</p>}
          </div>
          <div className="article-infographic-flow">
            {block.nodes.map((node: { stage?: string; title: string; detail: string }, nIdx: number) => (
              <div key={nIdx} className="article-infographic-node">
                <span className="article-infographic-stage">{node.stage || `Phase 0${nIdx + 1}`}</span>
                <strong>{node.title}</strong>
                <p>{renderRichText(node.detail)}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case 'chart': {
      const bars = Array.isArray(block.data) ? block.data : [];
      if (bars.length === 0) return null;
      const maxVal = Math.max(...bars.map((d: any) => Number(d.value) || 0), 1);
      return (
        <div key={idx} className="article-chart-card">
          <h3>{block.title}</h3>
          {block.subtitle && <p className="article-chart-subtitle">{block.subtitle}</p>}
          <div className="article-chart-bars">
            {bars.map((d: { label: string; value: number; displayValue?: string }, bIdx: number) => {
              const pct = Math.min(100, Math.max(4, Math.round(((Number(d.value) || 0) / maxVal) * 100)));
              return (
                <div key={bIdx} className="article-chart-row">
                  <div className="article-chart-label-row">
                    <span>{d.label}</span>
                    <span>{d.displayValue || d.value}</span>
                  </div>
                  <div className="article-chart-track">
                    <div className="article-chart-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          {block.source && <p className="article-chart-source">Source: {block.source}</p>}
        </div>
      );
    }
    case 'code':
      return (
        <div key={idx} className="article-code-wrap">
          <div className="article-code-header">
            <span>{block.language || 'code'}</span>
            {block.filename && <span>{block.filename}</span>}
          </div>
          <pre>
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case 'quote':
      return (
        <figure key={idx} className="article-quote-card">
          <blockquote>&ldquo;{renderRichText(block.text)}&rdquo;</blockquote>
          {block.attribution && <cite>&mdash; {block.attribution}</cite>}
        </figure>
      );
    case 'image':
      if (!block.src) return null;
      return (
        <figure key={idx} className="article-mid-image-wrap">
          <img
            src={block.src}
            alt={block.alt || 'Editorial illustration'}
            loading="lazy"
            decoding="async"
            className="article-mid-image"
          />
          {block.caption && <figcaption className="article-mid-caption">{block.caption}</figcaption>}
        </figure>
      );
    case 'callout':
      return (
        <div key={idx} className="article-callout-card">
          <strong>{block.title || 'Editorial Insight'}</strong>
          <p>{renderRichText(block.text)}</p>
        </div>
      );
    case 'cta':
      return (
        <div key={idx} className="article-mid-cta-card">
          <div className="article-mid-cta-content">
            {block.badge && <span className="article-mid-cta-badge">{block.badge}</span>}
            <h4>{block.title}</h4>
            <p>{block.description}</p>
          </div>
          <Link to={block.buttonHref || '/contact'} className="article-mid-cta-btn">
            {block.buttonText || 'Schedule Consultation'} <ArrowUpRight size={16} />
          </Link>
        </div>
      );
    default:
      return null;
  }
}

function computeReadTimeLabel(article: Record<string, any>): string {
  const parts: string[] = [];
  if (article.intro) parts.push(article.intro);
  if (Array.isArray(article.blocks)) {
    for (const b of article.blocks) {
      if (!b) continue;
      if (b.text) parts.push(b.text);
      if (b.title) parts.push(b.title);
      if (b.subtitle) parts.push(b.subtitle);
      if (b.description) parts.push(b.description);
      if (Array.isArray(b.items)) {
        for (const item of b.items) {
          parts.push(typeof item === 'string' ? item : `${item?.title || ''} ${item?.detail || ''}`);
        }
      }
      if (Array.isArray(b.headers)) parts.push(...b.headers);
      if (Array.isArray(b.rows)) {
        for (const row of b.rows) {
          if (Array.isArray(row)) parts.push(...row);
        }
      }
      if (Array.isArray(b.nodes)) {
        for (const n of b.nodes) parts.push(`${n?.title || ''} ${n?.detail || ''}`);
      }
      if (Array.isArray(b.data)) {
        for (const d of b.data) {
          if (d?.label) parts.push(d.label);
        }
      }
    }
  }
  if (Array.isArray(article.sections)) {
    for (const s of article.sections) {
      if (s.title) parts.push(s.title);
      if (Array.isArray(s.paragraphs)) parts.push(...s.paragraphs);
      if (Array.isArray(s.bullets)) parts.push(...s.bullets);
      if (Array.isArray(s.paragraphs_after)) parts.push(...s.paragraphs_after);
      if (s.callout) parts.push(s.callout);
      if (s.table?.rows) {
        for (const row of s.table.rows) {
          if (Array.isArray(row)) parts.push(...row);
        }
      }
    }
  }
  if (article.conclusion?.paragraphs) parts.push(...article.conclusion.paragraphs);
  if (Array.isArray(article.faqs)) {
    for (const f of article.faqs) parts.push(`${f.question || ''} ${f.answer || ''}`);
  }
  const wordCount = parts
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.round(wordCount / 220));
  return `${minutes} min read`;
}

export function ArticleContent({ article }: { article: typeof articles[number] }) {
  const artAny = article as Record<string, any>;
  const coverImage = artAny.image || visualMap[article.visual] || images.team;
  const relatedService = serviceLinkMap[article.slug];
  const companionArticles = articles.filter((a) => a.slug !== article.slug).slice(0, 2);
  const showFeaturedImage = artAny.showFeaturedImage !== false;
  const showRelatedHub = artAny.showRelatedHub !== false;
  const hasBlocks = Array.isArray(artAny.blocks) && artAny.blocks.length > 0;
  const hasSections = Array.isArray(artAny.sections) && artAny.sections.length > 0;
  const readTimeLabel = computeReadTimeLabel(artAny);

  return (
    <article className="article-body">
      <div className="article-cover-wrap">
        {showFeaturedImage && (
          <img
            className="article-cover"
            src={coverImage}
            width="900"
            height="600"
            alt={artAny.imageAlt || 'Editorial photography accompanying this digital strategy guide'}
            loading="lazy"
            decoding="async"
          />
        )}
        <div className="article-cover-meta">
          <span>
            <UserCheck size={14} /> {artAny.author?.name || 'Klyro Works Senior Strategy & Engineering Team'}
          </span>
          <span>·</span>
          <span>
            <Clock size={14} /> {readTimeLabel}
          </span>
          <span>·</span>
          <span>{artAny.publishedAt ? `Published ${artAny.publishedAt}` : 'Updated Q4 2026'}</span>
        </div>
      </div>

      {hasBlocks ? (
        <div className="article-blocks-flow">
          {artAny.blocks.map((block: any, idx: number) => renderAdaptiveBlock(block, idx))}
        </div>
      ) : hasSections ? (
        <div className="article-sections-flow">
          {article.sections.map((s: any, sIdx: number) => (
          <section key={s.title || sIdx} className="article-section-block">
            <h2>{s.title}</h2>

            {/* In-between Section Image if present */}
            {s.image && s.image.src && (
              <figure className="article-mid-image-wrap">
                <img
                  src={s.image.src}
                  alt={s.image.alt || s.title}
                  loading="lazy"
                  decoding="async"
                  className="article-mid-image"
                />
                {s.image.caption && (
                  <figcaption className="article-mid-caption">{s.image.caption}</figcaption>
                )}
              </figure>
            )}

            {/* Paragraphs */}
            {'paragraphs' in s && Array.isArray(s.paragraphs) ? (
              s.paragraphs.map((para: string, pIdx: number) => (
                <p key={pIdx} className="article-para">
                  {renderRichText(para)}
                </p>
              ))
            ) : 'text' in s && typeof s.text === 'string' && s.text ? (
              <p className="article-para">{renderRichText(s.text)}</p>
            ) : null}

            {/* Bullet points if present */}
            {'bullets' in s && Array.isArray(s.bullets) && s.bullets.length > 0 && (
              <ul className="article-bullets-list">
                {s.bullets.map((bullet: string, bIdx: number) => (
                  <li key={bIdx} className="article-bullet-item">
                    <CheckCircle2 size={16} className="bullet-check-icon" />
                    <span>{renderRichText(bullet)}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Numbered Step-by-Step Implementation Guide if present */}
            {'steps' in s && Array.isArray(s.steps) && s.steps.length > 0 && (
              <ol className="article-steps-list">
                {s.steps.map((step: { title: string; detail: string }, stIdx: number) => (
                  <li key={stIdx} className="article-step-card">
                    <span className="article-step-num">{stIdx + 1}</span>
                    <div className="article-step-body">
                      <strong>{step.title}</strong>
                      <p>{renderRichText(step.detail)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {/* Visual Process / Architecture Infographic if present */}
            {'infographic' in s && s.infographic && Array.isArray(s.infographic.nodes) && s.infographic.nodes.length > 0 && (
              <div className="article-infographic-card">
                <div className="article-infographic-header">
                  <span className="article-infographic-eyebrow">
                    {s.infographic.eyebrow || 'VISUAL FRAMEWORK'}
                  </span>
                  <h3>{s.infographic.title}</h3>
                  {s.infographic.subtitle && <p>{s.infographic.subtitle}</p>}
                </div>
                <div className="article-infographic-flow">
                  {s.infographic.nodes.map((node: { stage?: string; title: string; detail: string }, nIdx: number) => (
                    <div key={nIdx} className="article-infographic-node">
                      <span className="article-infographic-stage">{node.stage || `Phase 0${nIdx + 1}`}</span>
                      <strong>{node.title}</strong>
                      <p>{renderRichText(node.detail)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Comparison Table if present */}
            {'table' in s && s.table && (
              <div className="article-table-wrap">
                <table className="article-table">
                  <thead>
                    <tr>
                      {s.table.headers.map((h: string, hIdx: number) => (
                        <th key={hIdx}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((row: string[], rIdx: number) => (
                      <tr key={rIdx}>
                        {row.map((cell: string, cIdx: number) => (
                          <td key={cIdx}>{renderRichText(cell)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Paragraphs After Table if present */}
            {'paragraphs_after' in s && Array.isArray(s.paragraphs_after) && (
              s.paragraphs_after.map((para: string, pIdx: number) => (
                <p key={`after-${pIdx}`} className="article-para">
                  {renderRichText(para)}
                </p>
              ))
            )}

            {/* Mid-Article Call to Action Card if present */}
            {s.cta && (
              <div className="article-mid-cta-card">
                <div className="article-mid-cta-content">
                  {s.cta.badge && <span className="article-mid-cta-badge">{s.cta.badge}</span>}
                  <h4>{s.cta.title}</h4>
                  <p>{s.cta.description}</p>
                </div>
                <Link to={s.cta.buttonHref || '/contact'} className="article-mid-cta-btn">
                  {s.cta.buttonText || 'Schedule Free Architecture Call'} <ArrowUpRight size={16} />
                </Link>
              </div>
            )}

            {/* Strategic Callout Takeaway */}
            {'callout' in s && s.callout && (
              <div className="article-callout-card">
                <strong>Strategic Framework Takeaway</strong>
                <p>{renderRichText(s.callout)}</p>
              </div>
            )}
          </section>
        ))}
        </div>
      ) : null}

      {/* Structured Conclusion Section if present */}
      {artAny.conclusion && (
        <section className="article-conclusion-block">
          <h2>{artAny.conclusion.title || 'Strategic Conclusion & Implementation Roadmap'}</h2>
          {Array.isArray(artAny.conclusion.paragraphs) &&
            artAny.conclusion.paragraphs.map((cPara: string, cIdx: number) => (
              <p key={cIdx} className="article-para">
                {renderRichText(cPara)}
              </p>
            ))}
          {artAny.conclusion.takeaway && (
            <div className="article-callout-card" style={{ marginTop: '20px' }}>
              <strong>Key Executive Takeaway</strong>
              <p>{renderRichText(artAny.conclusion.takeaway)}</p>
            </div>
          )}
        </section>
      )}

      {/* Frequently Asked Questions (FAQs) Section if present */}
      {artAny.faqs && Array.isArray(artAny.faqs) && artAny.faqs.length > 0 && (
        <section className="article-faqs-section">
          <div className="article-faqs-header">
            <span className="eyebrow">COMMON CLIENT INQUIRIES &middot; STRATEGIC FAQS</span>
            <h2>Frequently Asked Questions</h2>
            <p>Direct answers to technical, operational, and commercial questions regarding this implementation.</p>
          </div>
          <div className="article-faqs-list">
            {artAny.faqs.map((faq: { question: string; answer: string }, fIdx: number) => (
              <div key={fIdx} className="article-faq-item">
                <h3>
                  <HelpCircle size={18} className="faq-question-icon" /> {faq.question}
                </h3>
                <p>{renderRichText(faq.answer)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Internal Links Hub (optional per editorial blueprint; always shown for legacy articles) */}
      {showRelatedHub && (
        <div className="article-internal-links-hub">
          <span className="eyebrow">STRATEGIC NEXT STEPS &middot; CONNECTED DISCIPLINES</span>
          <h3>Put this strategic framework into production</h3>
          <div className="article-internal-links-grid">
            {relatedService && (
              <Link to={relatedService.href} className="article-internal-link-card highlight">
                <span className="card-tag">{relatedService.label}</span>
                <strong>{relatedService.title}</strong>
                <p>Explore commercial deliverables, tech stacks, and performance benchmarks.</p>
                <span className="link-cta">View Service Scope <ArrowUpRight size={14} /></span>
              </Link>
            )}
            {companionArticles.map((comp) => (
              <Link key={comp.slug} to={`/blogs/${comp.slug}`} className="article-internal-link-card">
                <span className="card-tag">{comp.category}</span>
                <strong>{comp.title}</strong>
                <p>{comp.intro.slice(0, 95)}...</p>
                <span className="link-cta">Read Guide <ArrowUpRight size={14} /></span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Credible Sources & Citations if present */}
      {artAny.sources && Array.isArray(artAny.sources) && artAny.sources.length > 0 && (
        <aside className="article-sources-box">
          <h3>Verified Sources &amp; Industry References</h3>
          <ul className="article-sources-list">
            {artAny.sources.map((src: { label: string; url?: string }, sIdx: number) => (
              <li key={sIdx}>
                {src.url ? (
                  <a href={src.url} target="_blank" rel="noopener noreferrer">
                    {src.label}
                  </a>
                ) : (
                  src.label
                )}
              </li>
            ))}
          </ul>
        </aside>
      )}

      <div className="article-editorial-footer">
        <div className="article-editorial-logo-circle" aria-hidden="true">
          <img
            src="/favicon.png"
            alt="Klyro Works Logo"
            className="article-editorial-logo-img"
            width="52"
            height="52"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div>
          <strong>Editorial Standards &amp; Compliance Notice</strong>
          <p>
            Authored by Klyro Works Senior Strategy &amp; Engineering Team. This publication provides actionable strategic frameworks based on UK, US, and international digital engineering best practices. We do not make unsubstantiated commercial guarantees.
          </p>
        </div>
      </div>
    </article>
  );
}
