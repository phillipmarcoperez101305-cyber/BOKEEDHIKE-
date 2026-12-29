import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  MapPin,
  ShieldCheck,
  ShieldOff,
  Users,
} from 'lucide-react';
import { buildVisitorCsv, computeTrailAnalytics, formatPhp } from '../lib/rules';
import type {
  Guide,
  Permit,
  Trail,
  TrailStatus,
  VerificationStatus,
} from '../types/trailpass';
import {
  PermitStatusLabel,
  TrailStatusLabel,
  VerificationStatusLabel,
} from './StatusBadge';

type AdminSection = 'overview' | 'trails' | 'guides' | 'reports' | 'permits';

interface AdminDashboardViewProps {
  trails: Trail[];
  guides: Guide[];
  permits: Permit[];
  userEmail: string | null;
  isCloudAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSeedCloud: () => void;
  onUpdateTrail: (
    trailId: string,
    patch: Partial<Pick<Trail, 'status' | 'dailyCap' | 'advisory' | 'environmentalFee' | 'lguPermitFee' | 'denrFee'>>
  ) => void;
  onUpdateGuideVerification: (guideId: string, verificationStatus: VerificationStatus) => void;
}

const ADMIN_NAV: { id: AdminSection; label: string; icon: typeof MapPin }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'trails', label: 'Trails & Caps', icon: MapPin },
  { id: 'guides', label: 'Guide IDs', icon: Users },
  { id: 'reports', label: 'Visitor Reports', icon: Download },
  { id: 'permits', label: 'Permit Registry', icon: ClipboardList },
];

