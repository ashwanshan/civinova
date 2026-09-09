import { Database } from '../database/db';
import { Problem, GovernmentHierarchyLevel, EscalationRecord, Notification } from '../../frontend/types';
import { getHierarchyRouting } from '../../frontend/data/locationData';
import { AuthUser } from '../auth/auth';
import { evaluateEscalationPenalties } from './performanceEngine';

export interface EscalationSweepResult {
  scanned: number;
  escalated: number;
  skipped: number;
  details: Array<{
    challengeId: string;
    title: string;
    fromLevel: GovernmentHierarchyLevel;
    toLevel: GovernmentHierarchyLevel;
    fromAuthority: string;
    toAuthority: string;
    reason: string;
  }>;
}

/**
 * Determine the next administrative tier in Jharkhand government hierarchy
 * Hierarchy: Local (Level 0) -> Subdivision / SDO (Level 1) -> District / DC (Level 2) -> State Authority (Level 3)
 */
export function determineNextEscalationTier(challenge: Problem): {
  nextLevel: GovernmentHierarchyLevel;
  nextAuthority: string;
  nextSlaHours: number;
  reason: string;
} | null {
  const currentLevel = (challenge.currentAuthorityLevel || 'local') as GovernmentHierarchyLevel;
  const district = challenge.assignedDistrict || challenge.district || 'Ranchi';
  const subdivision = challenge.assignedSubdivision || 'Sadar';
  const department = challenge.assignedDepartment || challenge.authorityDepartment || challenge.category || 'Civic Works';

  // Get full hierarchy routing metadata
  const routing = getHierarchyRouting(district, challenge.assignedBlock || challenge.village, challenge.category, challenge.severity);

  if (currentLevel === 'local') {
    const nextAuthority = routing.sdoAuthority || `Sub-Divisional Officer (SDO/SDM), ${subdivision} Division`;
    return {
      nextLevel: 'subdivision',
      nextAuthority,
      nextSlaHours: 48,
      reason: `SLA of ${challenge.slaHours || 72}h expired at Local/Field Authority with no resolution. Escalated to Sub-Divisional Officer (SDO/SDM).`,
    };
  }

  if (currentLevel === 'subdivision') {
    const nextAuthority = routing.dcAuthority || `Deputy Commissioner / District Magistrate (DC/DM), ${district} District Administration`;
    return {
      nextLevel: 'district',
      nextAuthority,
      nextSlaHours: 48,
      reason: `SLA expired at Subdivision level (${subdivision}). Escalated to Deputy Commissioner (DC/DM) for administrative intervention.`,
    };
  }

  if (currentLevel === 'district') {
    const nextAuthority = routing.stateAuthority || `State Level Directorate, Department of ${department}, Government of Jharkhand`;
    return {
      nextLevel: 'state',
      nextAuthority,
      nextSlaHours: 72,
      reason: `District SLA exceeded. Unresolved critical civic complaint escalated to State Authority / Departmental Directorate.`,
    };
  }

  // Already at State level - apex tier
  return null;
}

/**
 * Run an automatic escalation sweep across all active complaints
 * Checks SLA deadlines and advances complaints up the administrative hierarchy
 */
export async function runEscalationSweep(): Promise<EscalationSweepResult> {
  const pending = await Database.getEscalationPendingChallenges();
  const result: EscalationSweepResult = {
    scanned: pending.length,
    escalated: 0,
    skipped: 0,
    details: [],
  };

  const now = new Date();

  for (const challenge of pending) {
    try {
      const currentLevel = (challenge.currentAuthorityLevel || 'local') as GovernmentHierarchyLevel;
      const nextTier = determineNextEscalationTier(challenge);

      if (!nextTier) {
        // Already at State level - mark critical escalation flag if not done
        if (!challenge.isEscalated) {
          await Database.updateStatus(
            challenge.id,
            challenge.status,
            'State Escalation Monitor',
            'Apex State Authority SLA review: flagged as critical statewide priority.'
          );
        }
        result.skipped++;
        continue;
      }

      const escalationId = `esc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const fromAuth = challenge.currentAuthority || challenge.assignedAuthority || 'Field Authority';

      const escalationRecord: EscalationRecord = {
        id: escalationId,
        escalatedAt: now.toISOString(),
        timestamp: now.toISOString(),
        fromLevel: currentLevel,
        toLevel: nextTier.nextLevel,
        fromAuthority: fromAuth,
        toAuthority: nextTier.nextAuthority,
        reason: nextTier.reason,
        autoEscalated: true,
        triggeredBy: 'Automated Hierarchy SLA Watchdog',
        actor: 'Automated Hierarchy SLA Watchdog',
        notes: `Automatic SLA violation detected at ${now.toLocaleString('en-IN')}. Action reassigned up the administrative ladder.`,
      };

      const newDeadline = new Date(now.getTime() + nextTier.nextSlaHours * 3600 * 1000);

      const updated = await Database.escalateChallenge(
        challenge.id,
        escalationRecord,
        newDeadline,
        nextTier.nextLevel,
        nextTier.nextAuthority
      );

      if (updated) {
        result.escalated++;
        result.details.push({
          challengeId: challenge.id,
          title: challenge.title,
          fromLevel: currentLevel,
          toLevel: nextTier.nextLevel,
          fromAuthority: fromAuth,
          toAuthority: nextTier.nextAuthority,
          reason: nextTier.reason,
        });

        // 1. Notification to citizen
        if (challenge.citizenId) {
          const citizenNotif: Notification = {
            id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            title: `Complaint Escalated: ${nextTier.nextLevel.toUpperCase()} Authority`,
            message: `Your complaint "${challenge.title}" in ${challenge.district} was escalated to ${nextTier.nextAuthority} due to SLA expiration. New resolution window: ${nextTier.nextSlaHours}h.`,
            timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read: false,
            type: 'alert',
            problemId: challenge.id,
            targetRole: 'citizen',
          };
          await Database.addNotification(citizenNotif).catch(() => {});
        }

        // 2. Notification to senior government officers
        const govtNotif: Notification = {
          id: `notif_g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: `🚨 Escalated Case Reached ${nextTier.nextLevel.toUpperCase()}`,
          message: `Complaint #${challenge.id} "${challenge.title}" (${challenge.district}) has exceeded SLA at ${fromAuth} and reached ${nextTier.nextAuthority}.`,
          timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
          type: 'alert',
          problemId: challenge.id,
          targetRole: 'government',
        };
        await Database.addNotification(govtNotif).catch(() => {});

        // 3. Performance Penalty: Record SLA Breach & Inaction Escalation in Performance Ledger
        await evaluateEscalationPenalties(challenge).catch((penaltyErr) => {
          console.warn('[Escalation Engine] Penalty evaluation warning:', penaltyErr);
        });
      }
    } catch (err) {
      console.error(`[Escalation Engine] Error escalating challenge ${challenge.id}:`, err);
      result.skipped++;
    }
  }

  return result;
}

