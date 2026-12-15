'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { APPEARANCE_CARDS, GATEWAY_IDS, cardFrameStyle, cardImageStyle, defaultAppearance, normalizeAppearance } from '../../lib/portalAppearance';
import { loadPortalAppearance, savePortalAppearance, uploadPortalImage } from '../../services/portalAppearanceService';

function ColorField({ label, value, onChange, disabled, allowEmpty = false }) {
  const picker = value?.length === 7 ? value : '#000000';
  return (
    <label className="flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={picker}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer rounded border border-white/10 bg-transparent disabled:cursor-not-allowed"
          aria-label={label}
        />
        <span className="font-mono text-[10px] text-zinc-300">{value || (allowEmpty ? 'Default' : '')}</span>
      </span>
    </label>
  );
}

function Slider({ label, value, min, max, suffix = '', disabled, onChange }) {
  return (
    <label className="block space-y-2">
      <span className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        <span>{label}</span>
        <span className="text-zinc-200">{value}{suffix}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-amber-400"
      />
    </label>
  );
}

function Fold({ id, title, hint, open, onToggle, children }) {
  const shown = open.has(id);
  return (
    <section className="rounded-2xl border border-white/10 bg-black/30 overflow-hidden">
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.03]"
        aria-expanded={shown}
      >
        <span className="min-w-0">
          <span className="block text-[11px] font-black uppercase tracking-[0.18em] text-white">{title}</span>
          <span className="block text-[10px] text-zinc-500 mt-0.5">{hint}</span>
        </span>
        <span className="shrink-0 text-[10px] font-black uppercase tracking-widest text-amber-300">
          {shown ? 'Fold' : 'Unfold'}
        </span>
      </button>
      {shown ? <div className="px-4 pb-4 space-y-4">{children}</div> : null}
    </section>
  );
}

function PictureCard({ def, card, canEdit, busy, gateway, onUpload, onPatch, onReset, onMove, onCopy, onHide }) {
  const src = card.imageUrl || def.fallback;
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-4 space-y-4">
      <div className="flex items-center gap-4">
        <div
          className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border flex items-center justify-center"
          style={cardFrameStyle(card)}
        >
          <img src={src} alt="" className="h-full w-full" style={cardImageStyle(card)} />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-black uppercase tracking-tight text-white">{def.label}</p>
          <p className="text-[10px] text-zinc-500">{card.imageUrl ? 'Custom picture in the draft' : 'Built-in picture'}</p>
        </div>
      </div>

      {gateway ? (
        <div className="space-y-3 rounded-xl border border-white/5 bg-black/40 p-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!canEdit} onClick={() => onMove(-1)} className="px-3 py-1.5 rounded-lg border border-white/10 text-[10px] font-black uppercase tracking-widest text-zinc-300 disabled:opacity-40">Move earlier</button>
            <button type="button" disabled={!canEdit} onClick={() => onMove(1)} className="px-3 py-1.5 rounded-lg border border-white/10 text-[10px] font-black uppercase tracking-widest text-zinc-300 disabled:opacity-40">Move later</button>
          </div>
          <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-300">
            <input type="checkbox" checked={!gateway.hidden} disabled={!canEdit} onChange={(e) => onHide(!e.target.checked)} />
            Show on the home gateway
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Title</span>
            <input
              value={gateway.title}
              disabled={!canEdit}
              placeholder="Leave empty for the current title"
              onChange={(e) => onCopy({ title: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Subtitle</span>
            <input
              value={gateway.subtitle}
              disabled={!canEdit}
              placeholder="Leave empty for the current subtitle"
              onChange={(e) => onCopy({ subtitle: e.target.value })}
              className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </label>
        </div>
      ) : null}

      <label className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-amber-200 cursor-pointer hover:bg-amber-500/20">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          disabled={!canEdit || busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            onUpload(file);
          }}
        />
        {busy ? 'Uploading…' : 'Upload picture'}
      </label>

      <Slider label="Size" value={card.scale} min={40} max={180} suffix="%" disabled={!canEdit} onChange={(scale) => onPatch({ scale })} />
      <Slider label="Move sideways" value={card.offsetX} min={-40} max={40} suffix="%" disabled={!canEdit} onChange={(offsetX) => onPatch({ offsetX })} />
      <Slider label="Move up / down" value={card.offsetY} min={-40} max={40} suffix="%" disabled={!canEdit} onChange={(offsetY) => onPatch({ offsetY })} />
      <Slider label="Rotate" value={card.rotate} min={-180} max={180} suffix="°" disabled={!canEdit} onChange={(rotate) => onPatch({ rotate })} />
      <Slider label="Opacity" value={card.opacity} min={20} max={100} suffix="%" disabled={!canEdit} onChange={(opacity) => onPatch({ opacity })} />
      <Slider label="Padding" value={card.padding} min={0} max={48} suffix="px" disabled={!canEdit} onChange={(padding) => onPatch({ padding })} />
      <Slider label="Corner radius" value={card.radius} min={0} max={80} suffix="px" disabled={!canEdit} onChange={(radius) => onPatch({ radius })} />
      <Slider label="Border thickness" value={card.borderWidth} min={0} max={12} suffix="px" disabled={!canEdit} onChange={(borderWidth) => onPatch({ borderWidth })} />

      <ColorField label="Background" value={card.background} disabled={!canEdit} onChange={(background) => onPatch({ background })} />
      <ColorField label="Frame color" value={card.accent} disabled={!canEdit} onChange={(accent) => onPatch({ accent })} />

      <label className="flex items-center justify-between gap-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        <span>Fit</span>
        <select
          value={card.fit}
          disabled={!canEdit}
          onChange={(e) => onPatch({ fit: e.target.value })}
          className="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-[10px] font-black uppercase tracking-widest text-white"
        >
          <option value="contain">Fit inside</option>
          <option value="cover">Fill frame</option>
        </select>
      </label>

      <button
        type="button"
        disabled={!canEdit}
        onClick={onReset}
        className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white disabled:opacity-40"
      >
        Reset this picture
      </button>
    </div>
  );
}

