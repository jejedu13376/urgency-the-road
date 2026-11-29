import { SAMPLE_CONTRACT, documentSpeech, scrollAnchor } from './document';
import {
  focusOn,
  scrollBy,
  zoomIn,
  zoomOut,
  type ViewerState,
} from './viewerState';

export type VoiceAction =
  | { type: 'zoom-in' }
  | { type: 'zoom-out' }
  | { type: 'scroll-down' }
  | { type: 'scroll-up' }
  | { type: 'focus'; id: string }
  | { type: 'read' }
  | { type: 'none' };

export function foldVoice(raw: string): string {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceCommand(raw: string): VoiceAction {
  const text = foldVoice(raw);
  if (!text) return { type: 'none' };
  if (/zoom/.test(text) && /signature/.test(text)) return { type: 'focus', id: 'signature' };
  if (/section signature|la signature|zone de signature/.test(text)) return { type: 'focus', id: 'signature' };
  if (/champ nom|\bnom\b/.test(text) && /zoom|montre|va /.test(text)) return { type: 'focus', id: 'nom' };
  if (/zoom arriere|dezoom|retrecis|plus petit/.test(text)) return { type: 'zoom-out' };
  if (/zoom avant|zoom|agrandis|plus gros/.test(text)) return { type: 'zoom-in' };
  if (/vers le haut|plus haut|remonte|defile.*haut/.test(text)) return { type: 'scroll-up' };
  if (/vers le bas|plus bas|descends|defile/.test(text)) return { type: 'scroll-down' };
  if (/lis |lire|resume/.test(text)) return { type: 'read' };
  return { type: 'none' };
}

export function applyVoiceCommand(state: ViewerState, raw: string): { state: ViewerState; say: string } {
  const action = parseVoiceCommand(raw);
  if (action.type === 'zoom-in') {
    const next = zoomIn(state);
    return { state: next, say: 'Zoom ' + next.scale.toFixed(1) };
  }
  if (action.type === 'zoom-out') {
    const next = zoomOut(state);
    return { state: next, say: 'Zoom ' + next.scale.toFixed(1) };
  }
  if (action.type === 'scroll-down') {
    const next = scrollBy(state, 0.25);
    return { state: next, say: 'Je descends.' };
  }
  if (action.type === 'scroll-up') {
    const next = scrollBy(state, -0.25);
    return { state: next, say: 'Je remonte.' };
  }
  if (action.type === 'focus') {
    const anchor = scrollAnchor(action.id);
    if (anchor == null) return { state, say: '' };
    const next = focusOn(state, action.id, anchor);
    return { state: next, say: 'Je centre ' + action.id + '.' };
  }
  if (action.type === 'read') {
    return { state, say: documentSpeech(SAMPLE_CONTRACT) };
  }
  return { state, say: '' };
}
