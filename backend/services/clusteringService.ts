import { Problem, ComplaintCluster, ClusterStatus, Priority } from '../../frontend/types';
import { Database } from '../database/db';

/**
 * Reusable AI/GIS Complaint Clustering Service
 *
 * Configurable geographic clustering radius in meters.
 * Defaults to 500 meters per requirement.
 */
export const DEFAULT_CLUSTER_RADIUS_METERS = 500;

export interface RelatednessCheckResult {
  isRelated: boolean;
  similarityScore: number; // 0-100
  distanceMeters: number;
  reason: string;
  relationshipType?: 'duplicate' | 'related' | 'unrelated';
  isDuplicate?: boolean;
  isRelatedAreaProblem?: boolean;
  categories?: string[];
  coreDefect?: string;
}

export interface NearbyRelatedComplaintMatch {
  complaint: Problem;
  distanceMeters: number;
  similarityScore: number;
  isSameProblem?: boolean;
  reason?: string;
  reasons?: string[];
}

/**
 * Calculate great-circle distance between two geographic coordinates using Haversine formula
 * Returns distance in meters.
 */
export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const EARTH_RADIUS_METERS = 6371000;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Normalize and tokenize text for fast deterministic NLP comparison
 */
function tokenizeText(text: string): Set<string> {
  const cleaned = (text || '')
    .toLowerCase()
    .replace(/[^\w\s\u0900-\u097F]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return new Set(cleaned);
}

/**
 * Calculate Jaccard similarity between two token sets
 */
function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Check if two problem categories belong to the same functional civic department domain
 */
export function areCategoriesCompatible(catA: string, catB: string): boolean {
  if (!catA || !catB) return false;
  const a = catA.trim().toLowerCase();
  const b = catB.trim().toLowerCase();

  // Exact match
  if (a === b) return true;

  // Domain groupings
  const roadKeywords = ['road', 'transport', 'pothole', 'street', 'traffic', 'bridge', 'culvert'];
  const waterKeywords = ['water', 'sanitation', 'sewer', 'drain', 'pipe', 'leakage', 'contamination'];
  const electricKeywords = ['energy', 'electric', 'power', 'transformer', 'light', 'wire', 'jbvnl'];
  const educationKeywords = ['education', 'school', 'classroom', 'student', 'teacher', 'edtech'];
  const healthKeywords = ['health', 'hospital', 'clinic', 'medicine', 'doctor', 'ambulance'];
  const wasteKeywords = ['garbage', 'waste', 'dump', 'trash', 'cleanliness', 'drainage'];

  const matchesGroup = (group: string[]) =>
    group.some((k) => a.includes(k)) && group.some((k) => b.includes(k));

  if (matchesGroup(roadKeywords)) return true;
  if (matchesGroup(waterKeywords)) return true;
  if (matchesGroup(electricKeywords)) return true;
  if (matchesGroup(educationKeywords)) return true;
  if (matchesGroup(healthKeywords)) return true;
  if (matchesGroup(wasteKeywords)) return true;

  return false;
}

export const CIVIC_CONCEPT_SYNONYMS: Record<string, string[]> = {
  pothole: [
    'pothole', 'potholes', 'gaddha', 'gadha', 'crater', 'craters',
    'road damage', 'broken road', 'damaged road', 'sadak', 'asphalt',
    'pavement', 'khadda', 'bada pothole', 'bada gaddha', 'road pe pothole'
  ],
  drainage: [
    'drainage', 'drain', 'drains', 'nali', 'naali', 'naala', 'nala',
    'sewer', 'sewerage', 'drainage overflow', 'drain overflow', 'sewer overflow',
    'waterlogging', 'water logging', 'waterlogged', 'paani bhar gaya', 'stagnant water', 'clogged drain'
  ],
  garbage: [
    'garbage', 'waste', 'dump', 'dumping', 'trash', 'kachra', 'kuda',
    'koora', 'dustbin', 'safai', 'gandagi', 'uncollected'
  ],
  streetlight: [
    'streetlight', 'street light', 'streetlights', 'street lights',
    'lamp post', 'light pole', 'bulb', 'light band', 'bijli', 'andhera', 'darkness'
  ],
  water_supply: [
    'drinking water', 'water supply', 'handpump', 'hand pump', 'pipe',
    'pipeline', 'water leakage', 'leaking pipe', 'tap water', 'jal minar'
  ],
};

export function extractCivicCoreConcepts(text: string): string[] {
  const lower = (text || '').toLowerCase();
  const matchedConcepts: string[] = [];

  for (const [concept, keywords] of Object.entries(CIVIC_CONCEPT_SYNONYMS)) {
    if (keywords.some((k) => lower.includes(k))) {
      matchedConcepts.push(concept);
    }
  }

  return matchedConcepts;
}

/**
 * Detect whether two complaints describe essentially the SAME specific civic problem (Semantic Duplicate)
 */
export function isSemanticDuplicate(
  a: Problem,
  b: Problem,
  distanceMeters: number
): { isDuplicate: boolean; confidence: number; coreDefect: string } {
  if (a.id === b.id) return { isDuplicate: false, confidence: 0, coreDefect: '' };

  const catA = (a.category || '').toLowerCase();
  const catB = (b.category || '').toLowerCase();
  const sameDomain = catA === catB || areCategoriesCompatible(a.category, b.category);
  if (!sameDomain) {
    return { isDuplicate: false, confidence: 0, coreDefect: '' };
  }

  const textA = `${a.title} ${a.description} ${a.relevantDomain || ''}`.toLowerCase();
  const textB = `${b.title} ${b.description} ${b.relevantDomain || ''}`.toLowerCase();

  const conceptsA = extractCivicCoreConcepts(textA);
  const conceptsB = extractCivicCoreConcepts(textB);
  const commonConcepts = conceptsA.filter((c) => conceptsB.includes(c));

  const tokensA = tokenizeText(textA);
  const tokensB = tokenizeText(textB);
  const textSim = jaccardSimilarity(tokensA, tokensB);

  // Exact text equality
  if (textA.trim() === textB.trim()) {
    return {
      isDuplicate: true,
      confidence: 98,
      coreDefect: commonConcepts[0] ? commonConcepts[0].toUpperCase() : (a.category || 'CIVIC DEFECT'),
    };
  }

  // If both share the exact defect concept (e.g. both complain about pothole/gaddha, or garbage/kachra) within 500m
  if (commonConcepts.length > 0 && distanceMeters >= 0 && distanceMeters <= DEFAULT_CLUSTER_RADIUS_METERS) {
    const defectLabel = commonConcepts[0].replace('_', ' ').toUpperCase();
    const distanceBonus = Math.max(0, 1 - (distanceMeters / DEFAULT_CLUSTER_RADIUS_METERS)) * 8;
    const confidence = Math.min(96, Math.round(86 + textSim * 8 + distanceBonus));
    return {
      isDuplicate: true,
      confidence,
      coreDefect: defectLabel,
    };
  }

  // High Jaccard similarity >= 0.5 in same category
  if (textSim >= 0.5 && distanceMeters >= 0 && distanceMeters <= DEFAULT_CLUSTER_RADIUS_METERS) {
    return {
      isDuplicate: true,
      confidence: Math.min(94, Math.round(80 + textSim * 15)),
      coreDefect: a.category || 'CIVIC INFRASTRUCTURE',
    };
  }

  return { isDuplicate: false, confidence: Math.round(textSim * 100), coreDefect: '' };
}

/**
 * Check if two complaints represent operationally synergistic infrastructure problems
 * (e.g., Road defect + Drainage overflow causing waterlogging along the same road corridor)
 */
export function areComplaintsOperationallySynergistic(
  a: Problem,
  b: Problem,
  distanceMeters: number
): { isSynergistic: boolean; reason: string; jointCategories: string[] } {
  if (a.id === b.id) return { isSynergistic: false, reason: '', jointCategories: [] };
  if (distanceMeters < 0 || distanceMeters > DEFAULT_CLUSTER_RADIUS_METERS) {
    return { isSynergistic: false, reason: 'Outside cluster radius', jointCategories: [] };
  }

  const textA = `${a.title} ${a.description} ${a.category}`.toLowerCase();
  const textB = `${b.title} ${b.description} ${b.category}`.toLowerCase();

  const conceptsA = extractCivicCoreConcepts(textA);
  const conceptsB = extractCivicCoreConcepts(textB);

  // Exclude garbage / solid waste from road+drainage corridor synergy
  const isGarbageA = conceptsA.includes('garbage') || textA.includes('garbage') || textA.includes('waste') || textA.includes('kachra');
  const isGarbageB = conceptsB.includes('garbage') || textB.includes('garbage') || textB.includes('waste') || textB.includes('kachra');
  if (isGarbageA || isGarbageB) {
    return { isSynergistic: false, reason: '', jointCategories: [] };
  }

  // Synergy: Road damage/pothole + Drainage overflow/waterlogging along same corridor
  const isRoadA = conceptsA.includes('pothole') || textA.includes('road') || textA.includes('transport');
  const isRoadB = conceptsB.includes('pothole') || textB.includes('road') || textB.includes('transport');
  const isDrainA = conceptsA.includes('drainage') || textA.includes('drain') || textA.includes('nali') || textA.includes('waterlog');
  const isDrainB = conceptsB.includes('drainage') || textB.includes('drain') || textB.includes('nali') || textB.includes('waterlog');

  if ((isRoadA && isDrainB) || (isRoadB && isDrainA)) {
    return {
      isSynergistic: true,
      reason: 'Road damage and drainage overflow are operationally connected. Coordinated field response recommended.',
      jointCategories: ['Roads & Transport', 'Water & Sanitation'],
    };
  }

  return { isSynergistic: false, reason: '', jointCategories: [] };
}

/**
 * Determine whether two complaints are related using:
 * 1. Geographic proximity (within configured radius)
 * 2. Problem category (strict matching - different problem types NEVER merge)
 * 3. Description / text similarity
 * 4. Department alignment
 * 5. Complaint status & severity
 */
export function areComplaintsRelated(
  a: Problem,
  b: Problem,
  radiusMeters: number = DEFAULT_CLUSTER_RADIUS_METERS
): RelatednessCheckResult {
  if (a.id === b.id) {
    return { isRelated: false, similarityScore: 0, distanceMeters: 0, reason: 'Identical complaint', relationshipType: 'unrelated', isDuplicate: false };
  }

  // 1. Geographic Proximity & Coordinate Null-Safety Check
  const hasValidCoordA = Boolean(a.coordinates && typeof a.coordinates.lat === 'number' && typeof a.coordinates.lng === 'number');
  const hasValidCoordB = Boolean(b.coordinates && typeof b.coordinates.lat === 'number' && typeof b.coordinates.lng === 'number');

  let distance = -1;
  if (hasValidCoordA && hasValidCoordB) {
    distance = haversineDistanceMeters(a.coordinates!.lat, a.coordinates!.lng, b.coordinates!.lat, b.coordinates!.lng);
    if (distance > radiusMeters) {
      return {
        isRelated: false,
        similarityScore: 0,
        distanceMeters: distance,
        reason: `Outside cluster radius (${distance}m > ${radiusMeters}m limit)`,
        relationshipType: 'unrelated',
        isDuplicate: false,
      };
    }
  } else {
    // If coordinates are missing, do not invent fake coordinates.
    // Check if both complaints belong to the exact same verified district and village locality.
    const sameDistrict = Boolean(a.district && b.district && a.district.toLowerCase() === b.district.toLowerCase());
    const sameVillage = Boolean(
      a.village &&
      b.village &&
      a.village !== 'Not provided' &&
      b.village !== 'Not provided' &&
      (a.village.toLowerCase().includes(b.village.toLowerCase()) || b.village.toLowerCase().includes(a.village.toLowerCase()))
    );

    if (!sameDistrict || !sameVillage) {
      return {
        isRelated: false,
        similarityScore: 0,
        distanceMeters: -1,
        reason: 'GPS coordinates unavailable and localities do not match',
        relationshipType: 'unrelated',
        isDuplicate: false,
      };
    }
    // Estimated locality proximity when coordinates are not available
    distance = 150;
  }

  // 2. Strict Problem Category & Department Separation:
  // Pothole, Broken streetlight, Water leakage, Garbage within 200m MUST remain separate clusters!
  const categoryCompatible = areCategoriesCompatible(a.category, b.category);
  const synergy = areComplaintsOperationallySynergistic(a, b, distance);

  if (!categoryCompatible && !synergy.isSynergistic) {
    return {
      isRelated: false,
      similarityScore: 0,
      distanceMeters: distance,
      reason: `Different problem domains (${a.category} vs ${b.category}) - separate cluster required`,
      relationshipType: 'unrelated',
      isDuplicate: false,
    };
  }

  // Check department compatibility if available
  const deptA = (a.assignedDepartment || a.authorityDepartment || '').toLowerCase();
  const deptB = (b.assignedDepartment || b.authorityDepartment || '').toLowerCase();
  if (deptA && deptB && deptA !== deptB && !synergy.isSynergistic) {
    const isDeptOverlap = deptA.includes(deptB) || deptB.includes(deptA);
    if (!isDeptOverlap) {
      return {
        isRelated: false,
        similarityScore: 0,
        distanceMeters: distance,
        reason: `Different responsible authorities (${deptA} vs ${deptB})`,
        relationshipType: 'unrelated',
        isDuplicate: false,
      };
    }
  }

  // 3. Text and Semantic Similarity Check
  const tokensA = tokenizeText(`${a.title} ${a.description} ${a.relevantDomain || ''}`);
  const tokensB = tokenizeText(`${b.title} ${b.description} ${b.relevantDomain || ''}`);
  const textSim = jaccardSimilarity(tokensA, tokensB);

  // 4. District / Village alignment
  const sameDistrict = (a.district || '').toLowerCase() === (b.district || '').toLowerCase();
  const sameVillage =
    a.village && b.village && (a.village.toLowerCase().includes(b.village.toLowerCase()) || b.village.toLowerCase().includes(a.village.toLowerCase()));

  // 5. Calculate composite similarity score (0 to 100)
  // Distance score: 1.0 at 0m down to 0.4 at radiusMeters
  const distanceScore = distance >= 0 ? Math.max(0.4, 1.0 - (distance / radiusMeters) * 0.6) : 0.5;
  const categoryScore = 1.0; // Verified above
  const locationBonus = (sameDistrict ? 0.15 : 0) + (sameVillage ? 0.15 : 0);

  // Composite score calculation
  const compositeScore = Math.min(
    99,
    Math.round((distanceScore * 0.35 + categoryScore * 0.25 + textSim * 0.25 + locationBonus * 0.15) * 100)
  );

  // Status compatibility: Resolved or Withdrawn complaints should not be forced into active clusters
  const isAActive = a.status !== 'Impact Measured' && a.authorityStatus !== 'Resolved' && a.authorityStatus !== 'Verified';
  const isBActive = b.status !== 'Impact Measured' && b.authorityStatus !== 'Resolved' && b.authorityStatus !== 'Verified';

  // 6. Check Semantic Duplicate vs Related Area Problem
  const duplicateCheck = isSemanticDuplicate(a, b, distance);

  if (duplicateCheck.isDuplicate) {
    const finalScore = Math.max(88, Math.max(duplicateCheck.confidence, compositeScore));
    return {
      isRelated: true,
      similarityScore: finalScore,
      distanceMeters: distance,
      reason: `Potential Duplicate: Multiple complaints describe the same underlying issue (${duplicateCheck.coreDefect}) within ${distance}m.`,
      relationshipType: 'duplicate',
      isDuplicate: true,
      isRelatedAreaProblem: false,
      coreDefect: duplicateCheck.coreDefect,
      categories: [a.category],
    };
  }

  // Relationship threshold: at least 50% composite similarity or verified operational synergy
  const isRelated = (compositeScore >= 50 || synergy.isSynergistic) && (isAActive || isBActive);

  if (isRelated) {
    const finalScore = synergy.isSynergistic ? Math.max(72, compositeScore) : compositeScore;
    return {
      isRelated: true,
      similarityScore: finalScore,
      distanceMeters: distance,
      reason: synergy.isSynergistic
        ? synergy.reason
        : `These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.`,
      relationshipType: 'related',
      isDuplicate: false,
      isRelatedAreaProblem: true,
      categories: synergy.isSynergistic ? synergy.jointCategories : [a.category],
    };
  }

  return {
    isRelated: false,
    similarityScore: compositeScore,
    distanceMeters: distance,
    reason: `Insufficient text/thematic overlap (${compositeScore}%) despite proximity`,
    relationshipType: 'unrelated',
    isDuplicate: false,
  };
}

export class ClusteringService {
  static calculateHaversineDistanceMeters = haversineDistanceMeters;
  static areComplaintsRelated = areComplaintsRelated;

  /**
   * Find all existing complaints related to a given target complaint within a radius
   */
  static async findNearbyRelatedComplaints(
    target: Problem,
    candidatesOrRadius?: Problem[] | number,
    radiusMeters: number = DEFAULT_CLUSTER_RADIUS_METERS
  ): Promise<NearbyRelatedComplaintMatch[]> {
    let candidates: Problem[];
    let effectiveRadius = radiusMeters;

    if (typeof candidatesOrRadius === 'number') {
      effectiveRadius = candidatesOrRadius;
      candidates = await Database.getChallenges();
    } else if (Array.isArray(candidatesOrRadius)) {
      candidates = candidatesOrRadius;
    } else {
      candidates = await Database.getChallenges();
    }

    const matches: NearbyRelatedComplaintMatch[] = [];

    for (const c of candidates) {
      if (c.id === target.id) continue;
      const check = areComplaintsRelated(target, c, effectiveRadius);
      if (!check.isRelated) continue;
      matches.push({
        complaint: c,
        distanceMeters: check.distanceMeters,
        similarityScore: check.similarityScore,
        isSameProblem: true,
        reason: check.reason,
        reasons: [check.reason],
      });
    }

    // Sort by nearest distance first, then highest similarity
    matches.sort((a, b) => a.distanceMeters - b.distanceMeters || b.similarityScore - a.similarityScore);
    return matches;
  }

  /**
   * Full clustering sweep across all active complaints
   * Groups related complaints into Area Complaint Clusters and persists them
   */
  static async runClusteringSweep(
    districtOrRadius?: string | number,
    radiusMeters: number = DEFAULT_CLUSTER_RADIUS_METERS
  ): Promise<ComplaintCluster[] & { createdCount: number; updatedCount: number; clusters: ComplaintCluster[] }> {
    let districtFilter: string | undefined = undefined;
    let effectiveRadius = radiusMeters;
    if (typeof districtOrRadius === 'number') {
      effectiveRadius = districtOrRadius;
    } else if (typeof districtOrRadius === 'string') {
      districtFilter = districtOrRadius;
    }

    await Database.ensureConnected();
    const allComplaints = await Database.getChallenges();

    // Filter by district if specified
    const activeComplaints = allComplaints.filter((c) => {
      if (c.withdrawn) return false;
      if (districtFilter && districtFilter !== 'All') {
        return (c.district || '').toLowerCase() === districtFilter.toLowerCase();
      }
      return true;
    });

    // Group complaints by (district + category) partition to ensure different problems never mix
    const partitions = new Map<string, Problem[]>();
    for (const c of activeComplaints) {
      const key = `${(c.district || 'Jharkhand').toLowerCase()}:::${(c.category || 'Other').toLowerCase()}`;
      if (!partitions.has(key)) partitions.set(key, []);
      partitions.get(key)!.push(c);
    }

    const clustersFound: Partial<ComplaintCluster>[] = [];

    for (const [, partitionComplaints] of partitions) {
      const visited = new Set<string>();

      for (let i = 0; i < partitionComplaints.length; i++) {
        const primary = partitionComplaints[i];
        if (visited.has(primary.id)) continue;

        const clusterMemberIds = [primary.id];
        visited.add(primary.id);

        let totalLat = primary.coordinates?.lat || 23.3441;
        let totalLng = primary.coordinates?.lng || 85.3096;
        let maxDist = 0;
        let totalSimilarity = 85;
        let matchCount = 1;

        for (let j = 0; j < partitionComplaints.length; j++) {
          if (i === j) continue;
          const candidate = partitionComplaints[j];
          if (visited.has(candidate.id)) continue;

          const check = areComplaintsRelated(primary, candidate, radiusMeters);
          if (check.isRelated) {
            clusterMemberIds.push(candidate.id);
            visited.add(candidate.id);

            const cLat = candidate.coordinates?.lat || 23.3441;
            const cLng = candidate.coordinates?.lng || 85.3096;
            totalLat += cLat;
            totalLng += cLng;
            maxDist = Math.max(maxDist, check.distanceMeters);
            totalSimilarity += check.similarityScore;
            matchCount++;
          }
        }

        // Create a cluster when 2 or more related complaints exist in the same area
        if (clusterMemberIds.length >= 2) {
          const avgLat = Number((totalLat / clusterMemberIds.length).toFixed(5));
          const avgLng = Number((totalLng / clusterMemberIds.length).toFixed(5));
          const avgSimilarity = Math.round(totalSimilarity / matchCount);
          const effectiveRadius = Math.max(150, Math.min(radiusMeters, maxDist + 50));

          const areaName = primary.assignedSubdivision
            ? `${primary.assignedSubdivision}, ${primary.district}`
            : primary.village
            ? `${primary.village}, ${primary.district}`
            : `${primary.district} Sector Area`;

          const dept = primary.assignedDepartment || primary.authorityDepartment ||
            (primary.category === 'Roads & Transport' ? 'Road Construction Department (RCD)' : 'District Statutory Authority');

          // Check if members are exact semantic duplicates
          const memberObjects = partitionComplaints.filter((c) => clusterMemberIds.includes(c.id));
          const dupCount = memberObjects.filter(
            (m) => m.id !== primary.id && isSemanticDuplicate(primary, m, radiusMeters).isDuplicate
          ).length;
          const isDuplicateCluster = dupCount > 0 && dupCount >= Math.floor((memberObjects.length - 1) * 0.6);

          const clusterType: 'duplicate' | 'related' = isDuplicateCluster ? 'duplicate' : 'related';
          const clusterTitle = isDuplicateCluster
            ? `${primary.category} — ${areaName}`
            : `${areaName} Infrastructure (${clusterMemberIds.length} Related Complaints)`;

          const operationalExplanation = isDuplicateCluster
            ? `AI identified ${clusterMemberIds.length} reports describing essentially the same issue ("${primary.title}") within ${effectiveRadius}m in ${areaName}. Consolidated into a single duplicate cluster to streamline verification.`
            : `These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.`;

          const suggestedTeam = isDuplicateCluster
            ? dept
            : 'Rapid Infrastructure Response Squad #4';

          const suggestedAction = isDuplicateCluster
            ? `Consolidate duplicate reports. Field crew can verify and resolve the single underlying defect.`
            : `Form operational response team to resolve related area infrastructure defects in one synchronized deployment.`;

          clustersFound.push({
            id: `cluster_${primary.district.slice(0, 3).toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: clusterTitle,
            area: areaName,
            areaName: areaName,
            district: primary.district,
            category: primary.category,
            categories: [primary.category],
            department: dept,
            centerCoordinates: { lat: avgLat, lng: avgLng },
            radiusMeters: effectiveRadius,
            complaintCount: clusterMemberIds.length,
            complaintIds: clusterMemberIds,
            severity: primary.severity || primary.priority || 'High',
            status: 'Suggested',
            aiSimilarityScore: isDuplicateCluster ? Math.max(90, avgSimilarity) : avgSimilarity,
            aiConfidenceScore: isDuplicateCluster ? Math.max(90, avgSimilarity) : avgSimilarity,
            aiSummary: operationalExplanation,
            operationalExplanation: operationalExplanation,
            suggestedAction,
            suggestedTeam,
            isInnovationChallenge: clusterMemberIds.length >= 5 || (primary.impactScore || 0) >= 80,
            clusterType,
            isDuplicateCluster,
            isRelatedAreaCluster: !isDuplicateCluster,
            primaryComplaintId: primary.id,
            representativeComplaintTitle: primary.title,
          });
        }
      }
    }

    // Cross-domain operational synergy check (e.g., Road defect + Drainage overflow within radius in same sector)
    const alreadyClusteredIds = new Set<string>();
    for (const c of clustersFound) {
      if (c.complaintIds) {
        c.complaintIds.forEach(id => alreadyClusteredIds.add(id));
      }
    }

    const unclusteredRoads = activeComplaints.filter(
      (c) => !alreadyClusteredIds.has(c.id) && (c.category?.toLowerCase().includes('road') || c.category?.toLowerCase().includes('transport'))
    );
    const unclusteredDrainage = activeComplaints.filter(
      (c) => !alreadyClusteredIds.has(c.id) && (c.category?.toLowerCase().includes('water') || c.category?.toLowerCase().includes('sanitation') || c.category?.toLowerCase().includes('drain'))
    );

    for (const r of unclusteredRoads) {
      for (const d of unclusteredDrainage) {
        if (alreadyClusteredIds.has(r.id) || alreadyClusteredIds.has(d.id)) continue;
        const hasCoords = Boolean(r.coordinates && d.coordinates);
        const dist = hasCoords
          ? haversineDistanceMeters(r.coordinates!.lat, r.coordinates!.lng, d.coordinates!.lat, d.coordinates!.lng)
          : (r.district === d.district && r.village === d.village ? 150 : -1);

        if (dist >= 0 && dist <= effectiveRadius) {
          const synergy = areComplaintsOperationallySynergistic(r, d, dist);
          if (synergy.isSynergistic) {
            alreadyClusteredIds.add(r.id);
            alreadyClusteredIds.add(d.id);
            const areaName = r.assignedSubdivision || r.village || `${r.district} Sector Area`;
            clustersFound.push({
              id: `cluster_synergy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              title: `${areaName} Infrastructure (Road + Drainage)`,
              area: areaName,
              areaName: areaName,
              district: r.district,
              category: 'Roads & Transport',
              categories: ['Roads & Transport', 'Water & Sanitation'],
              department: 'Municipal Works & Infrastructure Squad',
              centerCoordinates: {
                lat: hasCoords ? Number(((r.coordinates!.lat + d.coordinates!.lat) / 2).toFixed(5)) : 23.3441,
                lng: hasCoords ? Number(((r.coordinates!.lng + d.coordinates!.lng) / 2).toFixed(5)) : 85.3096,
              },
              radiusMeters: Math.max(150, Math.min(effectiveRadius, dist + 50)),
              complaintCount: 2,
              complaintIds: [r.id, d.id],
              severity: 'High',
              status: 'Suggested',
              aiSimilarityScore: 78,
              aiConfidenceScore: 78,
              aiSummary: 'These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.',
              operationalExplanation: 'These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.',
              suggestedAction: 'Deploy Rapid Infrastructure Response Squad to execute synchronized repairs for road damage and drainage clearing.',
              suggestedTeam: 'Rapid Infrastructure Response Squad #4',
              isInnovationChallenge: false,
              clusterType: 'related',
              isDuplicateCluster: false,
              isRelatedAreaCluster: true,
              primaryComplaintId: r.id,
              representativeComplaintTitle: r.title,
            });
          }
        }
      }
    }

    // Persist or reconcile with existing clusters in DB
    const existingClusters = await Database.getClusters();
    let createdCount = 0;
    let updatedCount = 0;
    const finalClusters: ComplaintCluster[] = [];

    for (const cData of clustersFound) {
      // Check if cluster already exists covering identical complaint set
      const matchingExisting = existingClusters.find(
        (ex) =>
          ex.district.toLowerCase() === cData.district!.toLowerCase() &&
          ex.category.toLowerCase() === cData.category!.toLowerCase() &&
          cData.complaintIds!.some((id) => ex.complaintIds.includes(id))
      );

      if (matchingExisting) {
        // Update member IDs and counts if new complaints were linked
        const mergedIds = Array.from(new Set([...matchingExisting.complaintIds, ...cData.complaintIds!]));
        if (mergedIds.length !== matchingExisting.complaintIds.length) {
          matchingExisting.complaintIds = mergedIds;
          matchingExisting.complaintCount = mergedIds.length;
          matchingExisting.radiusMeters = Math.max(matchingExisting.radiusMeters, cData.radiusMeters!);
          await Database.createCluster(matchingExisting);
          updatedCount++;
        }
        finalClusters.push(matchingExisting);
      } else {
        const created = await Database.createCluster(cData);
        createdCount++;
        finalClusters.push(created);
      }
    }

    const result = finalClusters as any;
    result.createdCount = createdCount;
    result.updatedCount = updatedCount;
    result.clusters = finalClusters;
    return result;
  }

  /**
   * Process clustering for a single newly created complaint asynchronously
   */
  static async processComplaintClustering(complaintId: string): Promise<ComplaintCluster | null> {
    try {
      const complaint = await Database.getChallengeById(complaintId);
      if (!complaint) return null;

      const allComplaints = await Database.getChallenges();
      const nearbyMatches = await this.findNearbyRelatedComplaints(complaint, allComplaints);

      if (nearbyMatches.length === 0) return null;

      // Check if any match already belongs to a cluster
      const existingClusters = await Database.getClusters({ district: complaint.district, category: complaint.category });
      for (const cluster of existingClusters) {
        if (cluster.status === 'Rejected') continue;
        const hasOverlap = nearbyMatches.some((m) => cluster.complaintIds.includes(m.complaint.id));
        if (hasOverlap) {
          // Add complaint to this existing cluster
          if (!cluster.complaintIds.includes(complaint.id)) {
            cluster.complaintIds.push(complaint.id);
            cluster.complaintCount = cluster.complaintIds.length;
            await Database.createCluster(cluster);
          }
          return cluster;
        }
      }

      // If no existing cluster, but we found related complaints, create a new cluster!
      const allIds = [complaint.id, ...nearbyMatches.map((m) => m.complaint.id)];
      const primaryLat = complaint.coordinates?.lat || 23.3441;
      const primaryLng = complaint.coordinates?.lng || 85.3096;
      const maxDist = Math.max(...nearbyMatches.map((m) => m.distanceMeters));

      const area = complaint.assignedSubdivision
        ? `${complaint.assignedSubdivision}, ${complaint.district}`
        : complaint.village
        ? `${complaint.village}, ${complaint.district}`
        : `${complaint.district} Area`;

      const dept = complaint.assignedDepartment || complaint.authorityDepartment ||
        (complaint.category === 'Roads & Transport' ? 'Road Construction Department (RCD)' : 'Local Municipal Body');

      const hasDuplicate = nearbyMatches.some((m) => isSemanticDuplicate(complaint, m.complaint, DEFAULT_CLUSTER_RADIUS_METERS).isDuplicate);
      const clusterType: 'duplicate' | 'related' = hasDuplicate ? 'duplicate' : 'related';
      const isDup = clusterType === 'duplicate';
      const clusterTitle = isDup
        ? `${complaint.category} — ${area}`
        : `${area} Infrastructure (${allIds.length} Related Complaints)`;
      const operationalExplanation = isDup
        ? `AI identified ${allIds.length} reports describing essentially the same issue in ${area}. Consolidated into a single duplicate cluster to streamline verification.`
        : `These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.`;

      const created = await Database.createCluster({
        id: `cluster_${(complaint.district || 'ranchi').slice(0, 3).toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: clusterTitle,
        area,
        district: complaint.district || 'Ranchi',
        category: complaint.category,
        categories: [complaint.category],
        department: dept,
        centerCoordinates: { lat: primaryLat, lng: primaryLng },
        radiusMeters: Math.max(150, Math.min(DEFAULT_CLUSTER_RADIUS_METERS, maxDist + 50)),
        complaintCount: allIds.length,
        complaintIds: allIds,
        severity: complaint.severity || complaint.priority || 'High',
        status: 'Suggested',
        aiSimilarityScore: Math.round(nearbyMatches.reduce((acc, m) => acc + m.similarityScore, 85) / (nearbyMatches.length + 1)),
        aiConfidenceScore: Math.round(nearbyMatches.reduce((acc, m) => acc + m.similarityScore, 85) / (nearbyMatches.length + 1)),
        aiSummary: operationalExplanation,
        operationalExplanation,
        suggestedAction: isDup
          ? `Consolidate duplicate reports. Field crew can verify and resolve the single underlying defect.`
          : `Deploy coordinated maintenance squad (${dept}) to address all ${allIds.length} related issues in this location.`,
        suggestedTeam: isDup ? dept : 'Rapid Infrastructure Response Squad #4',
        isInnovationChallenge: allIds.length >= 5 || complaint.impactScore! >= 80,
        clusterType,
        isDuplicateCluster: isDup,
        isRelatedAreaCluster: !isDup,
        primaryComplaintId: complaint.id,
        representativeComplaintTitle: complaint.title,
      });

      return created;
    } catch (err) {
      console.warn('[ClusteringService] Asynchronous clustering warning:', err);
      return null;
    }
  }
}
