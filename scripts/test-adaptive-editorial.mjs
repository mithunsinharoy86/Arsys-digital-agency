/**
 * test-adaptive-editorial.mjs
 * Non-destructive 3-Sample Adaptive Editorial Test Runner
 *
 * Generates 3 genuinely different sample articles into reports/ without touching
 * apps/web/src/data/site.ts, topic-history.json, or production publishing.
 *
 * Usage:
 *   node scripts/test-adaptive-editorial.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { generateAdaptiveArticle } from './lib/adaptive-editorial.mjs';
import { validateAdaptiveArticle } from './lib/adaptive-qc.mjs';

const REPORTS_DIR = path.resolve('reports');

const TEST_TOPICS = [
  {
    serviceId: 'digital-marketing',
    industry: 'Ecommerce',
    market: 'US',
    format: 'Technical Tutorial',
    title: 'Implementing Server-Side Conversion Tracking with GTM and GA4 Enhanced Conversions',
    slug: 'sample-server-side-gtm-ga4-enhanced-conversions',
    primaryKeyword: 'server-side GTM GA4 enhanced conversions',
    secondaryKeywords: ['first-party conversion tracking', 'server-side tagging', 'GA4 measurement protocol', 'cookie deprecation tracking'],
    searchIntent: 'Technical Implementation / How-To',
    internalLinkTarget: '/services/digital-marketing',
  },
  {
    serviceId: 'web-development',
    industry: 'Professional and B2B Services',
    market: 'UK',
    format: 'Business Strategy Analysis',
    title: 'Why Enterprise B2B Website Redesigns Miss Revenue Targets (And How to Scope for Pipeline ROI)',
    slug: 'sample-b2b-redesign-pipeline-roi-analysis',
    primaryKeyword: 'B2B website redesign pipeline ROI',
    secondaryKeywords: ['enterprise web strategy', 'buyer journey architecture', 'redesign scope governance', 'conversion bottleneck'],
    searchIntent: 'Strategic Business Analysis',
    internalLinkTarget: '/services/website-development',
  },
  {
    serviceId: 'seo-services',
    industry: 'Real Estate',
    market: 'US',
    format: 'Comparison & Evaluation',
    title: 'IDX Subdomain vs. Native API Ingestion: Evaluating Real Estate SEO Architecture',
    slug: 'sample-idx-subdomain-vs-native-api-seo',
    primaryKeyword: 'real estate IDX SEO architecture',
    secondaryKeywords: ['RESO Web API SEO', 'IDX iframe vs native listings', 'crawlable property pages', 'MLS duplicate content'],
    searchIntent: 'Commercial Investigation / Comparison',
    internalLinkTarget: '/services/seo',
  },
];

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('ERROR: GEMINI_API_KEY is required to run the live 3-sample generation test.');
    console.error('Set $env:GEMINI_API_KEY="your-key" and re-run: node scripts/test-adaptive-editorial.mjs');
    process.exit(1);
  }

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const recentBlueprints = [];
  const sampleReports = [];

  for (let i = 0; i < TEST_TOPICS.length; i++) {
    const topic = TEST_TOPICS[i];
    console.log(`\n[test] (${i + 1}/3) Generating ${topic.format}: "${topic.title}"...`);

    const article = await generateAdaptiveArticle(topic, apiKey, recentBlueprints);
    const qc = validateAdaptiveArticle(article, [], []);

    recentBlueprints.push({
      editorialFormat: article.editorialBlueprint?.editorialFormat || topic.format,
      componentsUsed: qc.fingerprint.uniqueComponents,
    });

    console.log(`  -> QC Status: ${qc.status} | Words: ${qc.wordCount} | Internal Links: ${qc.internalLinkCount}`);
    console.log(`  -> Block Sequence: ${qc.fingerprint.sequence.join(' -> ')}`);
    if (qc.issues.length > 0) {
      console.warn('  -> QC Issues:', qc.issues.map((iss) => `${iss.code}: ${iss.message}`).join('; '));
    }

    sampleReports.push({
      formatRequested: topic.format,
      editorialBlueprint: article.editorialBlueprint,
      componentsSelected: article.editorialBlueprint?.componentsSelected || [],
      componentsExcluded: article.editorialBlueprint?.componentsExcluded || [],
      seoValidation: {
        title: article.title,
        slug: article.slug,
        metaDescriptionLength: (article.intro || '').length,
        primaryKeyword: article.primaryKeyword,
        internalLinkCount: qc.internalLinkCount,
        hasOgImage: Boolean(article.image),
      },
      qualityControlReport: qc,
      article,
    });
  }

  // Structural comparison across the 3 samples
  const comparison = sampleReports.map((s) => ({
    title: s.article.title,
    format: s.formatRequested,
    wordCount: s.qualityControlReport.wordCount,
    showFeaturedImage: s.article.showFeaturedImage !== false,
    showRelatedHub: s.article.showRelatedHub !== false,
    hasFaqs: Boolean(s.article.faqs?.length),
    hasConclusionObject: Boolean(s.article.conclusion),
    uniqueComponents: s.qualityControlReport.fingerprint.uniqueComponents,
    blockSequence: s.qualityControlReport.fingerprint.sequence,
  }));

  const outPath = path.join(REPORTS_DIR, `adaptive-editorial-3-samples-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(outPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    note: 'Non-destructive test output. Zero production files or published blogs were modified.',
    structuralComparison: comparison,
    samples: sampleReports,
  }, null, 2), 'utf8');

  console.log(`\n✓ Saved complete 3-sample report to: ${outPath}`);
}

main().catch((err) => {
  console.error('[test] Fatal error:', err);
  process.exit(1);
});
