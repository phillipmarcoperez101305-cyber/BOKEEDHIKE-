import type { Guide, Permit, Trail } from '../types/trailpass';

const STORAGE_KEYS = {
  trails: 'trailpass_v1_trails',
  guides: 'trailpass_v1_guides',
  permits: 'trailpass_v1_permits',
};

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function loadCachedTrails(fallback: Trail[]): Trail[] {
  return safeRead<Trail[]>(STORAGE_KEYS.trails, fallback);
}

export function saveCachedTrails(trails: Trail[]): void {
  safeWrite(STORAGE_KEYS.trails, trails);
}

export function loadCachedGuides(fallback: Guide[]): Guide[] {
  return safeRead<Guide[]>(STORAGE_KEYS.guides, fallback);
}

export function saveCachedGuides(guides: Guide[]): void {
  safeWrite(STORAGE_KEYS.guides, guides);
}

export function loadCachedPermits(fallback: Permit[]): Permit[] {
  return safeRead<Permit[]>(STORAGE_KEYS.permits, fallback);
}

export function saveCachedPermits(permits: Permit[]): void {
  safeWrite(STORAGE_KEYS.permits, permits);
}
