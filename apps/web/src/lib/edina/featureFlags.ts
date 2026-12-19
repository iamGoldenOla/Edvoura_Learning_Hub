export type EdinaFeatureFlag =
  | 'EDINA_VIRTUAL_CLASS_V2'
  | 'EDINA_PRACTICE_MODE'
  | 'EDDY_LIVE_PODCAST'
  | 'STRICT_AGE_SPACE_SEPARATION'
  | 'SAFEGUARDING_ESCALATION';

const FLAG_ENV_MAP: Record<EdinaFeatureFlag, string> = {
  EDINA_VIRTUAL_CLASS_V2: 'EDVOURA_FF_EDINA_VIRTUAL_CLASS_V2',
  EDINA_PRACTICE_MODE: 'EDVOURA_FF_EDINA_PRACTICE_MODE',
  EDDY_LIVE_PODCAST: 'EDVOURA_FF_EDDY_LIVE_PODCAST',
  STRICT_AGE_SPACE_SEPARATION: 'EDVOURA_FF_STRICT_AGE_SPACE_SEPARATION',
  SAFEGUARDING_ESCALATION: 'EDVOURA_FF_SAFEGUARDING_ESCALATION',
};

const DEFAULT_FLAG_STATE: Record<EdinaFeatureFlag, boolean> = {
  EDINA_VIRTUAL_CLASS_V2: true,
  EDINA_PRACTICE_MODE: true,
  EDDY_LIVE_PODCAST: true,
  STRICT_AGE_SPACE_SEPARATION: true,
  SAFEGUARDING_ESCALATION: true,
};

export function isEdinaFeatureEnabled(flag: EdinaFeatureFlag): boolean {
  const envName = FLAG_ENV_MAP[flag];
  const raw = process.env[envName];
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'on') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'off') return false;
  }
  return DEFAULT_FLAG_STATE[flag];
}

export function getClientEdinaFlags() {
  return {
    edinaVirtualClassV2: isEdinaFeatureEnabled('EDINA_VIRTUAL_CLASS_V2'),
    edinaPracticeMode: isEdinaFeatureEnabled('EDINA_PRACTICE_MODE'),
    eddyLivePodcast: isEdinaFeatureEnabled('EDDY_LIVE_PODCAST'),
  };
}
