import { useMemo, useState } from 'react';
import { ArrowRight, Search, SlidersHorizontal, Users } from 'lucide-react';
import { formatPhp, getRemainingSlots } from '../lib/rules';
import { HERO_IMAGE } from '../lib/seedData';
import type { Guide, Trail, TrailStatus } from '../types/trailpass';
import { TrailStatusLabel } from './StatusBadge';
import { TrailImage } from './TrailImage';

interface HikerTrailsViewProps {
  trails: Trail[];
  guides: Guide[];
  onBookTrail: (trail: Trail) => void;
  onOpenPermits: () => void;
  permitCount: number;
}

const FILTER_OPTIONS: ('All' | TrailStatus)[] = ['All', 'Open', 'Caution', 'Closed'];

export function HikerTrailsView({
  trails,
  guides,
  onBookTrail,
  onOpenPermits,
  permitCount,
}: HikerTrailsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | TrailStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTrails = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trails.filter((trail) => {
      if (statusFilter !== 'All' && trail.status !== statusFilter) return false;
      if (!q) return true;
      return (
        trail.name.toLowerCase().includes(q) ||
        trail.municipality.toLowerCase().includes(q) ||
        trail.peak.toLowerCase().includes(q) ||
        trail.difficulty.toLowerCase().includes(q)
      );
    });
  }, [trails, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const openCount = trails.filter((t) => t.status === 'Open').length;
    const totalRemaining = trails.reduce((sum, t) => sum + getRemainingSlots(t), 0);
    const verifiedGuides = guides.filter((g) => g.verificationStatus === 'Verified').length;
    const availableGuides = guides.filter(
      (g) => g.verificationStatus === 'Verified' && g.availability === 'Available'
    ).length;
    return { openCount, totalRemaining, verifiedGuides, availableGuides };
  }, [trails, guides]);

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      {/* Editorial Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 md:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 lg:gap-8">
            <div className="space-y-3 lg:space-y-4">
              <p className="text-xs font-medium text-[#1B4332] tracking-wide">
                Davao Region · DENR &amp; LGU Trail Registry
              </p>
              <h1 className="font-display text-[1.75rem] sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight text-[#18201B] leading-[1.12] [text-wrap:balance]">
                Check live slots, book accredited guides, climb with a verified pass.
              </h1>
              <p className="text-sm sm:text-[15px] text-[#4D5951] leading-relaxed max-w-[46ch]">
                One place for daily hiker caps, mandatory guide ratios, environmental and LGU fees,
                and offline QR permits across Davao peaks.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  const firstOpen = trails.find((t) => t.status === 'Open') ?? trails[0];
                  if (firstOpen) onBookTrail(firstOpen);
                }}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Calculate Fees &amp; Book
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenPermits}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#18201B] bg-[#EFF2EE] rounded-lg hover:bg-[#E2E7E0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Permits ({permitCount})
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[210px] sm:min-h-[260px] lg:min-h-[380px]">
            <TrailImage
              src={HERO_IMAGE}
              alt="Mount Apo volcanic ridge at sunrise in Davao del Sur"
              title="Mt. Apo Natural Park"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-2 text-white">
              <div>
                <p className="font-display text-lg font-semibold leading-tight">
                  Mt. Apo Natural Park
                </p>
                <p className="text-xs text-white/85 mt-0.5">
                  2,954 m elevation · Region XI Protected Area
                </p>
              </div>
              <p className="text-xs font-mono tabular-nums text-white/90">
                {summary.totalRemaining} slots open today
              </p>
            </div>
          </div>
        </div>

        {/* Full-width summary strip below split */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <div className="bg-white border border-[#E0E5DF] rounded-xl px-5 py-4">
            <p className="text-xs text-[#66736A]">Open Trails</p>
            <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
              {summary.openCount}
              <span className="text-sm font-normal text-[#66736A] ml-1">/ {trails.length}</span>
            </p>
          </div>
          <div className="bg-white border border-[#E0E5DF] rounded-xl px-5 py-4">
            <p className="text-xs text-[#66736A]">Remaining Slots Today</p>
            <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
              {summary.totalRemaining}
            </p>
          </div>
          <div className="bg-white border border-[#E0E5DF] rounded-xl px-5 py-4">
            <p className="text-xs text-[#66736A]">Accredited Guides</p>
            <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
              {summary.availableGuides}
              <span className="text-sm font-normal text-[#66736A] ml-1">
                of {summary.verifiedGuides} free
              </span>
            </p>
          </div>
          <div className="bg-white border border-[#E0E5DF] rounded-xl px-5 py-4">
            <p className="text-xs text-[#66736A]">Saved Offline Passes</p>
            <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
              {permitCount}
            </p>
          </div>
        </div>
      </section>

      {/* Filter & Trail Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E0E5DF] pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#18201B] tracking-tight">
              Trail Directory &amp; Daily Caps
            </h2>
            <p className="text-sm text-[#66736A] mt-0.5">
              Updated by municipal tourism officers and park rangers
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="relative flex items-center">
              <Search
                className="h-4 w-4 text-[#66736A] absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search trail or town..."
                aria-label="Search trails"
                className="w-full sm:w-56 pl-9 pr-3 py-2 min-h-[40px] text-sm bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] placeholder:text-[#66736A] focus:outline-none focus:border-[#1B4332]"
              />
            </label>

            <div
              role="group"
              aria-label="Filter trails by status"
              className="flex items-center gap-1 p-1 bg-[#EFF2EE] rounded-lg overflow-x-auto"
            >
              {FILTER_OPTIONS.map((option) => {
                const active = statusFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatusFilter(option)}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#18201B] shadow-sm'
                        : 'text-[#4D5951] hover:text-[#18201B]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredTrails.length === 0 ? (
          <div className="bg-white border border-[#E0E5DF] rounded-xl p-10 text-center">
            <SlidersHorizontal className="h-6 w-6 text-[#66736A] mx-auto mb-2" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#18201B]">
              No trails match this filter
            </p>
            <p className="text-sm text-[#66736A] mt-1">
              Clear your search query or switch back to all trail statuses.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-[#1B4332] bg-[#E9F0EC] rounded-lg hover:bg-[#DAE5DF] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrails.map((trail) => {
              const remaining = getRemainingSlots(trail);
              const pct =
                trail.dailyCap > 0
                  ? Math.min(100, Math.round((trail.bookedToday / trail.dailyCap) * 100))
                  : 0;
              const basePerHiker = trail.environmentalFee + trail.lguPermitFee + trail.denrFee;
              const isClosed = trail.status === 'Closed';

              return (
                <article
                  key={trail.id}
                  className="bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#C2CBC1]"
                >
                  <div>
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFF2EE]">
                      <TrailImage
                        src={trail.imageUrl}
                        alt={trail.name}
                        title={trail.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-[#18201B] leading-snug">
                            {trail.name}
                          </h3>
                          <p className="text-xs text-[#66736A] mt-1 tabular-nums">
                            {trail.municipality} · {trail.elevationMeters.toLocaleString()} m ·{' '}
                            {trail.difficulty}
                          </p>
                        </div>
                        <TrailStatusLabel status={trail.status} />
                      </div>

                      <p className="text-sm text-[#4D5951] leading-relaxed line-clamp-2">
                        {trail.advisory}
                      </p>

                      <div className="pt-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-[#4D5951] font-medium">
                            {isClosed
                              ? 'Temporarily closed'
                              : `${remaining} of ${trail.dailyCap} slots left`}
                          </span>
                          <span className="font-mono text-[#66736A]">
                            1:{trail.maxHikersPerGuide} guide ratio
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#EFF2EE] rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              isClosed
                                ? 'bg-[#B91C1C]'
                                : trail.status === 'Caution'
                                ? 'bg-[#A16207]'
                                : 'bg-[#1B4332]'
                            }`}
                            style={{ width: `${isClosed ? 100 : pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-[#E0E5DF] flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#66736A]">Govt. fees / hiker</p>
                      <p className="font-mono text-sm font-semibold text-[#18201B] tabular-nums">
                        {formatPhp(basePerHiker)}
                        <span className="text-xs font-sans font-normal text-[#66736A] ml-1">
                          · {trail.estimatedDays}d
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isClosed}
                      onClick={() => onBookTrail(trail)}
                      className={`px-4 py-2 min-h-[40px] text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        isClosed
                          ? 'bg-[#EFF2EE] text-[#66736A] cursor-not-allowed'
                          : 'bg-[#1B4332] text-white hover:bg-[#143326] cursor-pointer'
                      }`}
                    >
                      {isClosed ? 'Closed' : 'Book Permit'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Accredited Guides Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex items-end justify-between border-b border-[#E0E5DF] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#18201B]">
              LGU-Accredited Guides
            </h2>
            <p className="text-sm text-[#66736A] mt-0.5">
              Verified mountain guides eligible for permit assignment
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4D5951] tabular-nums">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.verifiedGuides} verified
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {guides
            .filter((g) => g.verificationStatus === 'Verified')
            .map((guide) => (
              <div
                key={guide.id}
                className="bg-white border border-[#E0E5DF] rounded-xl p-4 flex items-center gap-3.5"
              >
                {guide.avatarUrl ? (
                  <img
                    src={guide.avatarUrl}
                    alt={guide.fullName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover shrink-0 border border-[#E0E5DF]"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-[#E9F0EC] text-[#1B4332] font-display font-semibold text-sm flex items-center justify-center shrink-0">
                    {guide.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#18201B] truncate">{guide.fullName}</p>
                  <p className="text-xs text-[#66736A] truncate">
                    {guide.municipality} · {guide.completedClimbs} climbs
                  </p>
                  <p className="text-xs font-mono text-[#1B4332] tabular-nums mt-0.5">
                    {formatPhp(guide.dailyRate)}/day · {guide.availability}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
