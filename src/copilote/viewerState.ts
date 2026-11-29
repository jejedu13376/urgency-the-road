export type ViewerState = {
  scale: number;
  /** 0 = haut du document, 1 = bas. */
  scroll: number;
  focusId: string | null;
};

export const VIEWER_MIN_SCALE = 1;
export const VIEWER_MAX_SCALE = 2.4;
export const VIEWER_FOCUS_SCALE = 1.6;
const STEP = 0.2;

export function initialViewer(): ViewerState {
  return { scale: VIEWER_MIN_SCALE, scroll: 0, focusId: null };
}

function finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clampScale(scale: number): number {
  const safe = finite(scale, VIEWER_MIN_SCALE);
  const stepped = Math.round(safe * 10) / 10;
  return Math.min(VIEWER_MAX_SCALE, Math.max(VIEWER_MIN_SCALE, stepped));
}

function clampScroll(scroll: number): number {
  const safe = finite(scroll, 0);
  const stepped = Math.round(safe * 100) / 100;
  return Math.min(1, Math.max(0, stepped));
}

export function zoomIn(state: ViewerState): ViewerState {
  const scale = clampScale(state.scale + STEP);
  if (scale === state.scale) return state;
  return { ...state, scale };
}

export function zoomOut(state: ViewerState): ViewerState {
  const scale = clampScale(state.scale - STEP);
  if (scale === state.scale) return state;
  return { ...state, scale };
}

export function scrollBy(state: ViewerState, delta: number): ViewerState {
  if (!Number.isFinite(delta) || delta === 0) return state;
  const scroll = clampScroll(state.scroll + delta);
  if (scroll === state.scroll && state.focusId == null) return state;
  return { ...state, scroll, focusId: null };
}

export function focusOn(state: ViewerState, focusId: string, scroll: number): ViewerState {
  if (!focusId || !Number.isFinite(scroll)) return state;
  const scale = clampScale(Math.max(state.scale, VIEWER_FOCUS_SCALE));
  const nextScroll = clampScroll(scroll);
  if (scale === state.scale && nextScroll === state.scroll && state.focusId === focusId) return state;
  return { scale, scroll: nextScroll, focusId };
}
