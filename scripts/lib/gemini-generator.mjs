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
              temperature: 0.65,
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
 * Generate full 1,200 - 1,800 word SEO article in exact site.ts structured schema
 */
export async function generateArticleContent(topicSpec, apiKey) {
  const verifiedImage = selectImageForTopic(topicSpec.serviceId, topicSpec.industry);
  const defaultVisual = VISUAL_BY_SERVICE[topicSpec.serviceId] || 'web';

  const prompt = `
You are a Principal Technical SEO Strategist and Senior Content Architect for Klyro Works (https://klyroworks.com/), a digital agency specializing in Web Development, SEO, Digital Marketing, AI Automation, UI/UX Design, and Branding.

Write a complete, highly practical, in-depth, original article based on the following topic specification:

TOPIC SPECIFICATION:
- Title: "${topicSpec.title}"
- Suggested Slug: "${topicSpec.slug}"
- Target Service: "${topicSpec.serviceId}" (Internal link: "${topicSpec.internalLinkTarget}")
- Target Industry: "${topicSpec.industry}"
- Target Market: "${topicSpec.market}"
- Content Format: "${topicSpec.format}"
- Primary Keyword: "${topicSpec.primaryKeyword}"
- Secondary Keywords: ${JSON.stringify(topicSpec.secondaryKeywords)}
- Search Intent: "${topicSpec.searchIntent}"

STRICT CONTENT & SEO RULES:
1. WORD COUNT: Total substantive words across intro, sections (paragraphs, bullets, table, callouts), conclusion, and FAQs MUST be between 1,250 and 1,800 words. Write detailed, non-repetitive, actionable paragraphs (3-5 detailed paragraphs per section across 4-5 sections).
2. STRUCTURE:
   - "intro": Compelling 140-180 character summary/meta description containing the primary keyword.
   - "sections": 4 to 5 rich sections. Every section MUST have "title" and "paragraphs" (array of 3-4 detailed strings). Include "bullets" (4 items) on at least 3 sections, a "table" (with "headers" and "rows") on at least 1 section, a "cta" card on section 2 or 3 pointing to "/contact" or "${topicSpec.internalLinkTarget}", and a "callout" on at least 1 section.
   - "conclusion": Object with "title", "paragraphs" (2 strings, including a natural CTA link to /contact), and "takeaway" (1 concise summary sentence).
   - "faqs": 4 to 6 relevant FAQs, each with "question" and "answer" (detailed 2-3 sentence answer).
3. INTERNAL LINKS (CRITICAL):
   - Embed natural markdown links inside paragraphs using ONLY these verified site paths:
     - "${topicSpec.internalLinkTarget}"
     - "/contact"
     - "/our-work"
     - "/services"
     - "/blogs"
   - Include at least 3 internal links naturally across paragraphs/conclusion. NEVER invent URLs like /case-studies or /blog.
4. EXTERNAL CITATIONS:
   - Reference real industry standards (e.g., Google Search Central, W3C, WebAIM, NIST) by name without inventing fake URLs or fabricated statistics.
5. TONE:
   - Professional, authoritative, human-written. Avoid AI cliches ("In today's fast-paced digital world", "delve into", "tapestry of", "testament to").

OUTPUT SCHEMA:
Return ONLY raw valid JSON matching this exact structure:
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
      "paragraphs": ["Detailed paragraph 1...", "Detailed paragraph 2...", "Detailed paragraph 3..."],
      "bullets": ["Point 1: Explanation", "Point 2: Explanation", "Point 3: Explanation", "Point 4: Explanation"],
      "table": {
        "headers": ["Column 1", "Column 2", "Column 3"],
        "rows": [["Row 1 Col 1", "Row 1 Col 2", "Row 1 Col 3"], ["Row 2 Col 1", "Row 2 Col 2", "Row 2 Col 3"]]
      },
      "cta": {
        "badge": "FREE ARCHITECTURE AUDIT",
        "title": "Short CTA Headline",
        "description": "One-sentence CTA value proposition.",
        "buttonText": "Schedule Free Consultation",
        "buttonHref": "/contact"
      },
      "callout": "Concise strategic framework takeaway."
    }
  ],
  "conclusion": {
    "title": "Conclusion Heading",
    "paragraphs": ["Summary paragraph 1...", "Next step paragraph with [Schedule a consultation](/contact)..."],
    "takeaway": "One-sentence executive takeaway."
  },
  "faqs": [
    { "question": "Question 1?", "answer": "Detailed answer 1." },
    { "question": "Question 2?", "answer": "Detailed answer 2." },
    { "question": "Question 3?", "answer": "Detailed answer 3." },
    { "question": "Question 4?", "answer": "Detailed answer 4." }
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

  // Attach verified media licence and metadata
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
