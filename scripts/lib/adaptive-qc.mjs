/**
 * adaptive-qc.mjs
 * Substantive Quality Control & Editorial Integrity Validator for Adaptive Articles
 *
 * Enforces:
 * - Substantive depth, search-intent alignment, SEO metadata, valid internal links
 * - Factual & statistical citation integrity (no unverified percentages or unsourced charts)
 * - Meaningful infographics & licensed visuals
 * - Editorial blueprint transparency (selected & excluded components)
 *
 * Deliberately DOES NOT enforce fixed templates (FAQs, CTAs, conclusions, tables, bullets are optional).
 */

import { VERIFIED_INTERNAL_ROUTES, getWordCount } from './quality-control.mjs';
import { validateImageLicence } from './media-licensing.mjs';

/**
 * Flatten adaptive blocks[] + optional sections/conclusion/faqs into plain text
 */
export function extractAdaptiveText(article) {
  const parts = [];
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
          if (typeof item === 'string') parts.push(item);
          else if (item) {
            if (item.title) parts.push(item.title);
            if (item.detail) parts.push(item.detail);
          }
        }
      }
      if (Array.isArray(b.headers)) parts.push(...b.headers);
      if (Array.isArray(b.rows)) {
        for (const row of b.rows) {
          if (Array.isArray(row)) parts.push(...row);
        }
      }
      if (Array.isArray(b.nodes)) {
        for (const n of b.nodes) {
          if (n.title) parts.push(n.title);
          if (n.detail) parts.push(n.detail);
        }
      }
      if (Array.isArray(b.data)) {
        for (const d of b.data) {
          if (d.label) parts.push(d.label);
        }
      }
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
 * Extract structural fingerprint of an adaptive article
 */
export function getStructuralFingerprint(article) {
  const blocks = Array.isArray(article.blocks) ? article.blocks : [];
  const blockTypes = blocks.map((b) => b.type).filter(Boolean);
  const uniqueComponents = [...new Set(blockTypes)];
  if (Array.isArray(article.faqs) && article.faqs.length > 0) uniqueComponents.push('faqs');
  if (article.conclusion) uniqueComponents.push('conclusion');
  if (Array.isArray(article.sources) && article.sources.length > 0) uniqueComponents.push('sources');

  return {
    blockCount: blocks.length,
    headingCount: blockTypes.filter((t) => t === 'heading').length,
    subheadingCount: blockTypes.filter((t) => t === 'subheading').length,
    sequence: blockTypes,
    uniqueComponents,
    hasFeaturedImage: article.showFeaturedImage !== false,
    hasRelatedHub: article.showRelatedHub !== false,
  };
}

/**
 * Validate an adaptive article without enforcing rigid templates
 */
