/**
 * adaptive-editorial.mjs
 * AI Editorial Director & Adaptive Block-Based Content Generator for Klyro Works
 *
 * Implements 10-question Editorial Blueprint planning + flexible ordered blocks[]
 * generation without forcing fixed templates or fabricated statistics.
 */

import { callGemini } from './gemini-generator.mjs';
import { selectImageForTopic } from './media-licensing.mjs';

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

RECENT ARTICLE BLUEPRINTS (avoid repeating identical patterns unnecessarily):
${recentSummary}

STEP 1 — EDITORIAL DIRECTOR EVALUATION (output in "editorialBlueprint"):
Evaluate these 10 questions honestly before writing:
1. What is the subject?
2. What is the primary search intent?
3. Who is the intended reader?
4. What information does the reader actually need?
5. What is the most logical way to explain the subject?
6. Would a table improve understanding?
7. Would an image or diagram explain something better than text?
8. Would an infographic communicate complex information more effectively?
9. Are practical examples, code snippets, calculations, or checklists necessary?
10. Would a CTA be contextually appropriate?

Based on those answers, decide:
- "showFeaturedImage": boolean (true if a cover photo adds editorial/visual value; false if a pure text/diagram-first layout is stronger).
- "showRelatedHub": boolean (true if pointing to connected services/guides helps; false if the article stands better on its own).
- "componentsSelected": array of { "component": string, "reason": string } explaining why each included component was chosen.
- "componentsExcluded": array of { "component": string, "reason": string } explaining why excluded components (e.g., FAQs, table, chart, infographic, CTA, inline image, code) were deliberately left out.

STEP 2 — ADAPTIVE CONTENT COMPONENTS ("blocks" array):
Build an ordered "blocks" array using ONLY the components that add genuine informational value:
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
- { "type": "quote", "text": "Real principle or verified public statement (never invent fake quotes)", "attribution": "Named verified source" }
- { "type": "image", "alt": "Descriptive alt text", "caption": "Editorial caption explaining what the visual shows" }
- { "type": "callout", "title": "Key Consideration", "text": "Highlighted explanation" }
- { "type": "cta", "badge": "OPTIONAL", "title": "Contextual CTA", "description": "Relevant next step", "buttonText": "Schedule Consultation", "buttonHref": "/contact" }

OPTIONAL TOP-LEVEL SECTIONS (include ONLY if genuinely useful for this specific topic):
- "conclusion": { "title": "...", "paragraphs": ["..."], "takeaway": "..." } OR simply end with a closing heading/paragraph inside "blocks" and omit "conclusion".
- "faqs": [{ "question": "...", "answer": "..." }] — OMIT "faqs" by default. Only include FAQs if genuinely non-obvious follow-up questions remain outside the main narrative.
- "sources": [{ "label": "Credible Source Name", "url": "https://..." }] — REQUIRED if any precise statistics, benchmarks, or chart data are used.

STRICT FACTUAL, FINANCIAL & SEO RULES:
1. NEVER invent statistics, percentages, ROI lifts, case studies, customer results, or fake quotations.
2. NEVER use unsupported absolute guarantees (e.g. "guarantees 100% SEO equity", "eliminates 99% of attacks", "guaranteed sub-second", "nearly 80% fail"). Qualify engineering trade-offs honestly.
3. For ROI, financial, or unit-economics topics: include explicitly labelled **illustrative assumptions** (investment, conversion rate, lead value, CAC, payback period, scenario comparisons) and explicitly note they are illustrative models—never actual client results.
4. For image captions: NEVER start numbering at arbitrary numbers like "Figure 4.1". Use clean descriptive captions (or sequential "Figure 1", "Figure 2" only if multiple numbered figures exist).
5. Any chart or percentage claim MUST come from a real, verifiable standard or published benchmark with its exact source identified in "sources" (and on the chart's "source" field).
6. Target ~1,200–1,800 words of substantive, non-repetitive content.
7. Embed at least 2 natural internal links using ONLY verified site routes:
   "${topicSpec.internalLinkTarget}", "/contact", "/our-work", "/services", "/blogs", "/industries/real-estate", "/industries/dental-clinics", "/industries/ecommerce", "/industries/professional-services".
8. Compute realistic "readTime" (e.g. "7 min read").

Return ONLY raw valid JSON:
{
  "slug": "${topicSpec.slug}",
  "category": "UPPERCASE CATEGORY",
  "title": "${topicSpec.title}",
  "intro": "140-180 character meta description aligned with search intent.",
  "readTime": "8 min read",
  "visual": "${defaultVisual}",
  "primaryKeyword": "${topicSpec.primaryKeyword}",
  "secondaryKeywords": ${JSON.stringify(topicSpec.secondaryKeywords)},
  "searchIntent": "${topicSpec.searchIntent}",
  "showFeaturedImage": true,
  "showRelatedHub": true,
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

  return parsed;
}
