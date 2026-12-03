/**
 * gemini-generator.mjs
 * Google Gemini Content Generation Engine for Klyro Works
 */

import { selectImageForTopic } from './media-licensing.mjs';

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
];

const VISUAL_BY_SERVICE = {
  'web-development': 'web',
  'seo-services': 'seo',
  'digital-marketing': 'marketing',
  'ai-automation': 'ai',
  'ui-ux-design': 'design',
  'branding-creative': 'branding',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call Gemini API with automatic model fallback and rate-limit retry
 */
export async function callGemini(prompt, apiKey) {
  let lastError = null;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              topP: 0.9,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json',
            },
          }),
        });

        if ((response.status === 429 || response.status === 503) && attempt === 1) {
          console.warn(`[gemini-generator] Temporary ${response.status} on ${model}. Waiting 8s before retry...`);
          await sleep(8000);
          continue;
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Gemini API HTTP ${response.status} (${model}): ${errorText}`);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          throw new Error(`Empty response from Gemini API model ${model}`);
        }

        return text;
      } catch (err) {
        console.warn(`[gemini-generator] Model ${model} (attempt ${attempt}) failed: ${err.message}`);
        lastError = err;
        break;
      }
    }
  }

  throw new Error(`All Gemini models failed. Last error: ${lastError?.message}`);
}

/**
 * Generate full 1,200 - 1,800 word SEO article with adaptive editorial formatting
 */
export async function generateArticleContent(topicSpec, apiKey) {
  const verifiedImage = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
  const defaultVisual = VISUAL_BY_SERVICE[topicSpec.serviceId] || 'web';

  const prompt = `
You are an experienced Content Strategist and Senior Editorial Director at Klyro Works (https://klyroworks.com/), a digital agency specializing in Web Development, SEO, Digital Marketing, AI Automation, UI/UX Design, and Branding.

Write a deeply informative, original, practical article for this topic:

TOPIC SPECIFICATION:
- Title: "${topicSpec.title}"
- Suggested Slug: "${topicSpec.slug}"
- Target Service: "${topicSpec.serviceId}" (Internal link: "${topicSpec.internalLinkTarget}")
- Target Industry: "${topicSpec.industry}"
- Target Market: "${topicSpec.market}"
- Editorial Angle / Format: "${topicSpec.format}"
- Primary Keyword: "${topicSpec.primaryKeyword}"
- Secondary Keywords: ${JSON.stringify(topicSpec.secondaryKeywords)}
- Search Intent: "${topicSpec.searchIntent}"

CORE EDITORIAL PHILOSOPHY (CRITICAL):
1. THE CONTENT DETERMINES THE FORMAT — NEVER THE OTHER WAY AROUND:
   - Do NOT force every article or every section into the same cookie-cutter layout.
   - Choose between 3 and 6 sections depending on how the subject naturally unfolds.
   - Vary paragraph counts and structure per section like a human editor. Some sections work best as pure, authoritative prose; others benefit from a concise checklist, numbered tutorial steps, a comparison table, an architecture infographic, or a mid-article visual.
   - ONLY include optional elements ("bullets", "steps", "table", "infographic", "includeMidImage", "callout", "cta") when they genuinely clarify the idea for the reader. Never pad an article with a table or bullet list just to fill a template.
   - Include at most ONE natural "cta" card inside the section where it feels most relevant—never spammy.
   - Optionally set "includeMidImage": true (with "midImageAlt" and "midImageCaption") on at most ONE section if a second editorial visual genuinely helps break up a long guide.

2. STRICT CREDIBILITY & ZERO FABRICATED STATISTICS:
   - NEVER invent percentages, conversion lift numbers, ROI multipliers, or fake "studies show" figures.
   - If you cite a precise statistic, threshold, or performance benchmark (e.g., Core Web Vitals LCP <= 2.5s, INP <= 200ms, CLS <= 0.1, or WCAG 2.2 AA 4.5:1 contrast), it MUST be a real, verifiable standard or published benchmark, and you MUST attribute it clearly in prose AND list the credible primary source in "sources" (e.g. Google Search Central, W3C WCAG 2.2, NIST, HTTP Archive, Think with Google, Baymard Institute).
   - When exact verified numbers are not needed, explain the real-world cause-and-effect mechanism clearly without making up impressive-sounding percentages.

3. SUBSTANCE & DEPTH:
   - Total substantive words across intro, sections, conclusion, and FAQs MUST be between 1,250 and 1,800 words. Zero fluff, zero AI cliches ("In today's fast-paced digital world", "delve into", "tapestry of", "testament to").
   - Embed at least 3 natural markdown links using ONLY these verified site paths:
     - "${topicSpec.internalLinkTarget}"
     - "/contact"
     - "/our-work"
     - "/services"
     - "/blogs"
   - Include a thoughtful "conclusion" (with 1-2 paragraphs + natural /contact CTA + "takeaway") and 3 to 6 genuinely helpful "faqs".

OUTPUT SCHEMA:
Return ONLY raw valid JSON. Omit any optional field on a section if that section does not need it:
{
  "slug": "${topicSpec.slug}",
  "category": "UPPERCASE CATEGORY (e.g. WEBSITE STRATEGY, TECHNICAL SEO, AI AUTOMATION, PERFORMANCE MARKETING, UI/UX DESIGN, BRAND STRATEGY)",
  "title": "${topicSpec.title}",
  "intro": "140-180 character meta summary with primary keyword.",
  "visual": "${defaultVisual}",
  "primaryKeyword": "${topicSpec.primaryKeyword}",
  "secondaryKeywords": ${JSON.stringify(topicSpec.secondaryKeywords)},
  "searchIntent": "${topicSpec.searchIntent}",
  "targetMarket": "${topicSpec.market}",
  "targetIndustry": "${topicSpec.industry}",
  "sections": [
    {
      "title": "Section H2 Heading",
      "paragraphs": ["Authoritative prose..."],
      "includeMidImage": false,
      "midImageAlt": "Optional descriptive alt text if includeMidImage is true",
      "midImageCaption": "Optional concise caption",
      "bullets": ["Optional concise bullet points ONLY if needed"],
      "steps": [{ "title": "Step title", "detail": "Step explanation (use ONLY for sequential how-to/tutorials)" }],
      "infographic": {
        "eyebrow": "WORKFLOW / ARCHITECTURE",
        "title": "Infographic title (use ONLY when a visual flow/architecture diagram clarifies the concept)",
        "subtitle": "One-sentence summary",
        "nodes": [
          { "stage": "Stage 01", "title": "Node title", "detail": "Concise explanation" }
        ]
      },
      "table": {
        "headers": ["Col 1", "Col 2"],
        "rows": [["Val 1", "Val 2"]]
      },
      "cta": {
        "badge": "OPTIONAL CTA BADGE",
        "title": "Short CTA Headline",
        "description": "One-sentence value proposition.",
        "buttonText": "Schedule Free Consultation",
        "buttonHref": "/contact"
      },
      "callout": "Optional strategic takeaway ONLY when a key insight deserves emphasis."
    }
  ],
  "conclusion": {
    "title": "Conclusion Heading",
    "paragraphs": ["Summary paragraph...", "Next step paragraph with [Schedule a consultation](/contact)..."],
    "takeaway": "One-sentence executive takeaway."
  },
  "faqs": [
    { "question": "Question 1?", "answer": "Detailed answer 1." },
    { "question": "Question 2?", "answer": "Detailed answer 2." },
    { "question": "Question 3?", "answer": "Detailed answer 3." }
  ],
  "sources": [
    { "label": "Official Standard or Credible Source Name (e.g. Google Search Central: Core Web Vitals)", "url": "https://developers.google.com/search/docs/appearance/core-web-vitals" }
  ]
}
`;

  const rawJson = await callGemini(prompt, apiKey);
  const cleanJson = rawJson.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(cleanJson);
  } catch (err) {
    throw new Error(`Failed to parse Gemini JSON output: ${err.message}\nRaw output sample: ${cleanJson.slice(0, 300)}`);
  }

  // Attach verified mid-article image if Gemini requested one on a section
  if (Array.isArray(parsed.sections)) {
    let midAttached = false;
    for (const s of parsed.sections) {
      if (!midAttached && s.includeMidImage) {
        const midImg = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
        if (midImg.imageUrl && midImg.imageUrl !== verifiedImage.imageUrl) {
          s.image = {
            src: midImg.imageUrl,
            alt: s.midImageAlt || s.title,
            caption: s.midImageCaption || midImg.credit,
          };
          midAttached = true;
        }
      }
      delete s.includeMidImage;
      delete s.midImageAlt;
      delete s.midImageCaption;
    }
  }

  // Attach verified cover media licence and metadata
  parsed.slug = parsed.slug || topicSpec.slug;
  parsed.title = parsed.title || topicSpec.title;
  parsed.visual = parsed.visual || defaultVisual;
  parsed.image = verifiedImage.imageUrl;
  parsed.imageAlt = `${parsed.title} - ${topicSpec.primaryKeyword}`;
  parsed.imageCredit = verifiedImage.credit;
  parsed.imageSource = verifiedImage.source;
  parsed.imageLicenceUrl = verifiedImage.licenceUrl;
  parsed.imagePhotographer = verifiedImage.photographer;
  parsed.publishedAt = new Date().toISOString().split('T')[0];
  parsed.author = {
    name: 'Klyro Works Strategy',
    role: 'Technical SEO & Engineering Group',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  };

  return parsed;
}
