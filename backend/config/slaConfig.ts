/**
 * Centralized SLA Configuration for CiviNova Civic Complaints
 * Configurable statutory response deadlines based on priority.
 */

export const DEFAULT_SLA_HOURS_BY_PRIORITY: Record<string, number> = {
  Critical: 24,
  High: 48,
  Medium: 72,
  Low: 120,
};

export type SlaStatus = 'ON_TIME' | 'DUE_SOON' | 'BREACHED' | 'COMPLETED';

/**
 * Calculates statutory SLA deadline given a complaint priority
 */
export function calculateSlaDeadline(
  priority = 'Medium',
  fromDate = new Date()
): { slaHours: number; slaDeadline: string } {
  const normPriority = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
  const slaHours = DEFAULT_SLA_HOURS_BY_PRIORITY[normPriority] || DEFAULT_SLA_HOURS_BY_PRIORITY.Medium;
  const deadline = new Date(fromDate.getTime() + slaHours * 3600 * 1000);

  return {
    slaHours,
    slaDeadline: deadline.toISOString(),
  };
}

/**
 * Evaluates the current SLA state of a complaint
 */
export function calculateSlaStatus(
  slaDeadline?: string | null,
  status?: string,
  resolvedAt?: string | null
): SlaStatus {
  const normStatus = (status || '').toLowerCase();
  const isResolvedOrClosed = [
    'resolved',
    'verified',
    'impact measured',
    'closed',
    'resolution submitted',
  ].includes(normStatus);

  if (isResolvedOrClosed) {
    if (slaDeadline && resolvedAt) {
      const deadlineTime = new Date(slaDeadline).getTime();
      const resolvedTime = new Date(resolvedAt).getTime();
      if (resolvedTime > deadlineTime) return 'BREACHED';
    }
    return 'COMPLETED';
  }

  if (!slaDeadline) return 'ON_TIME';

  const now = Date.now();
  const deadlineTime = new Date(slaDeadline).getTime();

  if (now > deadlineTime) {
    return 'BREACHED';
  }

  // If due within 12 hours
  const hoursRemaining = (deadlineTime - now) / (3600 * 1000);
  if (hoursRemaining <= 12) {
    return 'DUE_SOON';
  }

  return 'ON_TIME';
}

/**
 * Returns a human-friendly SLA badge label
 */
export function getSlaRemainingLabel(
  slaDeadline?: string | null,
  slaStatus?: SlaStatus
): { label: string; urgency: 'normal' | 'soon' | 'breached' | 'completed' } {
  if (slaStatus === 'COMPLETED') {
    return { label: 'Completed on time', urgency: 'completed' };
  }

  if (slaStatus === 'BREACHED') {
    return { label: 'SLA Breached', urgency: 'breached' };
  }

  if (!slaDeadline) {
    return { label: 'On Track', urgency: 'normal' };
  }

  const now = Date.now();
  const deadlineTime = new Date(slaDeadline).getTime();
  const diffMs = deadlineTime - now;

  if (diffMs <= 0) {
    return { label: 'SLA Breached', urgency: 'breached' };
  }

  const hours = Math.floor(diffMs / (3600 * 1000));
  const days = Math.floor(hours / 24);

  if (hours <= 1) {
    const mins = Math.max(1, Math.floor(diffMs / (60 * 1000)));
    return { label: `Due in ${mins}m`, urgency: 'soon' };
  }

  if (hours <= 12) {
    return { label: `Due in ${hours} hours`, urgency: 'soon' };
  }

  if (hours <= 24) {
    return { label: 'Due today', urgency: 'soon' };
  }

  if (days === 1) {
    return { label: 'Due tomorrow', urgency: 'normal' };
  }

  return { label: `Due in ${days} days`, urgency: 'normal' };
}
