import { describe, expect, it } from 'vitest';
import { cardView, normalizeAppearance, sanitizeImageUrl } from '../src/lib/portalAppearance.js';

describe('portal appearance', () => {
  it('keeps the built-in PQA logo until an admin uploads one', () => {
    const view = cardView(normalizeAppearance(null), 'pqa');
    expect(view.src).toBe('/pqa_logo.png');
    expect(view.custom).toBe(false);
    expect(view.background).toBe('#09090b');
  });

  it('applies a saved picture, size, and background', () => {
    const view = cardView(normalizeAppearance({
      cards: {
        pqa: { imageUrl: 'https://firebasestorage.googleapis.com/v0/b/x/o/pqa.png', scale: 80, background: '#112233', fit: 'cover' },
      },
    }), 'pqa');
    expect(view.custom).toBe(true);
    expect(view.src).toContain('https://firebasestorage.googleapis.com/');
    expect(view.scale).toBe(80);
    expect(view.background).toBe('#112233');
    expect(view.fit).toBe('cover');
  });

  it('keeps the live gateway until an admin saves a change', () => {
    const view = normalizeAppearance(null);
    expect(view.gatewayOrder).toEqual(['tcs', 'pqa', 'challenge']);
    expect(view.gatewayHidden).toEqual({ tcs: false, pqa: false, challenge: false });
    expect(view.launchAnimation).toBe(false);
    expect(view.bootText).toBe('');
    expect(view.cards.pqa.offsetX).toBe(0);
    expect(view.cards.pqa.opacity).toBe(100);
  });

  it('rejects unsafe image links and out-of-range sizes', () => {
    expect(sanitizeImageUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeImageUrl('http://example.com/a.png')).toBe('');
    const view = cardView(normalizeAppearance({ cards: { tcs: { scale: 999, imageUrl: '/ok.png' } } }), 'tcs');
    expect(view.scale).toBe(180);
    expect(view.src).toBe('/ok.png');
  });
});
