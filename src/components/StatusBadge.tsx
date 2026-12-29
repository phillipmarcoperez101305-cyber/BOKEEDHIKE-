import { AlertTriangle, CheckCircle2, Clock, Ban, ShieldCheck, ShieldAlert } from 'lucide-react';
import type {
  GuideAvailability,
  PermitStatus,
  TrailStatus,
  VerificationStatus,
} from '../types/trailpass';

export function TrailStatusLabel({ status }: { status: TrailStatus }) {
  if (status === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Open
      </span>
    );
  }
  if (status === 'Caution') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A16207] whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Caution
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap">
      <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Closed
    </span>
  );
}

export function PermitStatusLabel({ status }: { status: PermitStatus }) {
  const styles: Record<PermitStatus, string> = {
    Pending: 'text-[#A16207]',
    Confirmed: 'text-[#1B4332]',
    Active: 'text-[#155E75]',
    Completed: 'text-[#4D5951]',
    Cancelled: 'text-[#B91C1C]',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${styles[status]}`}>
      {status === 'Pending' && <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {(status === 'Confirmed' || status === 'Completed') && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'Active' && <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {status === 'Cancelled' && <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {status}
    </span>
  );
}

export function VerificationStatusLabel({ status }: { status: VerificationStatus }) {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] whitespace-nowrap">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A16207] whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Pending Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Suspended
    </span>
  );
}

export function GuideAvailabilityLabel({ availability }: { availability: GuideAvailability }) {
  const tone =
    availability === 'Available'
      ? 'text-[#1B4332]'
      : availability === 'On Climb'
      ? 'text-[#A16207]'
      : 'text-[#66736A]';
  return <span className={`text-xs font-medium whitespace-nowrap ${tone}`}>{availability}</span>;
}
