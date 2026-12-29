import type { FeeBreakdown, Guide, Permit, PermitStatus, Trail } from '../types/trailpass';

export function computeGuidesRequired(hikerCount: number, maxHikersPerGuide: number): number {
  if (!Number.isFinite(hikerCount) || hikerCount <= 0) {
    return 0;
  }
  const safeRatio = Math.max(1, Math.floor(maxHikersPerGuide));
  return Math.ceil(Math.floor(hikerCount) / safeRatio);
}

export function getRemainingSlots(trail: Pick<Trail, 'dailyCap' | 'bookedToday' | 'status'>): number {
  if (trail.status === 'Closed') {
    return 0;
  }
  return Math.max(0, trail.dailyCap - trail.bookedToday);
}

export function calculateClimbFees(
  trail: Pick<
    Trail,
    'environmentalFee' | 'lguPermitFee' | 'denrFee' | 'maxHikersPerGuide' | 'estimatedDays'
  >,
  guideDailyRate: number,
  hikerCount: number
): FeeBreakdown {
  const count = Math.max(0, Math.floor(hikerCount));
  const days = Math.max(1, Math.floor(trail.estimatedDays));
  const guidesRequired = computeGuidesRequired(count, trail.maxHikersPerGuide);
  const environmentalSubtotal = count * trail.environmentalFee;
  const lguSubtotal = count * trail.lguPermitFee;
  const denrSubtotal = count * trail.denrFee;
  const guideSubtotal = guidesRequired * Math.max(0, guideDailyRate) * days;

  return {
    hikerCount: count,
    estimatedDays: days,
    guidesRequired,
    environmentalSubtotal,
    lguSubtotal,
    denrSubtotal,
    guideSubtotal,
    totalFee: environmentalSubtotal + lguSubtotal + denrSubtotal + guideSubtotal,
  };
}

export function generatePermitCode(trailId: string, climbDate: string, seedIndex: number): string {
  const prefix = trailId
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const datePart = climbDate.replace(/-/g, '').slice(2, 8) || '000000';
  const seq = String(Math.abs(Math.floor(seedIndex)) % 10000).padStart(4, '0');
  return `TP-${prefix}-${datePart}-${seq}`;
}

export function canTransitionPermitStatus(current: PermitStatus, next: PermitStatus): boolean {
  const transitions: Record<PermitStatus, PermitStatus[]> = {
    Pending: ['Confirmed', 'Cancelled'],
    Confirmed: ['Active', 'Cancelled'],
    Active: ['Completed'],
    Completed: [],
    Cancelled: [],
  };
  return transitions[current].includes(next);
}

export function filterEligibleGuides(guides: Guide[], hikerCount: number, municipality?: string): Guide[] {
  return guides.filter((g) => {
    if (g.verificationStatus !== 'Verified') return false;
    if (g.availability !== 'Available') return false;
    if (municipality && g.municipality.toLowerCase() !== municipality.toLowerCase()) {
      return g.maxGroupSize >= Math.min(hikerCount, g.maxGroupSize);
    }
    return true;
  });
}

export function validateBookingInput(input: {
  trail: Trail | undefined;
  guide: Guide | undefined;
  leadHikerName: string;
  emergencyContact: string;
  climbDate: string;
  hikerCount: number;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!input.trail) {
    errors.trail = 'Select a trail before booking.';
  } else if (input.trail.status === 'Closed') {
    errors.trail = 'This trail is currently closed by the LGU.';
  } else {
    const remaining = getRemainingSlots(input.trail);
    if (input.hikerCount < 1) {
      errors.hikerCount = 'At least 1 hiker is required.';
    } else if (input.hikerCount > remaining) {
      errors.hikerCount = `Only ${remaining} slot${remaining === 1 ? '' : 's'} remaining for this trail.`;
    }
  }

  if (!input.guide || input.guide.verificationStatus !== 'Verified') {
    errors.guide = 'Select an LGU-verified accredited guide.';
  }

  const cleanName = input.leadHikerName.trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.leadHikerName = 'Enter the lead hiker full name (2–80 characters).';
  }

  const cleanEmergency = input.emergencyContact.trim();
  if (cleanEmergency.length < 5 || cleanEmergency.length > 100) {
    errors.emergencyContact = 'Enter an emergency contact name and mobile number.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.climbDate)) {
    errors.climbDate = 'Choose a valid climb date.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function formatPhp(amount: number): string {
  return `₱${Math.round(amount).toLocaleString('en-PH')}`;
}

export function buildPermitQrPayload(permit: Permit): string {
  return JSON.stringify({
    v: 1,
    code: permit.permitCode,
    trail: permit.trailId,
    lead: permit.leadHikerName,
    date: permit.climbDate,
    pax: permit.hikerCount,
    guide: permit.guideName,
    status: permit.status,
  });
}

export function buildVisitorCsv(permits: Permit[]): string {
  const header = [
    'Permit Code',
    'Trail',
    'Lead Hiker',
    'Climb Date',
    'Hikers',
    'Guides Required',
    'Guide Assigned',
    'Total Fee (PHP)',
    'Status',
    'Check-In',
    'Check-Out',
  ];

  const escapeCell = (value: string | number | undefined) => {
    const str = String(value ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = permits.map((p) =>
    [
      p.permitCode,
      p.trailName,
      p.leadHikerName,
      p.climbDate,
      p.hikerCount,
      p.guidesRequired,
      p.guideName,
      p.totalFee,
      p.status,
      p.checkInAt ?? '',
      p.checkOutAt ?? '',
    ]
      .map(escapeCell)
      .join(',')
  );

  return [header.join(','), ...rows].join('\n');
}

export function computeTrailAnalytics(trails: Trail[], permits: Permit[]) {
  const activePermits = permits.filter((p) => p.status !== 'Cancelled');
  const byTrail = trails.map((trail) => {
    const trailPermits = activePermits.filter((p) => p.trailId === trail.id);
    const bookedHikers = trailPermits.reduce((sum, p) => sum + p.hikerCount, 0);
    const revenue = trailPermits.reduce((sum, p) => sum + p.totalFee, 0);
    const utilizationPct = trail.dailyCap > 0 ? Math.min(100, Math.round((trail.bookedToday / trail.dailyCap) * 100)) : 0;
    return {
      trailId: trail.id,
      name: trail.name.replace(/^Mt\. Apo — /, 'Mt. Apo '),
      shortName: trail.peak,
      bookedToday: trail.bookedToday,
      dailyCap: trail.dailyCap,
      permitHikers: bookedHikers,
      revenue,
      utilizationPct,
      status: trail.status,
    };
  });

  const totalHikersToday = trails.reduce((sum, t) => sum + t.bookedToday, 0);
  const totalCapToday = trails.reduce((sum, t) => sum + (t.status === 'Closed' ? 0 : t.dailyCap), 0);
  const totalFeeVolume = activePermits.reduce((sum, p) => sum + p.totalFee, 0);
  const openTrailCount = trails.filter((t) => t.status === 'Open').length;

  return {
    byTrail,
    totalHikersToday,
    totalCapToday,
    totalFeeVolume,
    openTrailCount,
    activePermitCount: activePermits.length,
  };
}
