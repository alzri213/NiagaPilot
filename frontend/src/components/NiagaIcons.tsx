interface IconProps {
  className?: string;
}

/** 1. Command Center: Orbital AI Core & Reticle */
export function IconMissionCore({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon
        points="12,2.5 20.2,7.25 20.2,16.75 12,21.5 3.8,16.75 3.8,7.25"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" />
      <circle cx="12" cy="12" r="1.8" fill="#34D399" />
      <path d="M12 2.5V6M12 18V21.5M3.8 12H6.5M17.5 12H20.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** 2. Inventori & Kanal: Isometric Split Cube with Channel Sync */
export function IconOmniWarehouse({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 12L20 7.5M12 12L4 7.5M12 12V21" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 5.25L16 9.75" stroke="#22D3EE" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="17.5" cy="16.5" r="2.2" fill="#090A10" stroke="#34D399" strokeWidth="1.5" />
    </svg>
  );
}

/** 3. Pengadaan & Dokumen: Layered Contract with Verified Seal */
export function IconLedgerDocs({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="3" width="13" height="16" rx="2.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.4" />
      <path
        d="M4.5 7.5C4.5 6.12 5.62 5 7 5H13.8L17.5 8.7V18.5C17.5 19.88 16.38 21 15 21H7C5.62 21 4.5 19.88 4.5 18.5V7.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M8 11.5H14M8 15H12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="17" cy="17.5" r="3" fill="#090A10" stroke="#34D399" strokeWidth="1.6" />
      <path d="M15.8 17.5L16.7 18.4L18.3 16.7" stroke="#34D399" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 4. Analitik & Forecast: Trajectory Curve & Peak Beacon */
export function IconCashTrajectory({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3"
        y="3.5"
        width="18"
        height="17"
        rx="3.5"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <path d="M6.5 16.5L10 12.2L13.5 14L17.5 8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 16.5L10 12.2L13.5 14L17.5 8.5V17H6.5V16.5Z" fill="currentColor" fillOpacity="0.22" />
      <circle cx="17.5" cy="8.5" r="2" fill="#34D399" />
    </svg>
  );
}

/** 5. Kebijakan HITL: Split Guardrail Shield with Gate Keyhole */
export function IconGuardrailShield({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8L19.5 5.8V11.6C19.5 16.2 16.3 19.9 12 21.4C7.7 19.9 4.5 16.2 4.5 11.6V5.8L12 2.8Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.5" r="2.1" stroke="#FBBF24" strokeWidth="1.6" />
      <path d="M12 12.6V15.8" stroke="#FBBF24" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

/** 6. Audit & Webhook: Twin Telemetry Relay Nodes */
export function IconPulseWebhook({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="6" cy="7" r="2.8" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="18" cy="7" r="2.8" fill="#818CF8" fillOpacity="0.25" stroke="#818CF8" strokeWidth="1.6" />
      <circle cx="12" cy="17.5" r="2.8" fill="#34D399" fillOpacity="0.25" stroke="#34D399" strokeWidth="1.6" />
      <path d="M8.8 7H15.2M7.5 9.4L10.6 15M16.5 9.4L13.4 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** KPI 1: Digital Treasury Vault */
export function IconVaultCash({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 9.5H21" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.4" />
      <rect x="14" y="12" width="5" height="3.5" rx="1.2" fill="#090A10" stroke="#34D399" strokeWidth="1.5" />
      <circle cx="8" cy="14" r="1.4" fill="#34D399" />
    </svg>
  );
}

/** KPI 2: Critical Stock Radar Prism */
export function IconStockBeacon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.2L21 19.2H3L12 3.2Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 9.5V13.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="1.1" fill="#FB7185" />
    </svg>
  );
}

/** KPI 3: Slow-Moving Stacked Tiers */
export function IconSlowStack({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.5L20 7.5L12 11.5L4 7.5L12 3.5Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4.5 12L12 15.8L19.5 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 16.5L12 20.3L19.5 16.5" stroke="#A5B4FC" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** KPI 4 & Gate Header: Human-in-the-Loop Checkpoint Lock */
export function IconHitlGate({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 2" />
      <circle cx="12" cy="12" r="5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.8 12.1L11.3 13.6L14.4 10.4" stroke="#FDE68A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Agentic Quantum Gyroscope Nexus (bespoke replacement for generic AI sparkles) */
export function IconAgentBrain({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="3.8"
        transform="rotate(38 12 12)"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.85"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="3.8"
        transform="rotate(-38 12 12)"
        stroke="#818CF8"
        strokeWidth="1.5"
        strokeOpacity="0.9"
      />
      <polygon
        points="12,8.4 15.1,10.2 15.1,13.8 12,15.6 8.9,13.8 8.9,10.2"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle cx="12" cy="12" r="1.7" fill="#34D399" />
      <circle cx="19" cy="6.2" r="1.5" fill="#22D3EE" />
    </svg>
  );
}

/** Quantum Engine Core Chip */
export function IconEngineChip({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" fill="#34D399" fillOpacity="0.8" />
      <path d="M9 3V6M15 3V6M9 18V21M15 18V21M3 9H6M3 15H6M18 9H21M18 15H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Biometric Hex Identity Crest */
export function IconRoleBadge({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon
        points="12,2.5 19.5,6.8 19.5,17.2 12,21.5 4.5,17.2 4.5,6.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect x="8.2" y="8.2" width="7.6" height="4.2" rx="2.1" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8.5 16.4C9.5 15.1 10.7 14.6 12 14.6C13.3 14.6 14.5 15.1 15.5 16.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="18.5" cy="6" r="2.2" fill="#34D399" />
    </svg>
  );
}

/** Demo Key Vault */
export function IconDemoPass({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8.5" cy="12" r="4.2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.5" cy="12" r="1.4" fill="#818CF8" />
      <path d="M12.7 12H20.5M17.5 12V15M20 12V14.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Reset Cycle Orbit */
export function IconResetOrbit({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M20 11A8 8 0 0 0 6.2 6.2L4 8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 4.5V8.5H8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 13A8 8 0 0 0 17.8 17.8L20 15.5" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2" fill="#34D399" />
    </svg>
  );
}

/** Interactive Guidebook Crest (Book + Glowing Beacon) */
export function IconGuideBook({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 5.5C3.5 4.4 4.4 3.5 5.5 3.5H10C11.1 3.5 12 4.4 12 5.5V19.5C12 18.6 11.2 18 10.2 18H5.5C4.4 18 3.5 17.1 3.5 16V5.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 5.5C20.5 4.4 19.6 3.5 18.5 3.5H14C12.9 3.5 12 4.4 12 5.5V19.5C12 18.6 12.8 18 13.8 18H18.5C19.6 18 20.5 17.1 20.5 16V5.5Z"
        fill="#818CF8"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M6.5 8H9.5M6.5 11.5H9.5M14.5 8H17.5M14.5 11.5H17.5" stroke="currentColor" strokeOpacity="0.7" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="18.5" cy="4.8" r="2" fill="#34D399" />
    </svg>
  );
}

/** Cyber-Surge Prism (Market Spike) */
export function IconFlashSpike({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <polygon
        points="12,2.5 21.5,12 12,21.5 2.5,12"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 13H9.5L11.2 8.5L13.5 15.5L15.2 12H17.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