export function AdminDashboardView({
  trails,
  guides,
  permits,
  userEmail,
  isCloudAdmin,
  onSignIn,
  onSignOut,
  onSeedCloud,
  onUpdateTrail,
  onUpdateGuideVerification,
}: AdminDashboardViewProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [permitStatusFilter, setPermitStatusFilter] = useState<string>('All');
  const [editingAdvisory, setEditingAdvisory] = useState<Record<string, string>>({});

  const analytics = useMemo(() => computeTrailAnalytics(trails, permits), [trails, permits]);
  const pendingGuidesCount = useMemo(
    () => guides.filter((g) => g.verificationStatus === 'Pending').length,
    [guides]
  );

  const filteredPermits = useMemo(() => {
    if (permitStatusFilter === 'All') return permits;
    return permits.filter((p) => p.status === permitStatusFilter);
  }, [permits, permitStatusFilter]);

  function handleExportCsv() {
    const csv = buildVisitorCsv(permits);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trailpass-visitor-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 md:pt-8 pb-24 md:pb-16">
      {/* Contextual Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E0E5DF] pb-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#1B4332]">
            Tourism &amp; LGU Operations Console
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18201B] tracking-tight mt-0.5">
            Davao Trail Administration
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {userEmail ? (
            <>
              <span className="text-xs text-[#4D5951] whitespace-nowrap">
                {userEmail}
                {isCloudAdmin ? ' · Cloud sync active' : ' · Local session'}
              </span>
              {isCloudAdmin && (
                <button
                  type="button"
                  onClick={onSeedCloud}
                  className="px-3 py-2 min-h-[38px] text-xs font-medium text-[#1B4332] bg-[#E9F0EC] rounded-lg hover:bg-[#DAE5DF] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Sync Seed Data
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="px-3 py-2 min-h-[38px] text-xs font-medium text-[#4D5951] bg-white border border-[#E0E5DF] rounded-lg hover:bg-[#EFF2EE] transition-colors whitespace-nowrap cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#18201B] bg-white border border-[#E0E5DF] rounded-lg hover:bg-[#EFF2EE] transition-colors whitespace-nowrap cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV Report
          </button>
        </div>
      </div>

      {/* Workspace Shell: Sidebar + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#E0E5DF] rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 min-h-[42px] text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E9F0EC] text-[#1B4332]'
                    : 'text-[#4D5951] hover:bg-[#F6F7F5] hover:text-[#18201B]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.id === 'guides' && pendingGuidesCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#A16207]">
                    {pendingGuidesCount}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-6 min-w-0">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E0E5DF] rounded-xl px-4 py-4">
              <p className="text-xs text-[#66736A]">Hikers Today</p>
              <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
                {analytics.totalHikersToday}
                <span className="text-xs font-normal text-[#66736A] ml-1">
                  / {analytics.totalCapToday} cap
                </span>
              </p>
            </div>
            <div className="bg-white border border-[#E0E5DF] rounded-xl px-4 py-4">
              <p className="text-xs text-[#66736A]">Open Trails</p>
              <p className="font-display text-2xl font-semibold text-[#18201B] tabular-nums mt-1">
                {analytics.openTrailCount}
                <span className="text-xs font-normal text-[#66736A] ml-1">/ {trails.length}</span>
              </p>
            </div>
            <div className="bg-white border border-[#E0E5DF] rounded-xl px-4 py-4">
              <p className="text-xs text-[#66736A]">Pending Guide IDs</p>
              <p className="font-display text-2xl font-semibold text-[#A16207] tabular-nums mt-1">
                {pendingGuidesCount}
              </p>
            </div>
            <div className="bg-white border border-[#E0E5DF] rounded-xl px-4 py-4">
              <p className="text-xs text-[#66736A]">Fee Volume</p>
              <p className="font-display text-2xl font-semibold text-[#1B4332] tabular-nums mt-1">
                {formatPhp(analytics.totalFeeVolume)}
              </p>
            </div>
          </div>

          {/* Trails & Daily Caps Controls */}
          {(section === 'overview' || section === 'trails') && (
            <section className="bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E0E5DF] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#18201B]">
                    Real-Time Trail Status &amp; Daily Hiker Caps
                  </h2>
                  <p className="text-xs text-[#66736A] mt-0.5">
                    Status updates and capacity limits sync immediately to the Hiker directory
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#E0E5DF]">
                {trails.map((trail) => {
                  const draftAdvisory = editingAdvisory[trail.id] ?? trail.advisory;
                  const advisoryDirty = draftAdvisory !== trail.advisory;

                  return (
                    <div key={trail.id} className="p-5 space-y-3">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="font-display text-base font-semibold text-[#18201B]">
                              {trail.name}
                            </h3>
                            <TrailStatusLabel status={trail.status} />
                          </div>
                          <p className="text-xs text-[#66736A] mt-0.5 tabular-nums">
                            {trail.municipality} · {trail.bookedToday} booked today · 1:
                            {trail.maxHikersPerGuide} guide ratio
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <label className="flex items-center gap-2 text-xs text-[#4D5951]">
                            <span>Daily cap</span>
                            <input
                              type="number"
                              min={0}
                              max={500}
                              value={trail.dailyCap}
                              aria-label={`Daily cap for ${trail.name}`}
                              onChange={(e) => {
                                const value = Math.max(0, Math.min(500, Number(e.target.value) || 0));
                                onUpdateTrail(trail.id, { dailyCap: value });
                              }}
                              className="w-20 min-h-[38px] px-2.5 text-sm font-mono tabular-nums bg-white border border-[#E0E5DF] rounded-lg text-[#18201B] focus:outline-none focus:border-[#1B4332]"
                            />
                          </label>

                          <div
                            role="group"
                            aria-label={`Status for ${trail.name}`}
                            className="flex items-center gap-1 p-1 bg-[#EFF2EE] rounded-lg"
                          >
                            {(['Open', 'Caution', 'Closed'] as TrailStatus[]).map((statusOption) => {
                              const active = trail.status === statusOption;
                              return (
                                <button
                                  key={statusOption}
                                  type="button"
                                  onClick={() => onUpdateTrail(trail.id, { status: statusOption })}
                                  className={`px-3 py-1.5 min-h-[32px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                    active
                                      ? statusOption === 'Closed'
                                        ? 'bg-[#B91C1C] text-white'
                                        : statusOption === 'Caution'
                                        ? 'bg-[#A16207] text-white'
                                        : 'bg-[#1B4332] text-white'
                                      : 'text-[#4D5951] hover:text-[#18201B]'
                                  }`}
                                >
                                  {statusOption}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={draftAdvisory}
                          aria-label={`Advisory message for ${trail.name}`}
                          onChange={(e) =>
                            setEditingAdvisory((prev) => ({ ...prev, [trail.id]: e.target.value }))
                          }
                          maxLength={280}
                          className="flex-1 min-h-[38px] px-3 text-xs bg-[#F6F7F5] border border-[#E0E5DF] rounded-lg text-[#18201B] focus:bg-white focus:outline-none focus:border-[#1B4332]"
                        />
                        {advisoryDirty && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateTrail(trail.id, { advisory: draftAdvisory.trim() });
                            }}
                            className="px-3.5 py-1.5 min-h-[38px] text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] whitespace-nowrap cursor-pointer"
                          >
                            Save Advisory
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Guide Verification Queue */}
          {(section === 'overview' || section === 'guides') && (
            <section className="bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E0E5DF]">
                <h2 className="font-display text-lg font-semibold text-[#18201B]">
                  Accredited Guide ID Verification
                </h2>
                <p className="text-xs text-[#66736A] mt-0.5">
                  Verify LGU/DENR accreditation credentials before guides appear in hiker bookings
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E0E5DF] text-xs text-[#66736A] bg-[#F6F7F5]">
                      <th className="py-3 px-5 font-medium">Guide</th>
                      <th className="py-3 px-4 font-medium">Accreditation ID</th>
                      <th className="py-3 px-4 font-medium">Municipality</th>
                      <th className="py-3 px-4 font-medium text-right">Daily Rate</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EE] text-sm">
                    {guides.map((guide) => (
                      <tr key={guide.id} className="hover:bg-[#F6F7F5]/60 transition-colors">
                        <td className="py-3 px-5 font-medium text-[#18201B] whitespace-nowrap">
                          {guide.fullName}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#4D5951] tabular-nums whitespace-nowrap">
                          {guide.accreditationCode}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4D5951] whitespace-nowrap">
                          {guide.municipality}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#18201B] text-right tabular-nums whitespace-nowrap">
                          {formatPhp(guide.dailyRate)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <VerificationStatusLabel status={guide.verificationStatus} />
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          {guide.verificationStatus !== 'Verified' ? (
                            <button
                              type="button"
                              onClick={() => onUpdateGuideVerification(guide.id, 'Verified')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Verify ID
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUpdateGuideVerification(guide.id, 'Suspended')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] text-xs font-medium text-[#B91C1C] bg-white border border-[#E0E5DF] rounded-lg hover:bg-[#FEE2E2]/50 transition-colors cursor-pointer"
                            >
                              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Visitor Analytics & Reports */}
          {(section === 'overview' || section === 'reports') && (
            <section className="bg-white border border-[#E0E5DF] rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#18201B]">
                    Visitor Volume vs. Daily Cap
                  </h2>
                  <p className="text-xs text-[#66736A] mt-0.5">
                    Real-time utilization across registered Davao Region trails
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#18201B] bg-[#EFF2EE] rounded-lg hover:bg-[#E2E7E0] transition-colors whitespace-nowrap self-start cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download CSV
                </button>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.byTrail}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0E5DF" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fill: '#4D5951', fontSize: 12 }}
                      axisLine={{ stroke: '#E0E5DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#4D5951', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E0E5DF',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="bookedToday" name="Booked Hikers" fill="#1B4332" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="dailyCap" name="Daily Cap" fill="#D5DDD4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto border-t border-[#E0E5DF] pt-4">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="text-xs text-[#66736A] border-b border-[#E0E5DF]">
                      <th className="py-2 pr-4 font-medium">Trail</th>
                      <th className="py-2 px-4 font-medium text-right">Booked</th>
                      <th className="py-2 px-4 font-medium text-right">Cap</th>
                      <th className="py-2 px-4 font-medium text-right">Utilization</th>
                      <th className="py-2 pl-4 font-medium text-right">Permit Fees</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EE] tabular-nums">
                    {analytics.byTrail.map((row) => (
                      <tr key={row.trailId}>
                        <td className="py-2.5 pr-4 font-medium text-[#18201B]">{row.name}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs">{row.bookedToday}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-[#66736A]">
                          {row.dailyCap}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs">
                          {row.utilizationPct}%
                        </td>
                        <td className="py-2.5 pl-4 text-right font-mono text-xs font-medium text-[#1B4332]">
                          {formatPhp(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Permit Registry */}
          {section === 'permits' && (
            <section className="bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E0E5DF] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#18201B]">
                    Permit Registry
                  </h2>
                  <p className="text-xs text-[#66736A] mt-0.5">
                    Full audit log of issued hiker permits and guide check-ins
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#EFF2EE] rounded-lg overflow-x-auto">
                  {['All', 'Pending', 'Confirmed', 'Active', 'Completed', 'Cancelled'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPermitStatusFilter(opt)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                        permitStatusFilter === opt
                          ? 'bg-white text-[#18201B] shadow-sm'
                          : 'text-[#4D5951] hover:text-[#18201B]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E0E5DF] text-xs text-[#66736A] bg-[#F6F7F5]">
                      <th className="py-3 px-5 font-medium">Permit Code</th>
                      <th className="py-3 px-4 font-medium">Trail</th>
                      <th className="py-3 px-4 font-medium">Lead Hiker</th>
                      <th className="py-3 px-4 font-medium text-right">Hikers</th>
                      <th className="py-3 px-4 font-medium text-right">Total Fee</th>
                      <th className="py-3 px-5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EE] tabular-nums">
                    {filteredPermits.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-5 text-center text-xs text-[#66736A]">
                          <CheckCircle2 className="h-4 w-4 mx-auto mb-1 text-[#66736A]" />
                          No permits match this status filter.
                        </td>
                      </tr>
                    ) : (
                      filteredPermits.map((permit) => (
                        <tr key={permit.id} className="hover:bg-[#F6F7F5]/60">
                          <td className="py-3 px-5 font-mono text-xs text-[#18201B] whitespace-nowrap">
                            {permit.permitCode}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#18201B] whitespace-nowrap">
                            {permit.trailName}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#4D5951] whitespace-nowrap">
                            {permit.leadHikerName}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs">
                            {permit.hikerCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-medium text-[#1B4332]">
                            {formatPhp(permit.totalFee)}
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            <PermitStatusLabel status={permit.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
