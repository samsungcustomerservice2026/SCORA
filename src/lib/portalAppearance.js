import { createContext, useContext } from 'react';

/** Portal pictures an admin can replace from Admin → App layout. */
export const APPEARANCE_CARDS = [
  { key: 'pqa', group: 'Home gateway', label: 'PQA', fallback: '/pqa_logo.png', background: '#09090b', scale: 100, fit: 'contain', accent: '#eab308' },
  { key: 'tcs', group: 'Home gateway', label: 'TCS', fallback: '/fawzy-logo.png', background: '#000000', scale: 106, fit: 'contain', accent: '#3b82f6' },
  { key: 'challenge', group: 'Home gateway', label: 'SCORA Challenge', fallback: '/scora_challenge_logo.png', background: '#000000', scale: 110, fit: 'contain', accent: '#f97316' },
  { key: 'tcsMx', group: 'TCS divisions', label: 'MX', fallback: '/mx_logo.png', background: '#09090b', scale: 100, fit: 'cover', accent: '#a855f7' },
  { key: 'tcsDa', group: 'TCS divisions', label: 'DA', fallback: '/ce_logo.png', background: '#09090b', scale: 100, fit: 'cover', accent: '#f59e0b' },
  { key: 'tcsAv', group: 'TCS divisions', label: 'AV', fallback: '/av_division.png', background: '#3d3d3d', scale: 100, fit: 'contain', accent: '#06b6d4' },
  { key: 'pqaMx', group: 'PQA divisions', label: 'PQA MX', fallback: '/mx_logo.png', background: '#09090b', scale: 100, fit: 'cover', accent: '#a855f7' },
  { key: 'pqaCe', group: 'PQA divisions', label: 'PQA CE', fallback: '/ce_logo.png', background: '#09090b', scale: 100, fit: 'cover', accent: '#10b981' },
  { key: 'headerSamsung', group: 'Header', label: 'Samsung mark', fallback: '/sam_logo.png', background: '#000000', scale: 100, fit: 'contain', accent: '#ffffff' },
  { key: 'headerScora', group: 'Header', label: 'SCORA still mark', fallback: '/scora_brand_logo.png', background: '#000000', scale: 100, fit: 'contain', accent: '#eab308' },
];

const CARD_BY_KEY = Object.fromEntries(APPEARANCE_CARDS.map((card) => [card.key, card]));
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Home cards that can be reordered, renamed, or hidden. Default order matches the live gateway. */
export const GATEWAY_IDS = ['tcs', 'pqa', 'challenge'];

export const DEFAULT_SHELL_BACKGROUND = '#000000';
export const DEFAULT_HEADER_BACKGROUND = '#000000';

export function defaultAppearance() {
  return normalizeAppearance(null);
}

export function sanitizeHex(value, fallback) {
  const v = String(value || '').trim();
  return HEX.test(v) ? v.toLowerCase() : fallback;
}

export function sanitizeImageUrl(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (v.startsWith('/') && !v.startsWith('//') && !v.includes('..')) return v.slice(0, 500);
  try {
    const url = new URL(v);
    if (url.protocol === 'https:') return url.toString().slice(0, 900);
  } catch {
    /* reject */
  }
  return '';
}

export function clampScale(value, fallback) {
  return clampInt(value, fallback, 40, 180);
}

export function clampInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function cleanLine(value, max) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

export function optionalHex(value) {
  const v = String(value || '').trim();
  return HEX.test(v) ? v.toLowerCase() : '';
}

export function normalizeGatewayOrder(value) {
  const seen = new Set();
  const order = [];
  for (const key of Array.isArray(value) ? value : []) {
    if (GATEWAY_IDS.includes(key) && !seen.has(key)) {
      seen.add(key);
      order.push(key);
    }
  }
  for (const key of GATEWAY_IDS) {
    if (!seen.has(key)) order.push(key);
  }
  return order;
}

export function normalizeCard(key, saved) {
  const def = CARD_BY_KEY[key];
  if (!def) return null;
  const fit = saved?.fit === 'cover' || saved?.fit === 'contain' ? saved.fit : def.fit;
  return {
    imageUrl: sanitizeImageUrl(saved?.imageUrl),
    scale: clampScale(saved?.scale, def.scale),
    background: sanitizeHex(saved?.background, def.background),
    fit,
    accent: sanitizeHex(saved?.accent, def.accent),
    offsetX: clampInt(saved?.offsetX, 0, -40, 40),
    offsetY: clampInt(saved?.offsetY, 0, -40, 40),
    rotate: clampInt(saved?.rotate, 0, -180, 180),
    opacity: clampInt(saved?.opacity, 100, 20, 100),
    padding: clampInt(saved?.padding, 0, 0, 48),
    radius: clampInt(saved?.radius, 0, 0, 80),
    borderWidth: clampInt(saved?.borderWidth, 0, 0, 12),
  };
}

export function normalizeAppearance(raw) {
  const cards = {};
  for (const def of APPEARANCE_CARDS) {
    cards[def.key] = normalizeCard(def.key, raw?.cards?.[def.key]);
  }
  const gatewayCopy = {};
  for (const id of GATEWAY_IDS) {
    gatewayCopy[id] = {
      title: cleanLine(raw?.gatewayCopy?.[id]?.title, 40),
      subtitle: cleanLine(raw?.gatewayCopy?.[id]?.subtitle, 60),
    };
  }
  return {
    shellBackground: sanitizeHex(raw?.shellBackground, DEFAULT_SHELL_BACKGROUND),
    headerBackground: sanitizeHex(raw?.headerBackground, DEFAULT_HEADER_BACKGROUND),
    bootText: cleanLine(raw?.bootText, 60),
    slogan: cleanLine(raw?.slogan, 90),
    buttonColor: optionalHex(raw?.buttonColor),
    gogoImageUrl: sanitizeImageUrl(raw?.gogoImageUrl),
    launchAnimation: raw?.launchAnimation === true,
    gatewayOrder: normalizeGatewayOrder(raw?.gatewayOrder),
    gatewayHidden: {
      tcs: raw?.gatewayHidden?.tcs === true,
      pqa: raw?.gatewayHidden?.pqa === true,
      challenge: raw?.gatewayHidden?.challenge === true,
    },
    gatewayCopy,
    cards,
  };
}

/** Resolved picture for a portal surface. `custom` is true after an admin upload. */
export function cardView(appearance, key) {
  const def = CARD_BY_KEY[key];
  const card = appearance?.cards?.[key] || normalizeCard(key, null);
  return {
    ...card,
    label: def?.label || key,
    src: card.imageUrl || def?.fallback || '',
    custom: Boolean(card.imageUrl),
  };
}

export function cardFrameStyle(card) {
  const style = {
    backgroundColor: card.background,
    borderColor: card.accent,
  };
  if (card.padding > 0) style.padding = `${card.padding}px`;
  if (card.radius > 0) style.borderRadius = `${card.radius}px`;
  if (card.borderWidth > 0) style.borderWidth = `${card.borderWidth}px`;
  return style;
}

export function cardImageStyle(card) {
  const scale = (card.scale || 100) / 100;
  return {
    objectFit: card.fit,
    opacity: (card.opacity ?? 100) / 100,
    transform: `translate(${card.offsetX || 0}%, ${card.offsetY || 0}%) scale(${scale}) rotate(${card.rotate || 0}deg)`,
  };
}

export const PortalAppearanceContext = createContext(defaultAppearance());

export function usePortalAppearance() {
  return useContext(PortalAppearanceContext);
}