export function validateAdaptiveArticle(article, existingArticles = [], topicHistory = []) {
  const issues = [];
  const warnings = [];
  const combinedText = extractAdaptiveText(article);
  const blocks = Array.isArray(article.blocks) ? article.blocks : [];
  const fingerprint = getStructuralFingerprint(article);

  // 1. SEO Metadata & Uniqueness
  if (!article.title || article.title.trim().length < 25) {
    issues.push({ code: 'TITLE_INVALID', message: 'SEO title is missing or too short' });
  }
  if (!article.slug || !/^[a-z0-9-]+$/.test(article.slug)) {
    issues.push({ code: 'SLUG_INVALID', message: `Invalid slug "${article.slug}"` });
  }
  const metaDesc = article.intro || '';
  if (metaDesc.length < 80 || metaDesc.length > 260) {
    issues.push({ code: 'META_DESCRIPTION_LENGTH', message: `Meta description length (${metaDesc.length}) must be 80-260 chars` });
  }
  const slugLower = (article.slug || '').toLowerCase();
  if (
    existingArticles.some((a) => a.slug?.toLowerCase() === slugLower) ||
    topicHistory.some((t) => t.slug?.toLowerCase() === slugLower)
  ) {
    issues.push({ code: 'DUPLICATE_SLUG', message: `Slug "${article.slug}" already exists` });
  }

  // 2. Substantive Word Depth & Logical Hierarchy
  const wordCount = getWordCount(combinedText);
  if (wordCount < 1000) {
    issues.push({ code: 'INSUFFICIENT_DEPTH', message: `Word count is ${wordCount}; substantive articles require at least 1,000 words` });
  } else if (wordCount < 1200) {
    warnings.push({ code: 'BELOW_TARGET_DEPTH', message: `Word count (${wordCount}) is slightly below 1,200-word target` });
  }

  if (fingerprint.headingCount < 2) {
    issues.push({ code: 'WEAK_HEADING_HIERARCHY', message: `Only ${fingerprint.headingCount} H2 headings found; at least 2 needed for scannability` });
  }

  // Check heading order (no subheading before first heading)
  const firstH2 = fingerprint.sequence.indexOf('heading');
  const firstH3 = fingerprint.sequence.indexOf('subheading');
  if (firstH3 !== -1 && (firstH2 === -1 || firstH3 < firstH2)) {
    issues.push({ code: 'BROKEN_HEADING_HIERARCHY', message: 'H3 subheading appears before any H2 heading' });
  }

  // 3. Internal Link Whitelisting
  const linkMatches = [...combinedText.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
  let internalLinkCount = 0;
  for (const match of linkMatches) {
    const url = match[2];
    if (url.startsWith('/')) {
      internalLinkCount++;
      const valid = VERIFIED_INTERNAL_ROUTES.includes(url) ||
        existingArticles.some((a) => `/blogs/${a.slug}` === url);
      if (!valid) {
        issues.push({ code: 'INVALID_INTERNAL_LINK', message: `Unverified internal link "${url}"` });
      }
    }
  }
  for (const b of blocks) {
    if (b.type === 'cta' && b.buttonHref?.startsWith('/')) {
      internalLinkCount++;
      if (!VERIFIED_INTERNAL_ROUTES.includes(b.buttonHref)) {
        issues.push({ code: 'INVALID_INTERNAL_LINK', message: `Unverified CTA link "${b.buttonHref}"` });
      }
    }
  }
  if (internalLinkCount < 2) {
    issues.push({ code: 'INSUFFICIENT_INTERNAL_LINKS', message: `Found ${internalLinkCount} internal links; minimum 2 required` });
  }

  // 4. Statistical, Guarantee & Chart Credibility Audit
  const statMatches = [...combinedText.matchAll(/\b(\d+(?:\.\d+)?%|\d+(?:\.\d+)?x\b)/gi)]
    .map((m) => m[1])
    .filter((val) => val !== '100%' && val !== '0%');
  const sourcesCount = Array.isArray(article.sources) ? article.sources.length : 0;
  if (statMatches.length > 0 && sourcesCount === 0) {
    issues.push({
      code: 'UNVERIFIED_STATISTICS',
      message: `Quantitative claims (${statMatches.slice(0, 4).join(', ')}) appear without credible sources[]`,
    });
  }

  // Block unsupported absolute guarantees
  const guaranteePatterns = [
    /guarantees?\s+(?:that\s+you\s+)?preserve\s+100%/i,
    /100%\s+(?:historical\s+)?seo\s+equity/i,
    /eliminat(?:e|ing)\s+99%/i,
    /guaranteed\s+sub-?second/i,
  ];
  for (const pat of guaranteePatterns) {
    if (pat.test(combinedText)) {
      issues.push({
        code: 'UNSUPPORTED_GUARANTEE',
        message: `Unsupported absolute technical guarantee matched: ${pat.source}`,
      });
    }
  }

  for (const b of blocks) {
    if (b.type === 'chart') {
      if (!b.source || b.source.trim().length < 4) {
        issues.push({ code: 'UNSOURCED_CHART', message: `Chart "${b.title}" is missing a verified source attribution` });
      }
      if (!Array.isArray(b.data) || b.data.length === 0) {
        issues.push({ code: 'EMPTY_CHART', message: `Chart "${b.title}" has no data points` });
      }
    }
    if (b.type === 'infographic') {
      if (!Array.isArray(b.nodes) || b.nodes.length < 2) {
        issues.push({ code: 'TRIVIAL_INFOGRAPHIC', message: `Infographic "${b.title}" must contain at least 2 meaningful nodes` });
      }
    }
  }

  // 5. Image & Copyright Licensing
  if (article.image) {
    const licenceCheck = validateImageLicence({
      source: article.imageSource,
      licenceUrl: article.imageLicenceUrl,
      imageUrl: article.image,
      photographer: article.imagePhotographer,
    });
    if (!licenceCheck.valid) {
      issues.push({ code: 'IMAGE_LICENCE_INVALID', message: licenceCheck.error });
    }
  } else {
    issues.push({ code: 'COVER_IMAGE_MISSING', message: 'Thumbnail/OG image metadata is required for /blogs listing and SEO tags' });
  }

  // 6. Editorial Blueprint Completeness
  const bp = article.editorialBlueprint;
  if (!bp || !Array.isArray(bp.componentsSelected) || !Array.isArray(bp.componentsExcluded)) {
    issues.push({ code: 'BLUEPRINT_INCOMPLETE', message: 'Editorial Director blueprint must document componentsSelected and componentsExcluded' });
  }

  // 7. AI Cliche Filter
  const bannedPhrases = [
    "in today's fast-paced digital world",
    'delve into',
    'tapestry of',
    'testament to',
  ];
  for (const phrase of bannedPhrases) {
    if (new RegExp(phrase, 'i').test(combinedText)) {
      warnings.push({ code: 'AI_CLICHE_DETECTED', message: `Generic AI phrasing detected: "${phrase}"` });
    }
  }

  const passed = issues.length === 0;
  return {
    status: passed ? 'APPROVED' : 'REJECTED',
    passed,
    wordCount,
    internalLinkCount,
    statClaimsCount: statMatches.length,
    sourcesCount,
    fingerprint,
    issues,
    warnings,
  };
}
