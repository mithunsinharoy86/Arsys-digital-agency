/**
 * test-adaptive-editorial.mjs
 * Non-destructive 3-Sample Adaptive Editorial Test Runner
 *
 * Generates 3 fresh, genuinely different sample articles into reports/ without touching
 * apps/web/src/data/site.ts, topic-history.json, or production publishing.
 *
 * Distinguishes Generation Status, Validation Status, and Editorial Approval Status.
 */

import fs from 'node:fs';
import path from 'node:path';
import { generateAdaptiveArticle, reviseAdaptiveArticle } from './lib/adaptive-editorial.mjs';
import { validateAdaptiveArticle } from './lib/adaptive-qc.mjs';

const REPORTS_DIR = path.resolve('reports');

const TEST_TOPICS = [
  {
    serviceId: 'ai-automation',
    industry: 'Professional and B2B Services',
    market: 'US',
    format: 'Technical Tutorial',
    title: 'Implementing Webhook Signature Verification and Idempotency Keys in Node.js Lead Pipelines',
    slug: 'sample-nodejs-webhook-hmac-idempotency',
    primaryKeyword: 'Node.js webhook HMAC signature verification idempotency',
    secondaryKeywords: ['crypto.timingSafeEqual', 'CRM webhook reliability', 'replay attack prevention', 'duplicate lead prevention'],
    searchIntent: 'Technical Implementation / Tutorial',
    internalLinkTarget: '/services/ai-automation',
  },
  {
    serviceId: 'digital-marketing',
    industry: 'Professional and B2B Services',
    market: 'UK',
    format: 'Business Strategy Analysis',
    title: 'Unit Economics of Paid Search vs. Organic Content for High-Ticket B2B Services',
    slug: 'sample-b2b-paid-search-vs-organic-unit-economics',
    primaryKeyword: 'B2B paid search vs organic unit economics',
    secondaryKeywords: ['pipeline value vs revenue', 'B2B CAC payback period', 'gross profit attribution', 'demand capture economics'],
    searchIntent: 'Strategic Business & Financial Analysis',
    internalLinkTarget: '/services/digital-marketing',
  },
  {
    serviceId: 'web-development',
    industry: 'Dental and Healthcare',
    market: 'US',
    format: 'Comparison & Evaluation',
    title: 'Monolithic CMS vs. Headless Architecture for Multi-Location Dental Practices',
    slug: 'sample-monolithic-cms-vs-headless-dental',
    primaryKeyword: 'monolithic CMS vs headless architecture dental',
    secondaryKeywords: ['multi-location clinic website', 'patient booking embed tradeoffs', 'CMS maintenance cost', 'local SEO architecture'],
    searchIntent: 'Commercial Investigation / Architecture Comparison',
    internalLinkTarget: '/services/website-development',
  },
];

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('ERROR: GEMINI_API_KEY is required to run the live 3-sample generation test.');
    process.exit(1);
  }

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const recentBlueprints = [];
  const sampleReports = [];

  for (let i = 0; i < TEST_TOPICS.length; i++) {
    const topic = TEST_TOPICS[i];
    console.log(`\n[test] (${i + 1}/3) Generating ${topic.format}: "${topic.title}"...`);

    try {
      let article = await generateAdaptiveArticle(topic, apiKey, recentBlueprints);
      let qc = validateAdaptiveArticle(article, [], [], { format: topic.format });

      if (qc.editorialApprovalStatus === 'REJECTED') {
        console.log(`  -> Initial QC REJECTED (${qc.issues.map((iss) => iss.code).join(', ')}). Running 1 targeted editorial revision...`);
        article = await reviseAdaptiveArticle(article, qc.issues, topic, apiKey);
        qc = validateAdaptiveArticle(article, [], [], { format: topic.format });
      }

      recentBlueprints.push({
        editorialFormat: article.editorialBlueprint?.editorialFormat || topic.format,
        componentsUsed: qc.fingerprint.uniqueComponents,
      });

      console.log(`  -> Generation: ${qc.generationStatus} | Validation: ${qc.validationStatus} | Approval: ${qc.editorialApprovalStatus}`);
      console.log(`  -> Words: ${qc.wordCount} (min ${qc.minDepthRequired}) | Read Time: ${qc.calculatedReadTime} | Links: ${qc.internalLinkCount}`);
      console.log(`  -> Block Sequence: ${qc.fingerprint.sequence.join(' -> ')}`);
      if (qc.issues.length > 0) {
        console.warn('  -> Rejection Reasons:', qc.issues.map((iss) => `${iss.code}: ${iss.message}`).join('; '));
      }

      sampleReports.push({
        formatRequested: topic.format,
        generationStatus: qc.generationStatus,
        validationStatus: qc.validationStatus,
        editorialApprovalStatus: qc.editorialApprovalStatus,
        wordCount: qc.wordCount,
        calculatedReadTime: qc.calculatedReadTime,
        editorialBlueprint: article.editorialBlueprint,
        componentsSelected: article.editorialBlueprint?.componentsSelected || [],
        componentsExcluded: article.editorialBlueprint?.componentsExcluded || [],
        sourceVerification: article.sources || [],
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
    } catch (err) {
      console.error(`  -> Generation FAILED:`, err.message);
      sampleReports.push({
        formatRequested: topic.format,
        generationStatus: 'FAILED',
        validationStatus: 'FAILED',
        editorialApprovalStatus: 'REJECTED',
        error: err.message,
      });
    }
  }

  const approvedCount = sampleReports.filter((s) => s.editorialApprovalStatus === 'APPROVED').length;
  const rejectedCount = sampleReports.length - approvedCount;

  const comparison = sampleReports.map((s) => ({
    title: s.article?.title || s.formatRequested,
    format: s.formatRequested,
    generationStatus: s.generationStatus,
    validationStatus: s.validationStatus,
    editorialApprovalStatus: s.editorialApprovalStatus,
    wordCount: s.wordCount || 0,
    calculatedReadTime: s.calculatedReadTime || 'N/A',
    showFeaturedImage: s.article ? s.article.showFeaturedImage !== false : false,
    showRelatedHub: s.article ? s.article.showRelatedHub !== false : false,
    hasFaqs: Boolean(s.article?.faqs?.length),
    hasConclusionObject: Boolean(s.article?.conclusion),
    uniqueComponents: s.qualityControlReport?.fingerprint?.uniqueComponents || [],
    blockSequence: s.qualityControlReport?.fingerprint?.sequence || [],
    rejectionReasons: (s.qualityControlReport?.issues || []).map((iss) => `${iss.code}: ${iss.message}`),
  }));

  const outPath = path.join(REPORTS_DIR, `adaptive-editorial-3-samples-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(outPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    summary: { total: sampleReports.length, approvedCount, rejectedCount },
    note: 'Non-destructive test output. Zero production files or published blogs were modified.',
    structuralComparison: comparison,
    samples: sampleReports,
  }, null, 2), 'utf8');

  console.log(`\n=================================================================`);
  console.log(`[test] Summary: ${approvedCount}/${sampleReports.length} APPROVED | ${rejectedCount} REJECTED`);
  console.log(`✓ Saved full report to: ${outPath}`);
  console.log(`=================================================================\n`);

  if (approvedCount < sampleReports.length) {
    console.error(`ERROR: ${rejectedCount} sample article(s) were REJECTED by Quality Control. Failing test run so rejections are never treated as approved.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[test] Fatal error:', err);
  process.exit(1);
});
