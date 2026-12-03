/**
 * quality-control.mjs
 * Independent SEO Quality Control & Credibility Validation Engine for Klyro Works
 *
 * Gemini is NEVER allowed to approve its own generated articles.
 * This script runs independently to enforce substance, links, licensing, and source credibility.
 */

import { validateImageLicence } from './media-licensing.mjs';

// Verified Internal Routes Whitelist matching apps/web/src/routes.ts & postbuild.mjs
export const VERIFIED_INTERNAL_ROUTES = [
  '/',
  '/about',
  '/services',
  '/services/website-development',
  '/services/seo',
  '/services/digital-marketing',
  '/services/ai-automation',
  '/services/ui-ux-design',
  '/services/branding',
  '/services/ecommerce',
  '/services/social-media-marketing',
  '/services/content-marketing',
  '/industries',
  '/industries/real-estate',
  '/industries/dental-clinics',
  '/industries/ecommerce',
  '/industries/professional-services',
  '/our-work',
  '/blogs',
  '/contact',
  '/privacy',
  '/terms',
  '/llms.txt',
];

/**
 * Extract plain word count from text
 */
export function getWordCount(text) {
  if (!text) return 0;
  const cleaned = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*_~`>|-]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter((w) => w.length > 0);
  return words.length;
}

/**
 * Flatten structured article object (site.ts schema) into combined text for QC inspection
 */
export function extractArticleText(article) {
  if (typeof article.content === 'string' && article.content.trim().length > 0) {
    return article.content;
  }

  const parts = [];
  if (article.intro) parts.push(article.intro);

  if (Array.isArray(article.sections)) {
    for (const s of article.sections) {
      if (s.title) parts.push(s.title);
      if (Array.isArray(s.paragraphs)) parts.push(...s.paragraphs);
      if (typeof s.text === 'string') parts.push(s.text);
      if (Array.isArray(s.bullets)) parts.push(...s.bullets);
      if (Array.isArray(s.steps)) {
        for (const st of s.steps) {
          if (st.title) parts.push(st.title);
          if (st.detail) parts.push(st.detail);
        }
      }
      if (s.infographic) {
        if (s.infographic.title) parts.push(s.infographic.title);
        if (s.infographic.subtitle) parts.push(s.infographic.subtitle);
        if (Array.isArray(s.infographic.nodes)) {
          for (const n of s.infographic.nodes) {
            if (n.title) parts.push(n.title);
            if (n.detail) parts.push(n.detail);
          }
        }
      }
      if (s.table) {
        if (Array.isArray(s.table.headers)) parts.push(...s.table.headers);
        if (Array.isArray(s.table.rows)) {
          for (const row of s.table.rows) {
            if (Array.isArray(row)) parts.push(...row);
          }
        }
      }
      if (Array.isArray(s.paragraphs_after)) parts.push(...s.paragraphs_after);
      if (s.cta) {
        if (s.cta.title) parts.push(s.cta.title);
        if (s.cta.description) parts.push(s.cta.description);
      }
      if (s.callout) parts.push(s.callout);
    }
  }

  if (article.conclusion) {
    if (article.conclusion.title) parts.push(article.conclusion.title);
    if (Array.isArray(article.conclusion.paragraphs)) parts.push(...article.conclusion.paragraphs);
    if (article.conclusion.takeaway) parts.push(article.conclusion.takeaway);
  }

  if (Array.isArray(article.faqs)) {
    for (const f of article.faqs) {
      if (f.question) parts.push(f.question);
      if (f.answer) parts.push(f.answer);
    }
  }

  return parts.join('\n\n');
}

/**
 * Validate an article draft against production SEO, editorial, and credibility rules
 */
export function validateArticle(article, existingArticles = [], topicHistory = []) {
  const issues = [];
  const warnings = [];
  const combinedText = extractArticleText(article);

  // 1. Title validation
  if (!article.title || typeof article.title !== 'string') {
    issues.push({ code: 'TITLE_MISSING', message: 'Article title is required' });
  } else if (article.title.length < 30 || article.title.length > 90) {
    warnings.push({ code: 'TITLE_LENGTH', message: `Title length (${article.title.length}) is outside ideal 40-75 range` });
  }

  // 2. Slug validation
  if (!article.slug || !/^[a-z0-9-]+$/.test(article.slug)) {
    issues.push({ code: 'SLUG_INVALID', message: `Slug "${article.slug}" must be lowercase hyphenated alphanumeric only` });
  }

  // 3. Intro / Excerpt (Meta description) validation
  const metaDesc = article.intro || article.excerpt || '';
  if (metaDesc.length < 80 || metaDesc.length > 260) {
    issues.push({ code: 'INTRO_LENGTH', message: `Meta description / intro length (${metaDesc.length}) must be 80-260 chars` });
  }

  // 4. Word count threshold (strict minimum 1200 words)
  const wordCount = getWordCount(combinedText);
  if (wordCount < 1200) {
    issues.push({ code: 'INSUFFICIENT_WORD_COUNT', message: `Article word count is ${wordCount}. Strict minimum is 1,200 words` });
  }

  // 5. Duplicate slug check against existing live articles & history
  const slugLower = (article.slug || '').toLowerCase();
  const duplicateLiveSlug = existingArticles.some((a) => a.slug && a.slug.toLowerCase() === slugLower);
  const duplicateHistorySlug = topicHistory.some((t) => t.slug && t.slug.toLowerCase() === slugLower);
  if (duplicateLiveSlug || duplicateHistorySlug) {
    issues.push({ code: 'DUPLICATE_SLUG', message: `Slug "${article.slug}" is already in use by another article` });
  }

  // 6. Duplicate title check
  const titleLower = (article.title || '').toLowerCase();
  const duplicateLiveTitle = existingArticles.some((a) => a.title && a.title.toLowerCase() === titleLower);
  if (duplicateLiveTitle) {
    issues.push({ code: 'DUPLICATE_TITLE', message: `Title "${article.title}" is already published on the site` });
  }

  // 7. Primary keyword presence
  if (!article.primaryKeyword || article.primaryKeyword.trim().length === 0) {
    issues.push({ code: 'PRIMARY_KEYWORD_MISSING', message: 'Primary keyword must be specified' });
  } else {
    const kwRegex = new RegExp(article.primaryKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (!kwRegex.test(combinedText)) {
      warnings.push({ code: 'KEYWORD_NOT_IN_BODY', message: `Primary keyword "${article.primaryKeyword}" was not found in content body` });
    }
  }

  // 8. Sections check (flexible 3+ sections — content determines format)
  const sections = Array.isArray(article.sections) ? article.sections : [];
  if (sections.length < 3) {
    issues.push({ code: 'FEW_SECTIONS', message: `Found only ${sections.length} sections. Minimum required is 3` });
  }

  // 9. Call to Action (CTA) presence
  const hasStructuredCta = sections.some((s) => s.cta && s.cta.title);
  const hasCtaText = /schedule|consultation|contact|klyro works|audit/i.test(combinedText);
  if (!hasStructuredCta && !hasCtaText) {
    issues.push({ code: 'MISSING_CTA', message: 'No clear Call to Action (CTA) detected in article' });
  }

  // 10. FAQs section check
  const faqsCount = Array.isArray(article.faqs) ? article.faqs.length : 0;
  if (faqsCount < 3) {
    issues.push({ code: 'MISSING_FAQS', message: `Found ${faqsCount} FAQs. Minimum 3 required` });
  }

  // 11. Conclusion section check
  const hasConclusion = article.conclusion && Array.isArray(article.conclusion.paragraphs) && article.conclusion.paragraphs.length > 0;
  if (!hasConclusion) {
    issues.push({ code: 'MISSING_CONCLUSION', message: 'Structured conclusion object with paragraphs is required' });
  }

  // 12. Internal Link Whitelisting
  const linkMatches = [...combinedText.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
  let internalLinkCount = 0;
  for (const match of linkMatches) {
    const url = match[2];
    if (url.startsWith('/')) {
      internalLinkCount++;
      const isKnownRoute = VERIFIED_INTERNAL_ROUTES.includes(url) ||
        existingArticles.some((a) => `/blogs/${a.slug}` === url);
      if (!isKnownRoute) {
        issues.push({ code: 'INVALID_INTERNAL_LINK', message: `Internal link "${url}" is not on the verified routes whitelist` });
      }
    }
  }
  for (const s of sections) {
    if (s.cta?.buttonHref && s.cta.buttonHref.startsWith('/')) {
      internalLinkCount++;
      if (!VERIFIED_INTERNAL_ROUTES.includes(s.cta.buttonHref)) {
        issues.push({ code: 'INVALID_INTERNAL_LINK', message: `CTA buttonHref "${s.cta.buttonHref}" is not on the verified routes whitelist` });
      }
    }
  }

  if (internalLinkCount < 2) {
    issues.push({ code: 'INSUFFICIENT_INTERNAL_LINKS', message: `Found only ${internalLinkCount} internal links. Minimum 2 required` });
  }

  // 13. Statistical Claim & Credible Source Verification
  const statMatches = [...combinedText.matchAll(/\b(\d+(?:\.\d+)?%|\d+(?:\.\d+)?x)\b/gi)]
    .map((m) => m[1])
    .filter((val) => val !== '100%' && val !== '0%');
  const sourcesCount = Array.isArray(article.sources) ? article.sources.length : 0;
  if (statMatches.length > 0 && sourcesCount === 0) {
    issues.push({
      code: 'UNVERIFIED_STATISTICS',
      message: `Article includes quantitative claims (${statMatches.slice(0, 4).join(', ')}) without any verified citations in sources[]`,
    });
  }

  // 14. Image and Licensing check
  if (!article.image || !article.image.startsWith('http')) {
    issues.push({ code: 'IMAGE_MISSING', message: 'Featured image URL is missing or invalid' });
  } else {
    const licenceCheck = validateImageLicence({
      source: article.imageSource,
      licenceUrl: article.imageLicenceUrl,
      imageUrl: article.image,
      photographer: article.imagePhotographer,
    });
    if (!licenceCheck.valid) {
      issues.push({ code: 'IMAGE_LICENCE_INVALID', message: licenceCheck.error });
    }
  }

  // 15. Alt text check
  if (!article.imageAlt || article.imageAlt.length < 10) {
    warnings.push({ code: 'IMAGE_ALT_SHORT', message: 'Featured image alt text is missing or too short' });
  }

  // 16. Author information check
  if (!article.author || !article.author.name) {
    issues.push({ code: 'AUTHOR_MISSING', message: 'Author information is incomplete' });
  }

  // 17. AI Cliche / Quality filter
  const bannedPhrases = [
    "in today's fast-paced digital world",
    'delve into',
    'tapestry of',
    'in conclusion, in today',
    'testament to',
  ];
  for (const phrase of bannedPhrases) {
    if (new RegExp(phrase, 'i').test(combinedText)) {
      warnings.push({ code: 'AI_CLICHE_DETECTED', message: `Detected generic AI phrasing: "${phrase}"` });
    }
  }

  const passed = issues.length === 0;
  return {
    status: passed ? 'APPROVED' : (wordCount >= 1000 && issues.length <= 2 ? 'NEEDS_REVISION' : 'REJECTED'),
    passed,
    wordCount,
    internalLinkCount,
    statClaimsCount: statMatches.length,
    sourcesCount,
    issues,
    warnings,
  };
}
