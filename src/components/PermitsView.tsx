import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Printer, QrCode, WifiOff, XCircle } from 'lucide-react';
import { buildPermitQrPayload, canTransitionPermitStatus, formatPhp } from '../lib/rules';
import type { Permit } from '../types/trailpass';
import { PermitStatusLabel } from './StatusBadge';

interface PermitsViewProps {
  permits: Permit[];
  onCancelPermit: (permitId: string) => void;
  onOpenBooking: () => void;
}

export function PermitsView({ permits, onCancelPermit, onOpenBooking }: PermitsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(permits[0]?.id ?? '');
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const activePermit = permits.find((p) => p.id === selectedId) ?? permits[0];

  function handleDownloadQr() {
    if (!activePermit || !qrContainerRef.current) return;
    const svg = qrContainerRef.current.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#1B4332';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TRAILPASS PERMIT', 320, 58);
        ctx.fillStyle = '#4D5951';
        ctx.font = '18px monospace';
        ctx.fillText(activePermit.permitCode, 320, 92);
        ctx.drawImage(img, 140, 120, 360, 360);
        ctx.fillStyle = '#18201B';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(activePermit.trailName, 320, 535);
        ctx.fillStyle = '#4D5951';
        ctx.font = '18px sans-serif';
        ctx.fillText(
          `${activePermit.leadHikerName} · ${activePermit.hikerCount} hiker${
            activePermit.hikerCount > 1 ? 's' : ''
          }`,
          320,
          575
        );
        ctx.fillText(`Climb Date: ${activePermit.climbDate}`, 320, 610);
        ctx.fillText(`Guide: ${activePermit.guideName}`, 320, 645);
        ctx.fillStyle = '#1B4332';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`STATUS: ${activePermit.status.toUpperCase()}`, 320, 695);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${activePermit.permitCode}-pass.png`;
        link.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 md:pt-8 pb-24 md:pb-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E0E5DF] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#18201B] tracking-tight">
            My Permits &amp; Offline QR Passes
          </h1>
          <p className="text-sm text-[#66736A] mt-1 flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
            Cached locally on this device for ranger checkpoints with no mobile signal
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenBooking}
          className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Permit Booking
        </button>
      </div>

      {!activePermit ? (
        <div className="bg-white border border-[#E0E5DF] rounded-2xl p-12 text-center">
          <QrCode className="h-10 w-10 text-[#66736A] mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#18201B]">No permits issued yet</h2>
          <p className="text-sm text-[#66736A] mt-1 max-w-md mx-auto">
            Book an open trail and assign a verified guide to receive an offline scannable QR permit
            pass.
          </p>
          <button
            type="button"
            onClick={onOpenBooking}
            className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
          >
            Book Your First Climb
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Permit List */}
          <div className="lg:col-span-5 space-y-2.5 no-print">
            {permits.map((permit) => {
              const selected = permit.id === activePermit.id;
              return (
                <button
                  key={permit.id}
                  type="button"
                  onClick={() => setSelectedId(permit.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-white border-[#1B4332]'
                      : 'bg-white border-[#E0E5DF] hover:border-[#C2CBC1]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-[#66736A] tabular-nums">
                        {permit.permitCode}
                      </p>
                      <p className="font-display text-base font-semibold text-[#18201B] truncate mt-0.5">
                        {permit.trailName}
                      </p>
                    </div>
                    <PermitStatusLabel status={permit.status} />
                  </div>
                  <p className="text-xs text-[#4D5951] mt-2 tabular-nums">
                    {permit.leadHikerName} · {permit.climbDate} · {permit.hikerCount} hiker
                    {permit.hikerCount > 1 ? 's' : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active QR Pass Card */}
          <div className="lg:col-span-7 bg-white border border-[#E0E5DF] rounded-2xl overflow-hidden print-pass">
            <div className="px-6 py-5 border-b border-[#E0E5DF] flex flex-wrap items-center justify-between gap-3 bg-[#F6F7F5]">
              <div>
                <p className="font-mono text-xs font-medium text-[#1B4332] tracking-wide">
                  {activePermit.permitCode}
                </p>
                <h2 className="font-display text-xl font-semibold text-[#18201B] mt-0.5">
                  {activePermit.trailName}
                </h2>
              </div>
              <PermitStatusLabel status={activePermit.status} />
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              <div
                ref={qrContainerRef}
                className="sm:col-span-5 flex flex-col items-center justify-center p-5 bg-white border border-[#E0E5DF] rounded-xl"
              >
                <QRCodeSVG
                  value={buildPermitQrPayload(activePermit)}
                  size={176}
                  level="M"
                  fgColor="#18201B"
                  bgColor="#FFFFFF"
                />
                <p className="text-[11px] font-mono text-[#66736A] mt-3 text-center tabular-nums">
                  Scan at trailhead checkpoint
                </p>
              </div>

              <dl className="sm:col-span-7 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-[#EFF2EE] pb-2">
                  <dt className="text-[#66736A]">Lead Hiker</dt>
                  <dd className="font-medium text-[#18201B] text-right">
                    {activePermit.leadHikerName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#EFF2EE] pb-2">
                  <dt className="text-[#66736A]">Climb Date</dt>
                  <dd className="font-mono text-[#18201B] tabular-nums">{activePermit.climbDate}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#EFF2EE] pb-2">
                  <dt className="text-[#66736A]">Group &amp; Guides</dt>
                  <dd className="text-[#18201B] tabular-nums">
                    {activePermit.hikerCount} hiker{activePermit.hikerCount > 1 ? 's' : ''} ·{' '}
                    {activePermit.guidesRequired} guide
                    {activePermit.guidesRequired > 1 ? 's' : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#EFF2EE] pb-2">
                  <dt className="text-[#66736A]">Assigned Guide</dt>
                  <dd className="font-medium text-[#18201B] text-right">
                    {activePermit.guideName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#EFF2EE] pb-2">
                  <dt className="text-[#66736A]">Emergency Contact</dt>
                  <dd className="text-[#18201B] text-right">{activePermit.emergencyContact}</dd>
                </div>
                <div className="border-b border-[#EFF2EE] pb-2.5 space-y-1">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#66736A]">Total Fees</dt>
                    <dd className="font-mono font-semibold text-[#1B4332] tabular-nums">
                      {formatPhp(activePermit.totalFee)}
                    </dd>
                  </div>
                  <p className="text-[11px] text-[#66736A] text-right font-mono tabular-nums">
                    Env {formatPhp(activePermit.environmentalSubtotal)} · LGU{' '}
                    {formatPhp(activePermit.lguSubtotal)} · DENR{' '}
                    {formatPhp(activePermit.denrSubtotal)} · Guide{' '}
                    {formatPhp(activePermit.guideSubtotal)}
                  </p>
                </div>
                {(activePermit.checkInAt || activePermit.checkOutAt) && (
                  <div className="flex justify-between gap-4 text-xs pt-1">
                    <dt className="text-[#66736A]">Checkpoint Log</dt>
                    <dd className="font-mono text-[#18201B] tabular-nums text-right">
                      {activePermit.checkInAt ? `In ${activePermit.checkInAt}` : ''}
                      {activePermit.checkOutAt ? ` · Out ${activePermit.checkOutAt}` : ''}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="px-6 py-4 bg-[#F6F7F5] border-t border-[#E0E5DF] flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Offline Pass
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-medium text-[#18201B] bg-white border border-[#E0E5DF] rounded-lg hover:bg-[#EFF2EE] transition-colors cursor-pointer"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print
                </button>
              </div>

              {canTransitionPermitStatus(activePermit.status, 'Cancelled') && (
                <button
                  type="button"
                  onClick={() => onCancelPermit(activePermit.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-lg transition-colors cursor-pointer"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cancel Permit
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