/**
 * Manual escalation of a complaint by an authorized senior government officer
 */
export async function manualEscalateChallenge(
  challengeId: string,
  actorUser: AuthUser,
  reason: string,
  notes?: string
): Promise<Problem | null> {
  const challenge = await Database.getChallengeById(challengeId);
  if (!challenge) {
    throw new Error(`Challenge with ID '${challengeId}' not found.`);
  }

  const nextTier = determineNextEscalationTier(challenge);
  if (!nextTier) {
    throw new Error(`Complaint is already at the highest State administrative authority level.`);
  }

  const now = new Date();
  const escalationId = `esc_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const fromAuth = challenge.currentAuthority || challenge.assignedAuthority || 'Field Authority';

  const escalationRecord: EscalationRecord = {
    id: escalationId,
    escalatedAt: now.toISOString(),
    timestamp: now.toISOString(),
    fromLevel: (challenge.currentAuthorityLevel || 'local') as GovernmentHierarchyLevel,
    toLevel: nextTier.nextLevel,
    fromAuthority: fromAuth,
    toAuthority: nextTier.nextAuthority,
    reason: reason || 'Manual Administrative Escalation by Senior Authority',
    autoEscalated: false,
    triggeredBy: `${actorUser.fullName || actorUser.name} (${actorUser.designation || 'Senior Officer'})`,
    actor: `${actorUser.fullName || actorUser.name} (${actorUser.designation || 'Senior Officer'})`,
    notes: notes || `Direct administrative escalation initiated by ${actorUser.fullName || actorUser.name}.`,
  };

  const newDeadline = new Date(now.getTime() + nextTier.nextSlaHours * 3600 * 1000);

  const updated = await Database.escalateChallenge(
    challenge.id,
    escalationRecord,
    newDeadline,
    nextTier.nextLevel,
    nextTier.nextAuthority
  );

  if (updated && challenge.citizenId) {
    const notif: Notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: `Complaint Escalated by Senior Authority`,
      message: `Your complaint "${challenge.title}" was reviewed and escalated to ${nextTier.nextAuthority} by ${actorUser.fullName || actorUser.name}.`,
      timestamp: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      type: 'info',
      problemId: challenge.id,
      targetRole: 'citizen',
    };
    await Database.addNotification(notif).catch(() => {});
  }

  // Performance Penalty on previous authority for inaction
  await evaluateEscalationPenalties(challenge).catch((err) => {
    console.warn('[Manual Escalation] Penalty evaluation warning:', err);
  });

  return updated;
}

/**
 * Background Escalation Scheduler
 */
let schedulerTimer: NodeJS.Timeout | null = null;

export function startEscalationScheduler(intervalMs = 60000): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
  }

  console.log(`⏱️ [CIVINOVA Escalation Engine] Starting background SLA watchdog (interval: ${intervalMs / 1000}s)...`);

  schedulerTimer = setInterval(async () => {
    try {
      const res = await runEscalationSweep();
      if (res.escalated > 0) {
        console.log(`🚨 [CIVINOVA Escalation Engine] Escalated ${res.escalated} overdue civic complaints.`);
      }
    } catch (err) {
      console.warn('[CIVINOVA Escalation Engine] Sweep warning:', err);
    }
  }, intervalMs);
}

export function stopEscalationScheduler(): void {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    console.log('🛑 [CIVINOVA Escalation Engine] Background scheduler stopped.');
  }
}
