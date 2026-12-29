import { useMemo, useState } from 'react';
import { Check, LogIn, LogOut, QrCode, Search } from 'lucide-react';
import type { Guide, GuideAvailability, Permit } from '../types/trailpass';
import {
  GuideAvailabilityLabel,
  PermitStatusLabel,
  VerificationStatusLabel,
} from './StatusBadge';

interface GuideDeskViewProps {
  guides: Guide[];
  permits: Permit[];
  onUpdateAvailability: (guideId: string, availability: GuideAvailability) => void;
  onAcceptPermit: (permitId: string) => void;
  onCheckInPermit: (permitId: string) => void;
  onCheckOutPermit: (permitId: string) => void;
}

const AVAILABILITY_STATES: GuideAvailability[] = ['Available', 'On Climb', 'Unavailable'];

export function GuideDeskView({
  guides,
  permits,
  onUpdateAvailability,
  onAcceptPermit,
  onCheckInPermit,
  onCheckOutPermit,
}: GuideDeskViewProps) {
  const [selectedGuideId, setSelectedGuideId] = useState<string>(guides[0]?.id ?? '');
  const [codeLookup, setCodeLookup] = useState('');

  const activeGuide = guides.find((g) => g.id === selectedGuideId) ?? guides[0];

  const assignedPermits = useMemo(() => {
    if (!activeGuide) return [];
    return permits.filter((p) => p.guideId === activeGuide.id);
  }, [permits, activeGuide]);

  const lookupResult = useMemo(() => {
    const q = codeLookup.trim().toUpperCase();
    if (!q) return null;
    return permits.find((p) => p.permitCode.toUpperCase() === q) ?? 'not-found';
  }, [codeLookup, permits]);

  if (!activeGuide) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 md:pt-8 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E0E5DF] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18201B] tracking-tight">
            Accredited Guide Desk
          </h1>
          <p className="text-sm text-[#66736A] mt-1">
            Manage availability, accept climb bookings, and record hiker check-in/out logs
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <span className="text-xs text-[#66736A] whitespace-nowrap">Guide profile:</span>
          <select
            value={selectedGuideId}
            onChange={(e) => setSelectedGuideId(e.target.value)}
            aria-label="Select guide profile"
            className="min-h-[40px] px-3 text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
          >
            {guides.map((g) => (
              <option key={g.id} value={g.id}>
                {g.fullName} ({g.accreditationCode})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Guide Status Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E0E5DF] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            {activeGuide.avatarUrl ? (
              <img
                src={activeGuide.avatarUrl}
                alt={activeGuide.fullName}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover border border-[#E0E5DF]"
              />
            ) : (
              <div className="h-14 w-14 rounded-full bg-[#E9F0EC] text-[#1B4332] font-display text-lg font-semibold flex items-center justify-center">
                {activeGuide.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold text-[#18201B] truncate">
                {activeGuide.fullName}
              </h2>
              <p className="font-mono text-xs text-[#66736A] mt-0.5">
                {activeGuide.accreditationCode} · Expires {activeGuide.expiryDate}
              </p>
              <div className="mt-1.5 flex items-center gap-3">
                <VerificationStatusLabel status={activeGuide.verificationStatus} />
                <span className="text-[#C5CEC4]" aria-hidden="true">
                  ·
                </span>
                <GuideAvailabilityLabel availability={activeGuide.availability} />
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#EFF2EE]">
            <p className="text-xs font-medium text-[#4D5951]">Update Availability</p>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFF2EE] rounded-lg">
              {AVAILABILITY_STATES.map((state) => {
                const active = activeGuide.availability === state;
                return (
                  <button
                    key={state}
                    type="button"
                    onClick={() => onUpdateAvailability(activeGuide.id, state)}
                    className={`py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#18201B] shadow-sm'
                        : 'text-[#4D5951] hover:text-[#18201B]'
                    }`}
                  >
                    {state}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Permit Code Verification */}
          <div className="space-y-2 pt-2 border-t border-[#EFF2EE]">
            <label className="text-xs font-medium text-[#4D5951] flex items-center gap-1.5">
              <QrCode className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
              Verify Hiker Permit Code
            </label>
            <div className="relative flex items-center">
              <Search
                className="h-4 w-4 text-[#66736A] absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={codeLookup}
                onChange={(e) => setCodeLookup(e.target.value)}
                placeholder="TP-MTA-261230-1001"
                className="w-full pl-9 pr-3 py-2 min-h-[42px] text-sm font-mono bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] placeholder:text-[#66736A] focus:outline-none focus:border-[#1B4332]"
              />
            </div>
            {lookupResult === 'not-found' && (
              <p className="text-xs text-[#B91C1C]">No permit matches that code.</p>
            )}
            {lookupResult && lookupResult !== 'not-found' && (
              <div className="p-3 bg-[#F6F7F5] border border-[#E0E5DF] rounded-lg text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#18201B]">{lookupResult.leadHikerName}</span>
                  <PermitStatusLabel status={lookupResult.status} />
                </div>
                <p className="text-[#4D5951]">
                  {lookupResult.trailName} · {lookupResult.hikerCount} hiker
                  {lookupResult.hikerCount > 1 ? 's' : ''}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Assigned Climb Bookings */}
        <div className="lg:col-span-7 bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E0E5DF] flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#18201B]">
              Assigned Climb Bookings
            </h2>
            <span className="text-xs font-mono text-[#66736A] tabular-nums">
              {assignedPermits.length} record{assignedPermits.length === 1 ? '' : 's'}
            </span>
          </div>

          {assignedPermits.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#66736A]">
              No climb bookings are currently assigned to {activeGuide.fullName}.
            </div>
          ) : (
            <div className="divide-y divide-[#E0E5DF]">
              {assignedPermits.map((permit) => (
                <div
                  key={permit.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#66736A] tabular-nums">
                        {permit.permitCode}
                      </span>
                      <PermitStatusLabel status={permit.status} />
                    </div>
                    <p className="font-display text-base font-semibold text-[#18201B]">
                      {permit.trailName}
                    </p>
                    <p className="text-xs text-[#4D5951] tabular-nums">
                      {permit.leadHikerName} · {permit.hikerCount} hiker
                      {permit.hikerCount > 1 ? 's' : ''} · {permit.climbDate}
                    </p>
                    {(permit.checkInAt || permit.checkOutAt) && (
                      <p className="font-mono text-[11px] text-[#1B4332] tabular-nums">
                        {permit.checkInAt ? `Check-in: ${permit.checkInAt}` : ''}
                        {permit.checkOutAt ? ` · Check-out: ${permit.checkOutAt}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {permit.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => onAcceptPermit(permit.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Accept Booking
                      </button>
                    )}
                    {permit.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => onCheckInPermit(permit.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-white bg-[#155E75] rounded-lg hover:bg-[#0E4657] transition-colors cursor-pointer"
                      >
                        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                        Log Check-In
                      </button>
                    )}
                    {permit.status === 'Active' && (
                      <button
                        type="button"
                        onClick={() => onCheckOutPermit(permit.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Log Check-Out
                      </button>
                    )}
                    {permit.status === 'Completed' && (
                      <span className="text-xs font-medium text-[#66736A]">Climb Logged</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
