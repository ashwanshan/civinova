import { Database } from '../database/db';
import {
  PerformanceRuleCode,
  PerformanceTier,
  PromotionRecommendation,
  PromotionRecommendationStatus,
  Problem,
  GovernmentHierarchyLevel,
  Notification,
} from '../../frontend/types';
import { AuthUser } from '../auth/auth';

export const PERFORMANCE_RULES: Record<
  PerformanceRuleCode,
  { points: number; label: string; description: string }
> = {
  SLA_RESOLVED_ON_TIME: {
    points: 10,
    label: 'Resolved within SLA',
    description: 'Civic complaint successfully resolved within the allocated statutory SLA timeframe.',
  },
  SLA_RESOLVED_EARLY: {
    points: 15,
    label: 'Early Resolution Bonus',
    description: 'Civic complaint resolved significantly ahead of time (<= 50% of allocated SLA window).',
  },
  CRITICAL_CASE_RESOLVED: {
    points: 15,
    label: 'Critical Issue Resolved',
    description: 'High-urgency or critical emergency societal challenge resolved within SLA.',
  },
  ESCALATED_CASE_RESOLVED: {
    points: 10,
    label: 'Escalated Case Resolved',
    description: 'Senior or assigned authority successfully intervened and resolved an escalated civic bottleneck.',
  },
  EVIDENCE_AFTER_VERIFIED: {
    points: 5,
    label: 'Verified AFTER Evidence',
    description: 'Official before/after photographic proof uploaded and verified on ground.',
  },
  CITIZEN_SATISFACTION_CONFIRMED: {
    points: 5,
    label: 'Citizen Satisfaction Confirmed',
    description: 'Citizen verified ground resolution with high satisfaction.',
  },
  SLA_BREACH_PENALTY: {
    points: -10,
    label: 'SLA Deadline Breached',
    description: 'Assigned complaint breached statutory resolution SLA without documented administrative extension.',
  },
  INACTION_ESCALATION_PENALTY: {
    points: -15,
    label: 'Inaction Escalation Penalty',
    description: 'Complaint automatically or manually escalated due to officer inactivity at assigned jurisdiction.',
  },
  INVALID_EVIDENCE_PENALTY: {
    points: -20,
    label: 'Invalid Evidence Sanction',
    description: 'False or invalid resolution documentation submitted, flagged for administrative inquiry.',
  },
};

export const PROMOTION_DISCLAIMER =
  'This is a system performance recommendation based on SLA compliance and verified civic resolutions, not an automatic statutory promotion. Official promotions remain subject to Departmental Promotion Committee (DPC) review, seniority rules, and applicable government regulations.';

/**
 * Calculate Performance Tier based on points, SLA compliance rate, and case volume
 */
export function calculatePerformanceTier(
  points: number,
  slaRate: number,
  resolvedCount: number
): PerformanceTier {
  if (points >= 300 && slaRate >= 95 && resolvedCount >= 5) {
    return 'Outstanding';
  }
  if (points >= 160 && slaRate >= 85 && resolvedCount >= 3) {
    return 'High Performer';
  }
  if (points >= 60 && slaRate >= 70) {
    return 'Reliable';
  }
  return 'Developing';
}

/**
 * Generate System Promotion / Recognition Recommendation
 */
export function generatePromotionRecommendation(
  tier: PerformanceTier,
  points: number,
  slaRate: number,
  resolvedCount: number,
  escalatedCount: number,
  warningsCount: number
): PromotionRecommendation {
  if (tier === 'Outstanding') {
    return {
      status: 'Eligible for Performance Recognition',
      summary: `Outstanding public service record (${points} pts, ${slaRate.toFixed(1)}% SLA compliance across ${resolvedCount} resolved cases). Recommended for State-level merit citation and accelerated promotion review.`,
      disclaimer: PROMOTION_DISCLAIMER,
    };
  }

  if (tier === 'High Performer') {
    return {
      status: 'Recommended for Departmental Review',
      summary: `High performer with robust track record (${points} pts, ${slaRate.toFixed(1)}% SLA compliance). Recommended for departmental recognition and advanced responsibility assignment.`,
      disclaimer: PROMOTION_DISCLAIMER,
    };
  }

  if (warningsCount > 0 || (escalatedCount > 2 && slaRate < 65) || (resolvedCount > 2 && slaRate < 50)) {
    return {
      status: 'Needs Performance Improvement',
      summary: `Performance requires improvement due to lower SLA compliance (${slaRate.toFixed(1)}%) or multiple escalated bottlenecks (${escalatedCount} escalations). Close administrative monitoring advised.`,
      disclaimer: PROMOTION_DISCLAIMER,
    };
  }

  return {
    status: 'Standard Monitoring',
    summary: `Officer maintains reliable baseline operational delivery (${points} pts, ${slaRate.toFixed(1)}% SLA compliance). Meeting routine departmental performance standards.`,
    disclaimer: PROMOTION_DISCLAIMER,
  };
}

