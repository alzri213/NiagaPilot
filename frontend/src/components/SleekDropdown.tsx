import { Check, ChevronDown } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

export interface DropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
  dotColor?: 'emerald' | 'indigo' | 'amber' | 'rose' | 'zinc';
}

interface SleekDropdownProps {
  ariaLabel: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  icon?: ReactNode;
  align?: 'left' | 'right';
  className?: string;
  menuWidthClass?: string;
}

const DOT_COLOR_MAP: Record<NonNullable<DropdownOption['dotColor']>, string> = {
  emerald: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]',
  indigo: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.75)]',
  amber: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]',
  rose: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.75)]',
  zinc: 'bg-zinc-400',
};

const BADGE_COLOR_MAP: Record<NonNullable<DropdownOption['dotColor']>, string> = {
  emerald: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  indigo: 'border-indigo-500/35 bg-indigo-500/15 text-indigo-300',
  amber: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  rose: 'border-rose-500/35 bg-rose-500/15 text-rose-300',
  zinc: 'border-zinc-700 bg-zinc-800/80 text-zinc-300',
};

export function SleekDropdown({
  ariaLabel,
  value,
  options,
  onChange,
  icon,
  align = 'right',
  className = '',
  menuWidthClass = 'w-72 sm:w-80',
}: SleekDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-all duration-200 border ${
          open
            ? 'bg-zinc-900 border-emerald-500/50 text-zinc-50 ring-2 ring-emerald-500/15 shadow-lg shadow-emerald-500/10'
            : 'bg-zinc-900/90 border-white/[0.09] hover:border-white/[0.2] hover:bg-zinc-900 text-zinc-100'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && <span className="shrink-0 flex items-center">{icon}</span>}
          {selected?.dotColor && !icon && (
            <span className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLOR_MAP[selected.dotColor]}`} />
          )}
          <span className="truncate text-left">
            {selected?.label}
            {selected?.subtitle && (
              <span className="hidden sm:inline text-zinc-400 font-normal">
                {' '}
                — {selected.subtitle}
              </span>
            )}
          </span>
        </div>

        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-emerald-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full mt-2 ${
            align === 'left' ? 'left-0' : 'left-0 sm:left-auto sm:right-0'
          } ${menuWidthClass} max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#0C0E15]/95 backdrop-blur-2xl border border-white/[0.12] shadow-[0_22px_54px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] p-1.5 z-50 animate-fade-slide-up`}
        >
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              const tone = opt.dotColor || 'zinc';
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-start justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border ${
                    isSelected
                      ? 'bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-transparent border-emerald-500/35 text-zinc-50'
                      : 'border-transparent text-zinc-300 hover:bg-white/[0.05] hover:text-zinc-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${DOT_COLOR_MAP[tone]}`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold truncate">{opt.label}</span>
                        {opt.badge && (
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${BADGE_COLOR_MAP[tone]}`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.subtitle && (
                        <div className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                          {opt.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span className="mt-0.5 w-5 h-5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 text-emerald-300" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
