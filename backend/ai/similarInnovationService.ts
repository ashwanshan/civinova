export interface CandidateChallenge {
  title?: string;
  description: string;
  category?: string;
  subcategory?: string;
  district?: string;
  village?: string;
}

export interface SimilarityMatch {
  id: string;
  title: string;
  description: string;
  location: string;
  district: string;
  category: string;
  status: string;
  similarityPercentage: number;
}

export interface SimilarityResult {
  hasDuplicate: boolean;
  topMatch: SimilarityMatch | null;
  similarMatches: SimilarityMatch[];
}

// Tokenize text into words, removing punctuation and short stop words
function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s\u0900-\u097F]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return new Set(words);
}

// Calculate Jaccard similarity between two word sets
function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersectionCount = 0;
  for (const word of setA) {
    if (setB.has(word)) {
      intersectionCount++;
    }
  }
  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

export class SimilarityService {
  static compare(candidate: CandidateChallenge, existing: any[]): SimilarityResult {
    if (!existing || existing.length === 0) {
      return { hasDuplicate: false, topMatch: null, similarMatches: [] };
    }

    const candidateTokens = tokenize(
      `${candidate.title || ''} ${candidate.description || ''} ${candidate.subcategory || ''}`
    );

    const matches: SimilarityMatch[] = [];

    for (const item of existing) {
      let score = 0;

      // 1. Geographic Alignment
      const sameDistrict =
        candidate.district &&
        item.district &&
        candidate.district.toLowerCase() === item.district.toLowerCase();

      const sameVillage =
        candidate.village &&
        item.village &&
        (candidate.village.toLowerCase().includes(item.village.toLowerCase()) ||
          item.village.toLowerCase().includes(candidate.village.toLowerCase()));

      if (sameDistrict) score += 0.2;
      if (sameVillage) score += 0.15;

      // 2. Category & Subcategory Alignment
      const sameCategory =
        candidate.category &&
        item.category &&
        candidate.category.toLowerCase() === item.category.toLowerCase();

      const sameSubcategory =
        candidate.subcategory &&
        item.subcategory &&
        (candidate.subcategory.toLowerCase().includes(item.subcategory.toLowerCase()) ||
          item.subcategory.toLowerCase().includes(candidate.subcategory.toLowerCase()));

      if (sameCategory) score += 0.25;
      if (sameSubcategory) score += 0.15;

      // 3. Keyword / Content Jaccard Overlap
      const itemTokens = tokenize(
        `${item.title || ''} ${item.description || ''} ${item.subcategory || ''}`
      );
      const textSimilarity = jaccardSimilarity(candidateTokens, itemTokens);
      score += textSimilarity * 0.25;

      // Normalize to percentage
      const percentage = Math.min(99, Math.round(score * 100));

      if (percentage >= 45) {
        matches.push({
          id: item.id,
          title: item.title,
          description: item.description,
          location: item.location || `${item.village}, ${item.district}`,
          district: item.district,
          category: item.category,
          status: item.status,
          similarityPercentage: percentage,
        });
      }
    }

    // Sort by highest similarity
    matches.sort((a, b) => b.similarityPercentage - a.similarityPercentage);

    const topMatch = matches.length > 0 ? matches[0] : null;
    const hasDuplicate = topMatch !== null && topMatch.similarityPercentage >= 60;

    return {
      hasDuplicate,
      topMatch: hasDuplicate ? topMatch : null,
      similarMatches: matches,
    };
  }
}
