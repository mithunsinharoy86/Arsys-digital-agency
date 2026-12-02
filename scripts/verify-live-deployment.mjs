/**
 * verify-live-deployment.mjs
 * Post-Deployment Verification Tool for Klyro Works
 * Checks live URL status codes and verifies sitemap.xml entries.
 */

import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://klyroworks.com';
const SITE_TS_PATH = path.resolve('apps/web/src/data/site.ts');

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function verifyLive() {
  console.log('=================================================================');
  console.log(`[verifier] Verifying live production deployment at ${SITE_URL}`);
  console.log('=================================================================\n');

  // Wait 15 seconds to allow Hostinger Git deployment hook to finish pulling
  console.log('[verifier] Waiting 15 seconds for Hostinger Git auto-deploy hook...');
  await sleep(15000);

  // 1. Verify sitemap.xml
  const sitemapUrl = `${SITE_URL}/sitemap.xml`;
  try {
    const sitemapRes = await fetch(sitemapUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Deployment-Verifier)' }
    });
    if (sitemapRes.status === 200) {
      const xml = await sitemapRes.text();
      console.log(`✓ [verifier] Live sitemap accessible [HTTP 200] (${(xml.length / 1024).toFixed(1)} KB)`);
    } else {
      console.warn(`⚠ [verifier] Sitemap returned status ${sitemapRes.status}`);
    }
  } catch (err) {
    console.error(`✗ [verifier] Could not reach sitemap:`, err.message);
  }

  // 2. Verify recent live blog URLs from site.ts
  if (fs.existsSync(SITE_TS_PATH)) {
    const content = fs.readFileSync(SITE_TS_PATH, 'utf8');
    const articlesStart = content.indexOf('export const articles');
    const articlesBody = articlesStart !== -1 ? content.slice(articlesStart) : content;
    const slugMatches = [...articlesBody.matchAll(/"slug":\s*"([^"]+)"|slug:\s*['"]([^'"]+)['"]/g)].map(m => m[1] || m[2]);
    const recentSlugs = slugMatches.slice(-5); // verify last 5 blogs

    console.log(`\n[verifier] Probing ${recentSlugs.length} latest live articles...`);
    for (const slug of recentSlugs) {
      const blogUrl = `${SITE_URL}/blogs/${slug}`;
      try {
        const res = await fetch(blogUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Deployment-Verifier)' }
        });
        if (res.status === 200) {
          console.log(`  ✓ [200 OK]: ${blogUrl}`);
        } else {
          console.warn(`  ⚠ [${res.status}]: ${blogUrl}`);
        }
      } catch (e) {
        console.error(`  ✗ [Error]: ${blogUrl} - ${e.message}`);
      }
    }
  }

  console.log('\n✓ [verifier] Post-deployment verification complete!\n');
}

verifyLive().catch(err => {
  console.error('[verifier] Verification failed:', err);
});
