/**
 * Centralized SLA Helper for CiviNova Frontend
 */

export type SlaStatus = 'ON_TIME' | 'DUE_SOON' | 'BREACHED' | 'COMPLETED';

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

  const hoursRemaining = (deadlineTime - now) / (3600 * 1000);
  if (hoursRemaining <= 12) {
    return 'DUE_SOON';
  }

  return 'ON_TIME';
}

export function getSlaRemainingLabel(
  slaDeadline?: string | null,
  status?: string
): { label: string; urgency: 'normal' | 'soon' | 'breached' | 'completed' } {
  const slaStatus = calculateSlaStatus(slaDeadline, status);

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
