/**
 * adaptive-editorial.mjs
 * AI Editorial Director & Adaptive Block-Based Content Generator for Klyro Works
 *
 * Implements 10-question Editorial Blueprint planning + flexible ordered blocks[]
 * generation without forcing fixed templates, static readTime, or self-citations.
 */

import { callGemini } from './gemini-generator.mjs';
import { selectImageForTopic } from './media-licensing.mjs';
import { getWordCount } from './quality-control.mjs';
import { extractAdaptiveText } from './adaptive-qc.mjs';

const VISUAL_BY_SERVICE = {
  'web-development': 'web',
  'seo-services': 'seo',
  'digital-marketing': 'marketing',
  'ai-automation': 'ai',
  'ui-ux-design': 'design',
  'branding-creative': 'branding',
};

/**
 * Generate an adaptive article with an explicit Editorial Director Blueprint
 * and ordered optional content blocks[].
 */
export async function generateAdaptiveArticle(topicSpec, apiKey, recentBlueprints = []) {
  const defaultVisual = VISUAL_BY_SERVICE[topicSpec.serviceId] || 'web';

  const recentSummary = recentBlueprints.length > 0
    ? recentBlueprints.slice(-5).map((b, i) => `  ${i + 1}. Format: ${b.editorialFormat} | Components: ${(b.componentsUsed || []).join(', ')}`).join('\n')
    : '  (None yet)';

  const prompt = `
You are a Senior Editorial Director, SEO Strategist, and Content Architect at Klyro Works (https://klyroworks.com/).

Your mission: Produce a genuinely distinct, deeply informative article where **the topic determines the structure, the reader determines the experience, and information quality determines which components are used**.

TOPIC SPECIFICATION:
- Title: "${topicSpec.title}"
- Slug: "${topicSpec.slug}"
- Target Service: "${topicSpec.serviceId}" (Internal link: "${topicSpec.internalLinkTarget}")
- Target Industry: "${topicSpec.industry}"
- Target Market: "${topicSpec.market}"
- Requested Editorial Angle: "${topicSpec.format}"
- Primary Keyword: "${topicSpec.primaryKeyword}"
- Secondary Keywords: ${JSON.stringify(topicSpec.secondaryKeywords)}
- Search Intent: "${topicSpec.searchIntent}"

RECENT ARTICLE BLUEPRINTS (make independent decisions; avoid repeating identical component stacks):
${recentSummary}

STEP 1 — EDITORIAL DIRECTOR EVALUATION (output in "editorialBlueprint"):
Evaluate these 10 questions honestly before writing:
1. What is the subject?
2. What is the primary search intent?
3. Who is the intended reader?
4. What information does the reader actually need?
5. What is the most logical way to explain the subject?
6. Would a table improve understanding? (If prose is clearer, omit the table.)
7. Would an image or diagram explain something better than text?
8. Would an infographic communicate complex information more effectively? (Do NOT include an infographic just to look fancy.)
9. Are practical examples, code snippets, calculations, or checklists necessary?
10. Would a CTA or Related Hub be contextually appropriate, or should they be omitted?

Based on those answers, decide independently:
- "showFeaturedImage": boolean (choose true or false based on whether a cover photo genuinely adds value).
- "showRelatedHub": boolean (default false unless connecting to other service/blog hubs genuinely serves the reader's next step).
- "componentsSelected": array of { "component": string, "reason": string }.
- "componentsExcluded": array of { "component": string, "reason": string } (explicitly explain why excluded components—like FAQs, table, infographic, checklist, CTA, relatedHub, code, image—were left out).

STEP 2 — ADAPTIVE CONTENT COMPONENTS ("blocks" array):
- An article may use ONLY "heading", "subheading", and "paragraph" blocks if narrative prose is the clearest format.
- Do NOT cram infographics, tables, checklists, and CTAs into every article. Select ONLY the 1–3 supporting components (if any) that genuinely improve comprehension for THIS topic.
- Supported block types:
  - { "type": "heading", "text": "H2 heading" }
  - { "type": "subheading", "text": "H3 heading" }
  - { "type": "paragraph", "text": "Prose paragraph (supports markdown links [Anchor](/path))" }
  - { "type": "list", "ordered": false, "items": ["Item 1", "Item 2"] }
  - { "type": "checklist", "items": ["Actionable check 1", "Actionable check 2"] }
  - { "type": "steps", "items": [{ "title": "Step title", "detail": "Detailed instruction" }] }
  - { "type": "table", "headers": ["Col A", "Col B"], "rows": [["Val 1", "Val 2"]] }
  - { "type": "infographic", "eyebrow": "LABEL", "title": "Meaningful title", "subtitle": "Context", "nodes": [{ "stage": "01", "title": "Stage", "detail": "Real informational detail" }] }
  - { "type": "chart", "title": "Chart title", "subtitle": "Metric context", "data": [{ "label": "Item", "value": 75, "displayValue": "75%" }], "source": "Exact credible published source" }
  - { "type": "code", "language": "javascript", "filename": "optional-name.js", "code": "// real working example" }
  - { "type": "quote", "text": "Verified public statement or engineering principle", "attribution": "Named verified source" }
  - { "type": "image", "alt": "Descriptive alt text", "caption": "Editorial caption" }
  - { "type": "callout", "title": "Key Consideration", "text": "Highlighted explanation" }
  - { "type": "cta", "badge": "OPTIONAL", "title": "Contextual CTA", "description": "Relevant next step", "buttonText": "Schedule Consultation", "buttonHref": "/contact" }

OPTIONAL TOP-LEVEL SECTIONS:
- "conclusion": OMIT by default if ending with a closing heading/paragraph inside "blocks" flows more naturally.
- "faqs": OMIT by default. Only include FAQs if genuinely non-obvious follow-up questions remain outside the narrative.
- "sources": [{ "label": "Authoritative Source Name", "url": "https://..." }] — REQUIRED if any precise statistics, benchmarks, technical specs, or chart data are cited.

STRICT FACTUAL, TECHNICAL & CREDIBILITY RULES:
1. NEVER cite "klyroworks.com" or your own agency website as research evidence. Cite authoritative external documentation (e.g., developers.google.com, developer.mozilla.org, w3.org, nodejs.org, ietf.org, baymard.com) when making technical or empirical claims.
2. NEVER invent statistics, percentages, ROI lifts, case studies, customer results, or fake quotations.
3. NEVER use unsupported absolute guarantees (e.g., "guarantees 100% SEO equity", "eliminates 99% of attacks", "guaranteed sub-second", "always restores cookies").
4. Technical accuracy requirements:
   - Server-side GTM / first-party tagging does NOT automatically restore unrestricted cookie lifespans (Safari ITP / browser tracking prevention and user consent still govern cookie storage; server-set HTTP cookies require same-site first-party DNS setup). GA4 Enhanced Conversions requires normalizing and SHA-256 hashing user-provided data with valid consent.
   - Comparisons (e.g., CMS/IDX/architecture choices) must present legitimate trade-offs (cost, maintenance, team workflow, compliance, crawlability) rather than declaring a universal winner.
   - Financial/ROI analyses must explicitly distinguish **pipeline value**, **gross revenue**, **gross profit**, and **net ROI**, using clearly labelled illustrative assumptions.
5. For image captions: NEVER start numbering at arbitrary numbers like "Figure 4.1". Use clean descriptive captions.
6. Write thorough, substantive, non-padded explanations (target 1,050–1,600 words for tutorials/analyses; 950–1,400 words for focused comparisons) with zero filler.
7. Embed at least 2 natural internal links using ONLY verified site routes:
   "${topicSpec.internalLinkTarget}", "/contact", "/our-work", "/services", "/blogs", "/industries/real-estate", "/industries/dental-clinics", "/industries/ecommerce", "/industries/professional-services".

Return ONLY raw valid JSON (do NOT include a readTime field; it will be calculated deterministically from rendered word count):
{
  "slug": "${topicSpec.slug}",
  "category": "UPPERCASE CATEGORY",
  "title": "${topicSpec.title}",
  "intro": "140-180 character meta description aligned with search intent.",
  "visual": "${defaultVisual}",
  "primaryKeyword": "${topicSpec.primaryKeyword}",
  "secondaryKeywords": ${JSON.stringify(topicSpec.secondaryKeywords)},
  "searchIntent": "${topicSpec.searchIntent}",
  "showFeaturedImage": true,
  "showRelatedHub": false,
  "editorialBlueprint": {
    "editorialFormat": "${topicSpec.format}",
    "subject": "...",
    "primarySearchIntent": "...",
    "intendedReader": "...",
    "readerInformationNeeds": "...",
    "logicalFlowStrategy": "...",
    "visualDecision": "...",
    "componentsSelected": [{ "component": "...", "reason": "..." }],
    "componentsExcluded": [{ "component": "...", "reason": "..." }]
  },
  "blocks": [ ... ],
  "sources": [ ... ]
}
`;

  const rawJson = await callGemini(prompt, apiKey);
  const cleanJson = rawJson.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(cleanJson);
  } catch (err) {
    throw new Error(`Failed to parse adaptive Gemini JSON: ${err.message}\nSample: ${cleanJson.slice(0, 300)}`);
  }

  // Resolve verified copyright-free images for cover (metadata/listing) and any inline image blocks
  const coverMedia = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
  parsed.slug = parsed.slug || topicSpec.slug;
  parsed.title = parsed.title || topicSpec.title;
  parsed.visual = parsed.visual || defaultVisual;
  parsed.image = coverMedia.imageUrl;
  parsed.imageAlt = `${parsed.title} - ${topicSpec.primaryKeyword}`;
  parsed.imageCredit = coverMedia.credit;
  parsed.imageSource = coverMedia.source;
  parsed.imageLicenceUrl = coverMedia.licenceUrl;
  parsed.imagePhotographer = coverMedia.photographer;
  parsed.publishedAt = new Date().toISOString().split('T')[0];
  parsed.author = {
    name: 'Klyro Works Editorial Team',
    role: 'Strategy & Engineering Group',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  };

  if (Array.isArray(parsed.blocks)) {
    for (const block of parsed.blocks) {
      if (block && block.type === 'image' && !block.src) {
        const inlineMedia = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
        block.src = inlineMedia.imageUrl;
        block.caption = block.caption || inlineMedia.credit;
      }
    }
  }

  // Always compute readTime deterministically from actual rendered word count (220 WPM)
  delete parsed.readTime;
  const actualWords = getWordCount(extractAdaptiveText(parsed));
  const calculatedMinutes = Math.max(1, Math.round(actualWords / 220));
  parsed.calculatedWordCount = actualWords;
  parsed.calculatedReadTime = `${calculatedMinutes} min read`;

  return parsed;
}

