import { Compass, LayoutDashboard, QrCode, ShieldCheck } from 'lucide-react';
import type { ActiveWorkspace } from '../types/trailpass';

interface HeaderProps {
  active: ActiveWorkspace;
  onNavigate: (view: ActiveWorkspace) => void;
  onOpenBooking: () => void;
}

const NAV_ITEMS: { id: ActiveWorkspace; label: string; icon: typeof Compass }[] = [
  { id: 'trails', label: 'Trails', icon: Compass },
  { id: 'permits', label: 'Permits', icon: QrCode },
  { id: 'guide', label: 'Guide Desk', icon: ShieldCheck },
  { id: 'admin', label: 'LGU Admin', icon: LayoutDashboard },
];

export function Header({ active, onNavigate, onOpenBooking }: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E0E5DF] h-14 md:h-16">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('trails')}
            className="font-display text-xl font-bold tracking-tight text-[#18201B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
          >
            TrailPass
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] ${
                    isActive
                      ? 'border-[#1B4332] text-[#18201B]'
                      : 'border-transparent text-[#4D5951] hover:text-[#18201B] hover:border-[#C5CEC4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-4 py-2 min-h-[40px] text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              Book Permit
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E0E5DF] grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#1B4332]' : 'text-[#66736A]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.label === 'Guide Desk' ? 'Guide' : item.label === 'LGU Admin' ? 'Admin' : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
