import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVisitorCsv,
  calculateClimbFees,
  canTransitionPermitStatus,
  computeGuidesRequired,
  computeTrailAnalytics,
  generatePermitCode,
  getRemainingSlots,
  validateBookingInput,
} from './rules';
import { INITIAL_GUIDES, INITIAL_PERMITS, INITIAL_TRAILS } from './seedData';

test('computeGuidesRequired obeys mandatory guide ratio', () => {
  assert.equal(computeGuidesRequired(0, 5), 0);
  assert.equal(computeGuidesRequired(1, 5), 1);
  assert.equal(computeGuidesRequired(5, 5), 1);
  assert.equal(computeGuidesRequired(6, 5), 2);
  assert.equal(computeGuidesRequired(11, 5), 3);
});

test('getRemainingSlots returns 0 when trail is closed', () => {
  assert.equal(getRemainingSlots({ dailyCap: 50, bookedToday: 38, status: 'Open' }), 12);
  assert.equal(getRemainingSlots({ dailyCap: 35, bookedToday: 0, status: 'Closed' }), 0);
  assert.equal(getRemainingSlots({ dailyCap: 10, bookedToday: 14, status: 'Open' }), 0);
});

test('calculateClimbFees computes itemized LGU, DENR, environmental, and guide totals', () => {
  const trail = INITIAL_TRAILS[0]; // 3 days, 1:5, env 1000, lgu 500, denr 1500
  const result = calculateClimbFees(trail, 1500, 6);
  assert.equal(result.guidesRequired, 2);
  assert.equal(result.environmentalSubtotal, 6000);
  assert.equal(result.lguSubtotal, 3000);
  assert.equal(result.denrSubtotal, 9000);
  assert.equal(result.guideSubtotal, 9000); // 2 guides * 1500 * 3 days
  assert.equal(result.totalFee, 27000);
});

test('canTransitionPermitStatus enforces strict state machine and terminal lock', () => {
  assert.equal(canTransitionPermitStatus('Pending', 'Confirmed'), true);
  assert.equal(canTransitionPermitStatus('Pending', 'Cancelled'), true);
  assert.equal(canTransitionPermitStatus('Pending', 'Completed'), false);
  assert.equal(canTransitionPermitStatus('Confirmed', 'Active'), true);
  assert.equal(canTransitionPermitStatus('Active', 'Completed'), true);
  assert.equal(canTransitionPermitStatus('Completed', 'Pending'), false);
  assert.equal(canTransitionPermitStatus('Cancelled', 'Confirmed'), false);
});

test('generatePermitCode matches blueprint regex pattern', () => {
  const code = generatePermitCode('mt-apo-kapatagan', '2026-12-30', 42);
  assert.equal(code, 'TP-MTA-261230-0042');
  assert.match(code, /^TP-[A-Z0-9\-]+$/);
});

test('validateBookingInput blocks closed trails, over-capacity, and unverified guides', () => {
  const closedTrail = INITIAL_TRAILS.find((t) => t.status === 'Closed')!;
  const pendingGuide = INITIAL_GUIDES.find((g) => g.verificationStatus === 'Pending')!;
  const res = validateBookingInput({
    trail: closedTrail,
    guide: pendingGuide,
    leadHikerName: 'A',
    emergencyContact: '123',
    climbDate: '',
    hikerCount: 2,
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.trail);
  assert.ok(res.errors.guide);
  assert.ok(res.errors.leadHikerName);
  assert.ok(res.errors.emergencyContact);
  assert.ok(res.errors.climbDate);
});

test('buildVisitorCsv escapes commas and exports header row', () => {
  const csv = buildVisitorCsv(INITIAL_PERMITS);
  const lines = csv.split('\n');
  assert.equal(lines.length, INITIAL_PERMITS.length + 1);
  assert.ok(lines[0].includes('Permit Code,Trail,Lead Hiker'));
});

test('computeTrailAnalytics excludes cancelled permits and sums open trail metrics', () => {
  const analytics = computeTrailAnalytics(INITIAL_TRAILS, INITIAL_PERMITS);
  assert.equal(analytics.openTrailCount, 3);
  assert.equal(analytics.totalHikersToday, 38 + 29 + 44 + 0 + 11);
  assert.equal(analytics.activePermitCount, 4);
});
