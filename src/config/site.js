export const APP_NAME = 'AEO Agent';
export const TAGLINE = 'Answer Engine Optimization Audit Tool';
export const REPO_URL = 'https://github.com/Amrit-mishra07/AEO_agent';
export const DEMO_ONLY = process.env.NEXT_PUBLIC_DEMO_ONLY === '1';
export const DEMO_PATH = DEMO_ONLY ? '/' : '/demo';
export const DEFAULT_THEME = 'light';
export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
export const SITE_DESCRIPTION = 'Audit how AI answer engines cite your brand, diagnose technical readiness, and get auto-generated fixes.';
