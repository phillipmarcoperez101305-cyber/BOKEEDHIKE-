import { useMemo, useState } from 'react';
import { Minus, Plus, ShieldCheck, X } from 'lucide-react';
import {
  calculateClimbFees,
  formatPhp,
  getRemainingSlots,
  validateBookingInput,
} from '../lib/rules';
import type { Guide, Trail } from '../types/trailpass';

interface BookingModalProps {
  trails: Trail[];
  guides: Guide[];
  initialTrailId: string;
  onClose: () => void;
  onConfirmBooking: (payload: {
    trail: Trail;
    guide: Guide;
    climbDate: string;
    hikerCount: number;
    leadHikerName: string;
    emergencyContact: string;
    notes: string;
  }) => void;
}

export function BookingModal({
  trails,
  guides,
  initialTrailId,
  onClose,
  onConfirmBooking,
}: BookingModalProps) {
  const verifiedGuides = useMemo(
    () => guides.filter((g) => g.verificationStatus === 'Verified'),
    [guides]
  );

  const [trailId, setTrailId] = useState(
    initialTrailId || trails.find((t) => t.status !== 'Closed')?.id || trails[0]?.id || ''
  );
  const [guideId, setGuideId] = useState(
    verifiedGuides.find((g) => g.availability === 'Available')?.id || verifiedGuides[0]?.id || ''
  );
  const [climbDate, setClimbDate] = useState('2026-12-30');
  const [hikerCount, setHikerCount] = useState(2);
  const [leadHikerName, setLeadHikerName] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedTrail = trails.find((t) => t.id === trailId);
  const selectedGuide = verifiedGuides.find((g) => g.id === guideId);

  const remainingSlots = selectedTrail ? getRemainingSlots(selectedTrail) : 0;
  const fees = selectedTrail
    ? calculateClimbFees(selectedTrail, selectedGuide?.dailyRate ?? 0, hikerCount)
    : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validateBookingInput({
      trail: selectedTrail,
      guide: selectedGuide,
      leadHikerName,
      emergencyContact,
      climbDate,
      hikerCount,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    onConfirmBooking({
      trail: selectedTrail!,
      guide: selectedGuide!,
      climbDate,
      hikerCount,
      leadHikerName: leadHikerName.trim(),
      emergencyContact: emergencyContact.trim(),
      notes: notes.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E0E5DF] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E0E5DF] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="booking-modal-title"
              className="font-display text-xl font-semibold text-[#18201B]"
            >
              Book Climb Permit
            </h2>
            <p className="text-xs text-[#66736A] mt-0.5">
              Fee calculator, mandatory guide ratio, and offline QR pass issuance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#4D5951] hover:bg-[#EFF2EE] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="trailpass-booking-form"
          onSubmit={handleSubmit}
          className="overflow-y-auto px-6 py-5 space-y-5 flex-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#18201B]">Trail</span>
              <select
                value={trailId}
                onChange={(e) => {
                  setTrailId(e.target.value);
                  setErrors((prev) => ({ ...prev, trail: '', hikerCount: '' }));
                }}
                className="w-full min-h-[44px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
              >
                {trails.map((trail) => (
                  <option key={trail.id} value={trail.id} disabled={trail.status === 'Closed'}>
                    {trail.name} ({trail.status} · {getRemainingSlots(trail)} left)
                  </option>
                ))}
              </select>
              {errors.trail && <span className="text-xs text-[#B91C1C]">{errors.trail}</span>}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#18201B]">Climb Date</span>
              <input
                type="date"
                value={climbDate}
                onChange={(e) => {
                  setClimbDate(e.target.value);
                  setErrors((prev) => ({ ...prev, climbDate: '' }));
                }}
                className="w-full min-h-[44px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] tabular-nums focus:outline-none focus:border-[#1B4332]"
              />
              {errors.climbDate && (
                <span className="text-xs text-[#B91C1C]">{errors.climbDate}</span>
              )}
            </label>
          </div>

          {/* Hiker Stepper + Ratio Notice */}
          <div className="bg-[#F6F7F5] border border-[#E0E5DF] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#18201B]">Number of Hikers</p>
              <p className="text-xs text-[#66736A] mt-0.5 tabular-nums">
                {selectedTrail
                  ? `${remainingSlots} slots remaining · Mandatory 1 guide per ${selectedTrail.maxHikersPerGuide} hikers`
                  : 'Select a trail'}
              </p>
              {errors.hikerCount && (
                <p className="text-xs text-[#B91C1C] mt-1">{errors.hikerCount}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease hikers"
                onClick={() => setHikerCount((c) => Math.max(1, c - 1))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] hover:bg-[#EFF2EE] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                className="font-mono text-lg font-semibold text-[#18201B] w-8 text-center tabular-nums"
                data-testid="hiker-count-value"
              >
                {hikerCount}
              </span>
              <button
                type="button"
                aria-label="Increase hikers"
                onClick={() => setHikerCount((c) => Math.min(Math.max(1, remainingSlots), c + 1))}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] hover:bg-[#EFF2EE] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Guide Picker */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-[#18201B] flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
              Select Accredited Guide ({fees?.guidesRequired ?? 1} required)
            </legend>
            {verifiedGuides.length === 0 ? (
              <p className="text-sm text-[#B91C1C]">
                No LGU-verified guides available right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {verifiedGuides.map((guide) => {
                  const selected = guide.id === guideId;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => {
                        setGuideId(guide.id);
                        setErrors((prev) => ({ ...prev, guide: '' }));
                      }}
                      className={`text-left p-3 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                        selected
                          ? 'border-[#1B4332] bg-[#E9F0EC]/60'
                          : 'border-[#E0E5DF] bg-white hover:border-[#C2CBC1]'
                      }`}
                    >
                      {guide.avatarUrl ? (
                        <img
                          src={guide.avatarUrl}
                          alt={guide.fullName}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-[#EFF2EE] text-[#1B4332] font-display text-xs font-semibold flex items-center justify-center shrink-0">
                          {guide.fullName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#18201B] truncate">
                          {guide.fullName}
                        </p>
                        <p className="text-xs text-[#66736A] truncate tabular-nums">
                          {formatPhp(guide.dailyRate)}/day · {guide.availability}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {errors.guide && <span className="text-xs text-[#B91C1C]">{errors.guide}</span>}
          </fieldset>

          {/* Hiker Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#18201B]">Lead Hiker Full Name</span>
              <input
                type="text"
                value={leadHikerName}
                onChange={(e) => {
                  setLeadHikerName(e.target.value);
                  setErrors((prev) => ({ ...prev, leadHikerName: '' }));
                }}
                placeholder="e.g., Marco Santos"
                maxLength={80}
                className="w-full min-h-[44px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
              />
              {errors.leadHikerName && (
                <span className="text-xs text-[#B91C1C]">{errors.leadHikerName}</span>
              )}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#18201B]">Emergency Contact</span>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => {
                  setEmergencyContact(e.target.value);
                  setErrors((prev) => ({ ...prev, emergencyContact: '' }));
                }}
                placeholder="Name · 0917-555-0123"
                maxLength={100}
                className="w-full min-h-[44px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
              />
              {errors.emergencyContact && (
                <span className="text-xs text-[#B91C1C]">{errors.emergencyContact}</span>
              )}
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#18201B]">Trailhead Notes (Optional)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred jump-off time or porter request"
              maxLength={240}
              className="w-full min-h-[44px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
            />
          </label>

          {/* Fee Calculator Breakdown */}
          {fees && selectedTrail && (
            <div className="bg-[#F6F7F5] border border-[#E0E5DF] rounded-xl p-4 space-y-1.5 text-sm">
              <p className="font-display font-semibold text-[#18201B] pb-1">
                Itemized Climb Fee Breakdown
              </p>
              <div className="flex justify-between text-[#4D5951]">
                <span>
                  Environmental Fee ({formatPhp(selectedTrail.environmentalFee)} × {fees.hikerCount})
                </span>
                <span className="font-mono tabular-nums">
                  {formatPhp(fees.environmentalSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#4D5951]">
                <span>
                  LGU Permit Fee ({formatPhp(selectedTrail.lguPermitFee)} × {fees.hikerCount})
                </span>
                <span className="font-mono tabular-nums">{formatPhp(fees.lguSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#4D5951]">
                <span>
                  DENR Entry Fee ({formatPhp(selectedTrail.denrFee)} × {fees.hikerCount})
                </span>
                <span className="font-mono tabular-nums">{formatPhp(fees.denrSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#4D5951]">
                <span>
                  Guide Fee ({fees.guidesRequired} guide{fees.guidesRequired > 1 ? 's' : ''} ×{' '}
                  {formatPhp(selectedGuide?.dailyRate ?? 0)} × {fees.estimatedDays}d)
                </span>
                <span className="font-mono tabular-nums">{formatPhp(fees.guideSubtotal)}</span>
              </div>
            </div>
          )}
        </form>

        {/* Pinned Total & Submit Footer */}
        <div className="px-6 py-4 border-t border-[#E0E5DF] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] text-[#66736A]">Total Estimated Fee</p>
            <p
              className="font-mono text-xl font-semibold text-[#1B4332] tabular-nums leading-tight"
              data-testid="booking-total-fee"
            >
              {fees ? formatPhp(fees.totalFee) : '₱0'}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#4D5951] hover:text-[#18201B] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="trailpass-booking-form"
              disabled={!selectedTrail || selectedTrail.status === 'Closed'}
              className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] disabled:bg-[#C5CEC4] disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              Generate QR Permit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