/**
 * Evaluate and award points when an officer marks a challenge as Resolved
 */
export async function evaluateChallengeResolutionPoints(
  challenge: Problem,
  officer: AuthUser,
  notes?: string
): Promise<{
  eventsRecorded: Array<{ ruleCode: PerformanceRuleCode; points: number }>;
  newTotalPoints: number;
}> {
  const eventsRecorded: Array<{ ruleCode: PerformanceRuleCode; points: number }> = [];

  // Check SLA compliance
  const now = new Date();
  const assignedAt = challenge.assignedAt ? new Date(challenge.assignedAt) : new Date(challenge.createdTimestamp || challenge.reportedAt || now);
  const slaDeadline = challenge.slaDeadline ? new Date(challenge.slaDeadline) : null;
  const isWithinSla = !slaDeadline || now.getTime() <= slaDeadline.getTime();

  const totalSlaMs = slaDeadline ? (slaDeadline.getTime() - assignedAt.getTime()) : (72 * 3600 * 1000);
  const elapsedMs = Math.max(0, now.getTime() - assignedAt.getTime());
  const isEarly = isWithinSla && totalSlaMs > 0 && (elapsedMs <= totalSlaMs * 0.5);

  const isCritical = challenge.priority === 'Critical' || challenge.severity === 'Critical';
  const isEscalatedCase = challenge.isEscalated || (challenge.escalationLevel && challenge.escalationLevel > 0);

  // 1. Base SLA compliance or Early Resolution
  if (isEarly) {
    const recorded = await Database.recordPerformanceEvent({
      officerId: officer.id,
      officerName: officer.fullName || officer.name,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      ruleCode: 'SLA_RESOLVED_EARLY',
      pointsChange: PERFORMANCE_RULES.SLA_RESOLVED_EARLY.points,
      reason: `Challenge resolved in ${Math.round(elapsedMs / 3600000)}h (within 50% of ${Math.round(totalSlaMs / 3600000)}h SLA). Early completion merit bonus awarded.`,
      calculatedBy: 'CiviNova Automated Performance Engine',
      metadata: { elapsedHours: Math.round(elapsedMs / 3600000), totalSlaHours: Math.round(totalSlaMs / 3600000), notes },
    });
    if (recorded) {
      eventsRecorded.push({ ruleCode: 'SLA_RESOLVED_EARLY', points: PERFORMANCE_RULES.SLA_RESOLVED_EARLY.points });
    }
  } else if (isWithinSla) {
    const recorded = await Database.recordPerformanceEvent({
      officerId: officer.id,
      officerName: officer.fullName || officer.name,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      ruleCode: 'SLA_RESOLVED_ON_TIME',
      pointsChange: PERFORMANCE_RULES.SLA_RESOLVED_ON_TIME.points,
      reason: `Challenge resolved within SLA timeframe (${Math.round(elapsedMs / 3600000)}h elapsed).`,
      calculatedBy: 'CiviNova Automated Performance Engine',
      metadata: { elapsedHours: Math.round(elapsedMs / 3600000), notes },
    });
    if (recorded) {
      eventsRecorded.push({ ruleCode: 'SLA_RESOLVED_ON_TIME', points: PERFORMANCE_RULES.SLA_RESOLVED_ON_TIME.points });
    }
  }

  // 2. Critical Issue Bonus
  if (isCritical && isWithinSla) {
    const recorded = await Database.recordPerformanceEvent({
      officerId: officer.id,
      officerName: officer.fullName || officer.name,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      ruleCode: 'CRITICAL_CASE_RESOLVED',
      pointsChange: PERFORMANCE_RULES.CRITICAL_CASE_RESOLVED.points,
      reason: `Critical urgency public health/safety challenge resolved within SLA window.`,
      calculatedBy: 'CiviNova Automated Performance Engine',
      metadata: { priority: challenge.priority, severity: challenge.severity },
    });
    if (recorded) {
      eventsRecorded.push({ ruleCode: 'CRITICAL_CASE_RESOLVED', points: PERFORMANCE_RULES.CRITICAL_CASE_RESOLVED.points });
    }
  }

  // 3. Escalated Case Resolution Bonus
  if (isEscalatedCase) {
    const recorded = await Database.recordPerformanceEvent({
      officerId: officer.id,
      officerName: officer.fullName || officer.name,
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      ruleCode: 'ESCALATED_CASE_RESOLVED',
      pointsChange: PERFORMANCE_RULES.ESCALATED_CASE_RESOLVED.points,
      reason: `Successfully intervened and resolved an escalated civic bottleneck at Level ${challenge.escalationLevel || 1}.`,
      calculatedBy: 'CiviNova Automated Performance Engine',
      metadata: { escalationLevel: challenge.escalationLevel },
    });
    if (recorded) {
      eventsRecorded.push({ ruleCode: 'ESCALATED_CASE_RESOLVED', points: PERFORMANCE_RULES.ESCALATED_CASE_RESOLVED.points });
    }
  }

  // Recalculate officer profile aggregates
  const profile = await Database.recalculateOfficerPerformance(officer.id);

  // Send Performance Notification to Officer
  if (eventsRecorded.length > 0) {
    const totalAdded = eventsRecorded.reduce((sum, e) => sum + e.points, 0);
    const notif: Notification = {
      id: `notif_pts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: `🎖️ +${totalAdded} Performance Points Earned`,
      message: `Your resolution for "${challenge.title}" earned +${totalAdded} performance points. Current Tier: ${profile.performanceTier} (${profile.performancePoints} pts).`,
      timestamp: 'Just now',
      read: false,
      type: 'success',
      problemId: challenge.id,
      targetRole: 'government',
    };
    await Database.addNotification(notif).catch(() => {});
  }

  return {
    eventsRecorded,
    newTotalPoints: profile.performancePoints,
  };
}

/**
 * Evaluate and award points when AFTER evidence is uploaded and accepted
 */
export async function evaluateEvidenceUploadPoints(
  challenge: Problem,
  officer: AuthUser,
  photoUrl: string,
  notes?: string
): Promise<boolean> {
  const recorded = await Database.recordPerformanceEvent({
    officerId: officer.id,
    officerName: officer.fullName || officer.name,
    challengeId: challenge.id,
    challengeTitle: challenge.title,
    ruleCode: 'EVIDENCE_AFTER_VERIFIED',
    pointsChange: PERFORMANCE_RULES.EVIDENCE_AFTER_VERIFIED.points,
    reason: `Verified AFTER photographic evidence uploaded and logged on-chain.`,
    calculatedBy: 'CiviNova Automated Performance Engine',
    metadata: { photoUrl, notes },
  });

  if (recorded) {
    await Database.recalculateOfficerPerformance(officer.id);
    return true;
  }
  return false;
}

/**
 * Record SLA Breach and Inaction Escalation penalties
 */
export async function evaluateEscalationPenalties(
  challenge: Problem,
  responsibleOfficerId?: string,
  responsibleOfficerName?: string
): Promise<void> {
  // If no explicit officer ID, look up the officer assigned to this challenge's jurisdiction
  let targetOfficerId = responsibleOfficerId;
  let targetOfficerName = responsibleOfficerName;

  if (!targetOfficerId) {
    const matchedOfficer = await Database.findOfficerForJurisdiction({
      district: challenge.assignedDistrict || challenge.district,
      subdivision: challenge.assignedSubdivision,
      block: challenge.assignedBlock,
      department: challenge.assignedDepartment || challenge.authorityDepartment,
      hierarchyLevel: challenge.currentAuthorityLevel || 'local',
    });
    if (matchedOfficer) {
      targetOfficerId = matchedOfficer.id;
      targetOfficerName = matchedOfficer.fullName || matchedOfficer.name;
    }
  }

  if (!targetOfficerId) {
    // No specific officer registered for this jurisdiction block yet
    return;
  }

  // 1. Record SLA Breach Penalty (-10)
  await Database.recordPerformanceEvent({
    officerId: targetOfficerId,
    officerName: targetOfficerName || 'Jurisdictional Officer',
    challengeId: challenge.id,
    challengeTitle: challenge.title,
    ruleCode: 'SLA_BREACH_PENALTY',
    pointsChange: PERFORMANCE_RULES.SLA_BREACH_PENALTY.points,
    reason: `Statutory SLA of ${challenge.slaHours || 72}h expired at Level ${challenge.currentAuthorityLevel || 'local'} without resolution.`,
    calculatedBy: 'CiviNova Automated Performance Engine',
    metadata: {
      slaHours: challenge.slaHours,
      authorityLevel: challenge.currentAuthorityLevel,
    },
  });

  // 2. Record Inaction Escalation Penalty (-15)
  await Database.recordPerformanceEvent({
    officerId: targetOfficerId,
    officerName: targetOfficerName || 'Jurisdictional Officer',
    challengeId: challenge.id,
    challengeTitle: challenge.title,
    ruleCode: 'INACTION_ESCALATION_PENALTY',
    pointsChange: PERFORMANCE_RULES.INACTION_ESCALATION_PENALTY.points,
    reason: `Complaint escalated up administrative hierarchy due to lack of resolution at assigned local/divisional desk.`,
    calculatedBy: 'CiviNova Automated Performance Engine',
    metadata: {
      fromLevel: challenge.currentAuthorityLevel,
      escalationLevel: challenge.escalationLevel,
    },
  });

  // Recalculate officer profile
  await Database.recalculateOfficerPerformance(targetOfficerId);
}
