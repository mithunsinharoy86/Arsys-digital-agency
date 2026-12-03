/**
 * media-licensing.mjs
 * Image Source Validation & Licence Tracking for Klyro Works
 */

import fs from 'node:fs';
import path from 'node:path';

const MEDIA_REGISTRY_PATH = path.resolve('data/content-intelligence/media-registry.json');

/**
 * Load verified media registry (supports both array and { images: [] } formats)
 */
export function loadMediaRegistry() {
  if (fs.existsSync(MEDIA_REGISTRY_PATH)) {
    try {
      const data = fs.readFileSync(MEDIA_REGISTRY_PATH, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return { images: parsed };
      }
      return parsed;
    } catch (e) {
      console.warn(`[media-licensing] Error loading media registry: ${e.message}`);
    }
  }
  return { images: [] };
}

/**
 * Save media registry
 */
export function saveMediaRegistry(registry) {
  fs.writeFileSync(MEDIA_REGISTRY_PATH, JSON.stringify(registry, null, 2), 'utf-8');
}

/**
 * Validate that an image complies with licensing terms
 */
export function validateImageLicence(imageEntry) {
  const allowedSources = ['Unsplash', 'Pexels', 'Pixabay', 'Wikimedia Commons', 'Original'];
  if (!imageEntry.source || !allowedSources.includes(imageEntry.source)) {
    return { valid: false, error: `Invalid image source: ${imageEntry.source}. Allowed: ${allowedSources.join(', ')}` };
  }
  if (!imageEntry.licenceUrl || !imageEntry.licenceUrl.startsWith('http')) {
    return { valid: false, error: `Invalid licence URL: ${imageEntry.licenceUrl}` };
  }
  if (!imageEntry.imageUrl || !imageEntry.imageUrl.startsWith('http')) {
    return { valid: false, error: `Invalid image URL: ${imageEntry.imageUrl}` };
  }
  if (!imageEntry.photographer || imageEntry.photographer.trim().length === 0) {
    return { valid: false, error: 'Missing photographer credit/attribution' };
  }
  return { valid: true };
}

/**
 * Read image URLs already used in site.ts so we avoid repeating images across recent blogs
 */
function getRecentlyUsedImageUrls() {
  try {
    const siteTsPath = path.resolve('apps/web/src/data/site.ts');
    if (!fs.existsSync(siteTsPath)) return new Set();
    const content = fs.readFileSync(siteTsPath, 'utf-8');
    const articlesStart = content.indexOf('export const articles');
    const body = articlesStart !== -1 ? content.slice(articlesStart) : content;
    const used = new Set([...body.matchAll(/"image":\s*"([^"]+)"/g)].map((m) => m[1]));

    // Also include legacy visualMap URLs used by original 10 articles
    const visualUrls = {
      property: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fm=webp&fit=crop&w=1200&q=80',
      dental: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fm=webp&fit=crop&w=1200&q=80',
      team: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fm=webp&fit=crop&w=1200&q=80',
      seo: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fm=webp&fit=crop&w=1200&q=80',
      ai: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fm=webp&fit=crop&w=1200&q=80',
      web: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fm=webp&fit=crop&w=1200&q=80',
      marketing: 'https://images.unsplash.com/photo-1533750349088-cd871a92f312?auto=format&fm=webp&fit=crop&w=1200&q=80',
      ecommerce: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fm=webp&fit=crop&w=1200&q=80',
      design: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fm=webp&fit=crop&w=1200&q=80',
      branding: 'https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fm=webp&fit=crop&w=1200&q=80',
      healthcare: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fm=webp&fit=crop&w=1200&q=80',
    };
    for (const m of body.matchAll(/"visual":\s*"([^"]+)"/g)) {
      if (visualUrls[m[1]]) used.add(visualUrls[m[1]]);
    }
    return used;
  } catch {
    return new Set();
  }
}

/**
 * Select a verified royalty-free image matching the article's service and industry
 */
export function selectImageForTopic(serviceId, industry) {
  const registry = loadMediaRegistry();
  const images = registry.images || [];
  const usedUrls = getRecentlyUsedImageUrls();

  const normService = (serviceId || '').toLowerCase().replace(/-/g, ' ');
  const normIndustry = (industry || '').toLowerCase();
  const queryTerms = [
    ...normService.split(/\s+/),
    ...normIndustry.split(/\s+/),
  ].filter((t) => t.length > 2 && t !== 'and' && t !== 'services');

  // Score each image by tag overlap and penalize already-used images so every blog gets a fresh image
  const scored = images.map((img) => {
    const url = img.cdnUrl || img.imageUrl;
    const tags = (img.tags || []).map((t) => t.toLowerCase()).join(' ');
    let score = 0;
    if (normIndustry && tags.includes(normIndustry)) score += 5;
    if (normService && tags.includes(normService)) score += 4;
    for (const term of queryTerms) {
      if (tags.includes(term)) score += 1;
    }
    if (!usedUrls.has(url)) {
      score += 20; // Strongly prefer unused images
    }
    return { img, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0]?.score || 0;
  const pool = scored.length > 0 ? scored.filter((s) => s.score === topScore).map((s) => s.img) : images;

  if (pool.length === 0) {
    return {
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fm=webp&fit=crop&w=1200&q=80',
      source: 'Unsplash',
      licenceUrl: 'https://unsplash.com/license',
      photographer: 'Carlos Muza',
      credit: 'Photo by Carlos Muza on Unsplash (Free to use under Unsplash License)',
    };
  }

  const pick = pool[Math.floor(Math.random() * pool.length)];
  const imageUrl = pick.cdnUrl || pick.imageUrl;
  const licenceUrl = pick.licenseUrl || pick.licenceUrl;

  return {
    imageUrl,
    source: pick.source,
    licenceUrl,
    photographer: pick.photographer,
    credit: `Photo by ${pick.photographer} on ${pick.source} (${licenceUrl})`,
  };
}