export default function PortalAppearancePanel({ canEdit, updatedBy = 'admin', onApplied }) {
  const [draft, setDraft] = useState(defaultAppearance);
  const [saved, setSaved] = useState(defaultAppearance);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [open, setOpen] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    loadPortalAppearance().then((next) => {
      if (cancelled) return;
      setDraft(next);
      setSaved(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = useMemo(
    () => JSON.stringify(normalizeAppearance(draft)) !== JSON.stringify(normalizeAppearance(saved)),
    [draft, saved],
  );

  const byGroup = useMemo(() => {
    const map = new Map();
    for (const card of APPEARANCE_CARDS) {
      if (!map.has(card.group)) map.set(card.group, []);
      map.get(card.group).push(card);
    }
    return map;
  }, []);

  function toggle(id) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function patchCard(key, patch) {
    setDraft((prev) => normalizeAppearance({
      ...prev,
      cards: { ...prev.cards, [key]: { ...prev.cards[key], ...patch } },
    }));
  }

  function patchRoot(patch) {
    setDraft((prev) => normalizeAppearance({ ...prev, ...patch }));
  }

  async function onUpload(key, file) {
    if (!file || !canEdit) return;
    setBusyKey(key);
    setStatus('Uploading into the draft…');
    try {
      const imageUrl = await uploadPortalImage(key, file);
      if (key === 'gogo') patchRoot({ gogoImageUrl: imageUrl });
      else patchCard(key, { imageUrl });
      setStatus('Picture is in the draft. Press Save to show it on the site.');
    } catch (err) {
      setStatus(err?.code === 'storage/unauthorized'
        ? 'Upload was refused by Storage. Try a PNG or JPG under 8 MB.'
        : (err?.message || 'Upload failed.'));
    } finally {
      setBusyKey('');
    }
  }

  async function publish() {
    if (!canEdit || saving) return;
    setSaving(true);
    setStatus('Saving…');
    try {
      const clean = await savePortalAppearance(draft, updatedBy);
      setDraft(clean);
      setSaved(clean);
      onApplied?.(clean);
      setStatus('Saved. Visitors now see this layout.');
    } catch (err) {
      setStatus(err?.code === 'permission-denied'
        ? 'Save blocked for this account. Display write access is required.'
        : (err?.message || 'Could not save the layout.'));
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    setDraft(saved);
    setStatus('Draft discarded. The live site is unchanged.');
  }

  function renderPictures(groupName) {
    const cards = byGroup.get(groupName) || [];
    return (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {cards.map((def) => {
          const isGateway = GATEWAY_IDS.includes(def.key);
          return (
            <PictureCard
              key={def.key}
              def={def}
              card={draft.cards[def.key]}
              canEdit={canEdit}
              busy={busyKey === def.key}
              gateway={isGateway ? {
                hidden: draft.gatewayHidden[def.key],
                title: draft.gatewayCopy[def.key]?.title || '',
                subtitle: draft.gatewayCopy[def.key]?.subtitle || '',
              } : null}
              onUpload={(file) => onUpload(def.key, file)}
              onPatch={(patch) => patchCard(def.key, patch)}
              onReset={() => patchCard(def.key, defaultAppearance().cards[def.key])}
              onMove={(dir) => {
                setDraft((prev) => {
                  const order = [...prev.gatewayOrder];
                  const index = order.indexOf(def.key);
                  const next = index + dir;
                  if (index < 0 || next < 0 || next >= order.length) return prev;
                  [order[index], order[next]] = [order[next], order[index]];
                  return normalizeAppearance({ ...prev, gatewayOrder: order });
                });
              }}
              onHide={(hidden) => patchRoot({
                gatewayHidden: { ...draft.gatewayHidden, [def.key]: hidden },
              })}
              onCopy={(copy) => patchRoot({
                gatewayCopy: {
                  ...draft.gatewayCopy,
                  [def.key]: { ...draft.gatewayCopy[def.key], ...copy },
                },
              })}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] border border-amber-500/20 bg-zinc-900/35 p-6 md:p-8 space-y-4">
      <div className="sticky top-0 z-10 flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-zinc-950/95 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-[9px] font-black uppercase tracking-[0.35em] text-amber-400">App layout</p>
          <p className="text-[11px] font-bold text-white">
            {dirty ? 'Draft only. Nothing changes on the site until you save.' : 'The live site matches this layout.'}
          </p>
          {status ? <p className="text-[10px] font-bold text-amber-200/90">{status}</p> : null}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!dirty || saving}
            onClick={discard}
            className="px-4 py-2.5 rounded-xl border border-white/10 text-[10px] font-black uppercase tracking-widest text-zinc-300 disabled:opacity-40"
          >
            Discard
          </button>
          <button
            type="button"
            disabled={!canEdit || !dirty || saving}
            onClick={publish}
            className="px-4 py-2.5 rounded-xl bg-amber-400 text-black text-[10px] font-black uppercase tracking-widest disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <Fold id="gateway" title="1. Home gateway" hint="Order, titles, and the TCS, PQA, and Challenge pictures." open={open} onToggle={toggle}>
        {renderPictures('Home gateway')}
      </Fold>
      <Fold id="tcs" title="2. TCS divisions" hint="MX, DA, and AV pictures." open={open} onToggle={toggle}>
        {renderPictures('TCS divisions')}
      </Fold>
      <Fold id="pqa" title="3. PQA divisions" hint="PQA MX and CE pictures." open={open} onToggle={toggle}>
        {renderPictures('PQA divisions')}
      </Fold>
      <Fold id="header" title="4. Header" hint="Samsung and SCORA marks, the bar color, and the slogan." open={open} onToggle={toggle}>
        <ColorField label="Header bar" value={draft.headerBackground} disabled={!canEdit} onChange={(headerBackground) => patchRoot({ headerBackground })} />
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Slogan</span>
          <input
            value={draft.slogan}
            disabled={!canEdit}
            placeholder="Leave empty to keep “Earn Your Tier • Own Your Title”"
            onChange={(e) => patchRoot({ slogan: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white"
          />
        </label>
        {renderPictures('Header')}
      </Fold>
      <Fold id="site" title="5. Boot line and page color" hint="The loading line and the page background. Empty text keeps the current line." open={open} onToggle={toggle}>
        <ColorField label="Page background" value={draft.shellBackground} disabled={!canEdit} onChange={(shellBackground) => patchRoot({ shellBackground })} />
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Boot line</span>
          <input
            value={draft.bootText}
            disabled={!canEdit}
            placeholder="Syncing SCORA..."
            onChange={(e) => patchRoot({ bootText: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-white"
          />
        </label>
        <ColorField
          label="Gateway accent"
          value={draft.buttonColor}
          allowEmpty
          disabled={!canEdit}
          onChange={(buttonColor) => patchRoot({ buttonColor })}
        />
        {draft.buttonColor ? (
          <button type="button" disabled={!canEdit} onClick={() => patchRoot({ buttonColor: '' })} className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white">
            Use the current blue accent
          </button>
        ) : null}
      </Fold>
      <Fold id="gogo" title="6. GoGo picture" hint="Replaces the idle GoGo. Talking poses stay as they are until you save a picture." open={open} onToggle={toggle}>
        <div className="flex items-center gap-4">
          <img src={draft.gogoImageUrl || '/gogo/idle.png'} alt="" className="h-24 w-auto object-contain" />
          <label className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[10px] font-black uppercase tracking-widest text-amber-200 cursor-pointer">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              disabled={!canEdit || busyKey === 'gogo'}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                onUpload('gogo', file);
              }}
            />
            {busyKey === 'gogo' ? 'Uploading…' : 'Upload GoGo picture'}
          </label>
        </div>
        {draft.gogoImageUrl ? (
          <button type="button" disabled={!canEdit} onClick={() => patchRoot({ gogoImageUrl: '' })} className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white">
            Use the built-in GoGo
          </button>
        ) : null}
      </Fold>
      <Fold id="motion" title="7. Portal open animation" hint="Off keeps today’s instant open. Turn it on, then Save, to play the launch animation." open={open} onToggle={toggle}>
        <label className="flex items-center gap-3 text-[11px] font-bold text-zinc-200">
          <input
            type="checkbox"
            checked={draft.launchAnimation === true}
            disabled={!canEdit}
            onChange={(e) => patchRoot({ launchAnimation: e.target.checked })}
          />
          Play the portal open animation
        </label>
      </Fold>
    </div>
  );
}
