const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const EXACT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const ALLOWED_DECISIONS = ['Take Forward', 'Ask First', 'Hold', 'Reject'];
const ALL_DECISION_FILTERS = ['Pending Review', ...ALLOWED_DECISIONS];
const ALL_AI_STATUSES = ['Pending', 'Completed', 'Failed'];

/**
 * Normalizes an email address for duplicate detection.
 * Trims whitespace and converts to lowercase.
 */
function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const cleaned = email.trim().toLowerCase();
  if (!cleaned || !EXACT_EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

/**
 * Extracts the first literal email address present in raw text.
 * Used as a safe fallback so duplicate detection still works when AI is unavailable.
 */
function extractLiteralEmail(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(EMAIL_REGEX);
  return match ? match[0].trim() : null;
}

/**
 * Keeps only safe http/https URLs to prevent XSS via javascript: or data: URLs.
 */
function sanitizeUrls(urls) {
  if (!Array.isArray(urls)) return [];
  const seen = new Set();
  const result = [];

  for (const raw of urls) {
    if (typeof raw !== 'string') continue;
    let candidate = raw.trim();
    if (!candidate) continue;

    candidate = candidate.replace(/[),.;]+$/, '');

    if (!/^https?:\/\//i.test(candidate)) {
      if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(candidate)) {
        candidate = `https://${candidate}`;
      } else {
        continue;
      }
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      const href = parsed.toString();
      if (!seen.has(href.toLowerCase())) {
        seen.add(href.toLowerCase());
        result.push(href);
      }
    } catch {
      // Ignore malformed URLs
    }

    if (result.length >= 10) break;
  }

  return result;
}

/**
 * Deduplicates and cleans an array of skill strings.
 */
function sanitizeSkills(skills) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const result = [];

  for (const skill of skills) {
    if (typeof skill !== 'string') continue;
    const cleaned = skill.trim();
    if (!cleaned || cleaned.length > 80) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
    if (result.length >= 40) break;
  }

  return result;
}

/**
 * Parses reviewer-entered job requirements into clean individual requirement lines.
 */
function parseRequirements(requirementsText) {
  if (typeof requirementsText !== 'string') return [];
  return requirementsText
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => line.length >= 3)
    .slice(0, 25);
}

/**
 * Normalizes whitespace and curly quotes to verify an AI-returned quote
 * literally exists inside the candidate's original application text.
 */
function normalizeForQuoteCheck(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Returns true if quote appears verbatim (ignoring casing/whitespace/smart quotes)
 * in the original application text.
 */
function isVerbatimQuote(originalText, quote) {
  if (typeof originalText !== 'string' || typeof quote !== 'string') return false;
  const normalizedQuote = normalizeForQuoteCheck(quote).replace(/^["']|["']$/g, '').trim();
  if (normalizedQuote.length < 4) return false;
  const normalizedSource = normalizeForQuoteCheck(originalText);
  return normalizedSource.includes(normalizedQuote);
}

/**
 * Finds earlier applications with the same normalized email and returns duplicate info.
 */
async function findDuplicatesForApplication(Application, normalizedEmail, currentId) {
  if (!normalizedEmail) {
    return { isDuplicate: false, duplicateOf: [] };
  }

  const query = { normalizedEmail };
  if (currentId) {
    query._id = { $ne: currentId };
  }

  const matches = await Application.find(query)
    .sort({ createdAt: 1 })
    .select('_id createdAt');

  if (matches.length === 0) {
    return { isDuplicate: false, duplicateOf: [] };
  }

  if (currentId) {
    const currentDoc = await Application.findById(currentId).select('createdAt');
    if (currentDoc) {
      const earlier = matches.filter((m) => m.createdAt <= currentDoc.createdAt);
      if (earlier.length === 0) {
        return { isDuplicate: false, duplicateOf: [] };
      }
      return { isDuplicate: true, duplicateOf: earlier.map((m) => m._id) };
    }
  }

  return { isDuplicate: true, duplicateOf: matches.map((m) => m._id) };
}

/**
 * Safely recalculates duplicate flags for all applications matching a normalized email.
 * Ensures the earliest submission stays the original and all later ones are flagged.
 */
async function refreshDuplicatesForEmail(Application, normalizedEmail) {
  if (!normalizedEmail) return;

  const docs = await Application.find({ normalizedEmail })
    .sort({ createdAt: 1, _id: 1 })
    .select('_id');

  if (docs.length === 0) return;

  const originalId = docs[0]._id;
  await Application.findByIdAndUpdate(originalId, {
    isDuplicate: false,
    duplicateOf: [],
  });

  if (docs.length > 1) {
    const seenIds = [originalId];
    for (let i = 1; i < docs.length; i += 1) {
      await Application.findByIdAndUpdate(docs[i]._id, {
        isDuplicate: true,
        duplicateOf: [...seenIds],
      });
      seenIds.push(docs[i]._id);
    }
  }
}

/**
 * Escapes delimiter tags so untrusted text cannot break out of prompt boundaries.
 */
function neutralizePromptDelimiters(text, tagName) {
  if (typeof text !== 'string') return '';
  const regex = new RegExp(`</?${tagName}>`, 'gi');
  return text.replace(regex, `[filtered-${tagName}-tag]`);
}

module.exports = {
  ALLOWED_DECISIONS,
  ALL_DECISION_FILTERS,
  ALL_AI_STATUSES,
  normalizeEmail,
  extractLiteralEmail,
  sanitizeUrls,
  sanitizeSkills,
  parseRequirements,
  isVerbatimQuote,
  findDuplicatesForApplication,
  refreshDuplicatesForEmail,
  neutralizePromptDelimiters,
};
