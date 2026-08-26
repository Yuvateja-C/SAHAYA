/**
 * ============================================================================
 * SAHAYA - Activity Normalization Service
 * ============================================================================
 * Deterministic normalization and equivalence detection for activity names.
 * Ensures consistent matching across conversations without falsely merging
 * distinct everyday activities.
 */

// Common harmless noise words that don't change core activity meaning when at boundaries
const NOISE_WORDS = new Set(['the', 'a', 'an', 'my', 'to', 'in', 'at', 'on', 'with', 'for']);

// Deterministic root verb mappings for common everyday activities
const VERB_STEMS: Record<string, string> = {
  visiting: 'visit',
  visited: 'visit',
  visits: 'visit',
  walking: 'walk',
  walks: 'walk',
  walked: 'walk',
  gardening: 'garden',
  gardens: 'garden',
  cooking: 'cook',
  cooks: 'cook',
  cooked: 'cook',
  reading: 'read',
  reads: 'read',
  driving: 'drive',
  drives: 'drive',
  climbing: 'climb',
  climbs: 'climb',
  climbed: 'climb',
  shopping: 'shop',
  shops: 'shop',
  attending: 'attend',
  attends: 'attend',
  attended: 'attend',
  meeting: 'meet',
  meets: 'meet',
  exercising: 'exercise',
  exercises: 'exercise',
  swimming: 'swim',
  swims: 'swim',
  cleaning: 'clean',
  cleans: 'clean',
};

/**
 * Standard deterministic normalization:
 * 1. Trim and lowercase
 * 2. Strip punctuation
 * 3. Normalize whitespace
 */
export function normalizeActivityName(rawName: string): string {
  if (!rawName || typeof rawName !== 'string') return '';

  return rawName
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Canonical key generation for activity matching:
 * Normalizes verb forms and strips non-distinguishing noise words while
 * strictly retaining all key descriptive nouns (e.g. "park" vs "dog" vs "temple").
 */
export function getActivityCanonicalKey(rawName: string): string {
  const normalized = normalizeActivityName(rawName);
  if (!normalized) return '';

  const tokens = normalized.split(' ');
  const transformedTokens = tokens
    .map((token) => VERB_STEMS[token] || token)
    .filter((token) => !NOISE_WORDS.has(token) && token.length > 0);

  if (transformedTokens.length === 0) {
    return normalized;
  }

  return transformedTokens.join(' ');
}

/**
 * Deterministically checks if two activity references refer to the same activity.
 * Strict rules:
 * 1. If exact normalized string matches -> true
 * 2. If canonical key matches -> true (e.g. "Visiting the temple" vs "Visit temple")
 * 3. Does NOT merge distinct activities (e.g. "Morning walk in park" vs "Walk the dog")
 */
export function isSameActivity(nameA: string, nameB: string): boolean {
  if (!nameA || !nameB) return false;

  const normA = normalizeActivityName(nameA);
  const normB = normalizeActivityName(nameB);
  if (normA === normB) return true;

  const keyA = getActivityCanonicalKey(nameA);
  const keyB = getActivityCanonicalKey(nameB);
  if (keyA && keyB && keyA === keyB) return true;

  return false;
}
