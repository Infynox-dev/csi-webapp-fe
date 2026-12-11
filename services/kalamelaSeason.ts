const STORAGE_KEY = 'kalamela_season_id';

type Listener = () => void;

const listeners = new Set<Listener>();
let activeSeasonId: number | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeKalamelaSeason(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getKalamelaSeasonId(): number | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export function setKalamelaSeasonId(id: number | null) {
  try {
    if (id == null) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, String(id));
  } catch {
    // sessionStorage can be unavailable; the header is then omitted
  }
  emit();
}

export function clearKalamelaSeason() {
  setKalamelaSeasonId(null);
}

export function rememberActiveSeason(id: number) {
  activeSeasonId = id;
  if (getKalamelaSeasonId() == null) setKalamelaSeasonId(id);
  else emit();
}

export function getActiveKalamelaSeasonId() {
  return activeSeasonId;
}

export function isKalamelaReadOnly() {
  const selected = getKalamelaSeasonId();
  if (activeSeasonId == null || selected == null) return false;
  return selected !== activeSeasonId;
}

export function switchToActiveSeason() {
  if (activeSeasonId != null) setKalamelaSeasonId(activeSeasonId);
  else clearKalamelaSeason();
}

export function isKalamelaStaffPath(pathname: string) {
  return pathname.startsWith('/kalamela/admin') || pathname.startsWith('/kalamela/official');
}