/**
 * Targeted single-pass editorial revision when QC rejects a draft for specific issues
 * (e.g. missing 1 internal link or slightly below depth threshold).
 */
export async function reviseAdaptiveArticle(article, issues, topicSpec, apiKey) {
  const issueList = issues.map((i) => `- ${i.code}: ${i.message}`).join('\n');
  const prompt = `
You are a Senior Editorial Director revising your own draft after an independent Quality Control audit rejected it for specific issues.

QC REJECTION REASONS TO FIX:
${issueList}

REVISION RULES:
1. Fix ONLY the specific QC issues listed above. Preserve the article's editorial blueprint, tone, and structure.
2. If INSUFFICIENT_DEPTH: expand technical/strategic explanations with concrete operational details, edge cases, or troubleshooting—NEVER add fluff or filler.
3. If INSUFFICIENT_INTERNAL_LINKS: weave in natural markdown links using ONLY verified site paths:
   "${topicSpec.internalLinkTarget}", "/contact", "/our-work", "/services", "/blogs", "/industries/real-estate", "/industries/dental-clinics", "/industries/ecommerce", "/industries/professional-services".
4. Do NOT add FAQs, CTAs, or tables unless they were already in the draft.
5. Do NOT invent statistics or cite klyroworks.com as research evidence.
6. Return the complete updated JSON object (without readTime).

DRAFT JSON TO REVISE:
${JSON.stringify({
  slug: article.slug,
  category: article.category,
  title: article.title,
  intro: article.intro,
  visual: article.visual,
  primaryKeyword: article.primaryKeyword,
  secondaryKeywords: article.secondaryKeywords,
  searchIntent: article.searchIntent,
  showFeaturedImage: article.showFeaturedImage,
  showRelatedHub: article.showRelatedHub,
  editorialBlueprint: article.editorialBlueprint,
  blocks: article.blocks,
  conclusion: article.conclusion,
  faqs: article.faqs,
  sources: article.sources,
})}
`;

  const rawJson = await callGemini(prompt, apiKey);
  const cleanJson = rawJson.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  const revised = JSON.parse(cleanJson);

  // Preserve verified media & metadata
  revised.image = article.image;
  revised.imageAlt = article.imageAlt;
  revised.imageCredit = article.imageCredit;
  revised.imageSource = article.imageSource;
  revised.imageLicenceUrl = article.imageLicenceUrl;
  revised.imagePhotographer = article.imagePhotographer;
  revised.publishedAt = article.publishedAt;
  revised.author = article.author;

  if (Array.isArray(revised.blocks)) {
    for (const block of revised.blocks) {
      if (block && block.type === 'image' && !block.src) {
        const inlineMedia = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
        block.src = inlineMedia.imageUrl;
        block.caption = block.caption || inlineMedia.credit;
      }
    }
  }

  delete revised.readTime;
  const actualWords = getWordCount(extractAdaptiveText(revised));
  const calculatedMinutes = Math.max(1, Math.round(actualWords / 220));
  revised.calculatedWordCount = actualWords;
  revised.calculatedReadTime = `${calculatedMinutes} min read`;

  return revised;
}
