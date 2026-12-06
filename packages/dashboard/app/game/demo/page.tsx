'use client';
import { useEffect, useMemo, useState } from 'react';
import config from './demo.config.json';
import type { AdButton, DemoAd, DemoConfig, SavedCard, SavedOffer, SavedPlace } from './lib/types';
import { IPhoneFrame } from '../components/IPhoneFrame';
import { usePersistedState } from '../lib/usePersistence';
import { T } from './lib/theme';
import { fmtClock } from './lib/timeline';
import { useDemoPlayback } from './lib/useDemoPlayback';
import { logEvent, newSession } from './lib/events';
import { buildIcs, buildVcard, download, mapsUrl } from './lib/actions';
import { SpotPlayer } from './components/SpotPlayer';
import { AboutSheet, ClaimSheet, DemoWallet, JoinSheet, ghost, primary } from './components/Sheets';

const cfg = config as unknown as DemoConfig;
const uid = () => Math.random().toString(36).slice(2, 10);
const JUMPS = [25, 265, 505, 745, 985];
const JUMP_NAMES = ['Pick Six', 'OU Health', "Bubba's 33", 'Church', 'Legal group'];

type Sheet = null | { kind: 'about' } | { kind: 'claim'; ad: DemoAd; b: AdButton } | { kind: 'join'; ad: DemoAd; b: AdButton };

export default function DemoPage() {
  const [params, setParams] = useState({ debug: false, forceYt: false, startAt: 0, muted: false });
  const [paramsReady, setParamsReady] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ debug: q.get('debug') === '1', forceYt: q.get('src') === 'yt', startAt: Number(q.get('t') ?? 0) || 0, muted: q.get('mute') === '1' });
    setParamsReady(true);
  }, []);

  if (!paramsReady) return null;
  return <Demo params={params} />;
}

function Demo({ params }: { params: { debug: boolean; forceYt: boolean; startAt: number; muted: boolean } }) {
  const pb = useDemoPlayback(cfg, params);
  const [tab, setTab] = useState<'offer' | 'wallet'>('offer');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [offers, setOffers] = usePersistedState<SavedOffer[]>('demo_offers', []);
  const [places, setPlaces] = usePersistedState<SavedPlace[]>('demo_places', []);
  const [cards, setCards] = usePersistedState<SavedCard[]>('demo_cards', []);
  const { ad, cut } = pb;
  const playing = pb.state === 'playing';
  const savedCount = offers.length + places.length + cards.length;
  const showBtn = (b: AdButton) => !(b.status === 'verify' && cfg.hideUnverified && !params.debug);
  const adId = ad.ad?.id ?? null;

  const claim = (a: DemoAd, b: AdButton) => {
    const code = String(b.code ?? '');
    if (!offers.some(o => o.adId === a.id && o.code === code)) {
      setOffers(p => [...p, { id: uid(), adId: a.id, brand: a.brand, title: String(b.offerTitle ?? ''), detail: String(b.offerDetail ?? ''), code, ts: Date.now() }]);
    }
    logEvent('claim', cut, a.id);
    setSheet({ kind: 'claim', ad: a, b });
  };
  const savePlace = (a: DemoAd, b: AdButton) => {
    const name = String(b.placeName ?? a.brand);
    if (!places.some(x => x.adId === a.id && x.name === name)) {
      setPlaces(p => [...p, { id: uid(), adId: a.id, brand: a.brand, name, addressLines: (b.addressLines as string[]) ?? [], ts: Date.now() }]);
    }
    logEvent('save_address', cut, a.id);
  };
  const joinCard = (a: DemoAd, b: AdButton) => {
    const program = String(b.programName ?? '');
    if (!cards.some(c => c.adId === a.id && c.program === program)) {
      setCards(p => [...p, { id: uid(), adId: a.id, brand: a.brand, program, perk: String(b.perk ?? ''), ts: Date.now() }]);
    }
    logEvent('join', cut, a.id);
  };

  const reset = () => {
    setOffers([]); setPlaces([]); setCards([]);
    newSession();
    pb.seek(0);
    setTab('offer');
  };

  const topH = '45%';
  const untilFirst = Math.max(0, Math.ceil((ad.nextStart - cut)));

  const buttonEls = (a: DemoAd) => a.buttons.map((b, i) => {
    if (!showBtn(b)) {
      return params.debug ? <span key={i} style={{ background: T.surface2, color: T.muted, fontSize: 12, padding: '6px 10px', borderRadius: 8 }}>Needs verification: {b.type}</span> : null;
    }
    const claimed = b.type === 'claim' && offers.some(o => o.adId === a.id && o.code === b.code);
    const joined = b.type === 'join' && cards.some(c => c.adId === a.id && c.program === b.programName);
    const saved = b.type === 'save_address' && places.some(x => x.adId === a.id && x.name === (b.placeName ?? a.brand));
    const st = { ...(b.type === 'claim' || b.type === 'join' ? primary : { ...primary, background: T.surface2, color: T.text, border: `1px solid ${T.border}` }), minHeight: 44, flex: '1 1 140px' } as React.CSSProperties;
    switch (b.type) {
      case 'claim': return <button key={i} style={st} onClick={() => claim(a, b)}>{claimed ? 'Claimed' : cfg.labels.claim}</button>;
      case 'join': return <button key={i} style={st} onClick={() => { joinCard(a, b); setSheet({ kind: 'join', ad: a, b }); }}>{joined ? 'Joined' : 'Join loyalty program'}</button>;
      case 'link': return <a key={i} style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={String(b.url)} target="_blank" rel="noopener noreferrer" onClick={() => logEvent('link_open', cut, a.id)}>{b.label ?? 'Open link'}</a>;
      case 'call': return <a key={i} style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={`tel:${String(b.tel)}`} onClick={() => logEvent('call', cut, a.id)}>{b.label ?? 'Call'}</a>;
      case 'calendar': return <button key={i} style={st} onClick={() => { download('sunday-services.ics', buildIcs(String(b.title), b.times as string[], String(b.rrule), String(b.timezone)), 'text/calendar'); logEvent('calendar_add', cut, a.id); }}>{b.label ?? 'Add to calendar'}</button>;
      case 'save_address': {
        const lines = (b.addressLines as string[]) ?? [];
        const name = String(b.placeName ?? a.brand);
        return saved
          ? <div key={i} style={{ display: 'flex', gap: 8, flex: '1 1 100%' }}>
              <a style={{ ...st, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={mapsUrl(name, lines)} target="_blank" rel="noopener noreferrer">Open in Maps</a>
              <button style={st} onClick={() => download('place.vcf', buildVcard(name, lines), 'text/vcard')}>Add to contacts</button>
            </div>
          : <button key={i} style={st} onClick={() => savePlace(a, b)}>Save address</button>;
      }
    }
    return null;
  });

  const visibleButtons = ad.ad ? ad.ad.buttons.filter(showBtn).length : 0;

  return (
    <div style={{ display: 'flex', gap: '2.5rem', justifyContent: 'center', alignItems: 'flex-start', flexWrap: 'wrap', padding: '0 12px', fontFamily: 'Inter, system-ui, sans-serif', height: '100%', overflowY: 'auto' }}>
      <style>{`@keyframes wv{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){.wv{animation:none!important}}`}</style>

      {/* Controls, outside the phone */}
      <div style={{ width: 300, color: T.text, paddingTop: 24 }}>
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>20 minute demo</div>
        <div style={{ fontSize: 14, color: T.muted, marginBottom: 14 }}>Mustang vs Owasso, Round 2. The game plays on top. Five local sponsor spots appear below as interactive ads.</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <button style={{ ...primary, minWidth: 96 }} onClick={() => (pb.started ? pb.toggle() : pb.start())}>{playing ? 'Pause' : 'Play'}</button>
          <div style={{ fontSize: 14, color: T.muted }}>{fmtClock(cut)} / {fmtClock(cfg.totalCutSec)}</div>
        </div>
        <input type="range" min={0} max={cfg.totalCutSec - 1} step={1} value={Math.floor(cut)} aria-label="Seek"
          onChange={e => { if (!pb.started) pb.start(); pb.seek(Number(e.target.value)); }} style={{ width: '100%', accentColor: T.teal }} />
        <div style={{ fontSize: 12, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: 1, margin: '14px 0 6px' }}>Jump to a sponsor</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {JUMPS.map((j, i) => (
            <button key={j} style={{ ...ghost, minHeight: 44 }} onClick={() => { if (!pb.started) pb.start(); pb.seek(j); }}>{JUMP_NAMES[i]} {fmtClock(j)}</button>
          ))}
        </div>
        <div style={{ fontSize: 13, color: T.faint, marginTop: 14 }}>Private prototype. Not linked from the public site.</div>
      </div>

      <IPhoneFrame points={0}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg, overflow: 'hidden', position: 'relative' }}>
          {/* Top window: nothing is drawn over the player */}
          <div style={{ height: topH, flexShrink: 0, background: '#000', minHeight: 200 }}>
            <div ref={pb.topRef} style={{ width: '100%', height: '100%', minHeight: 200 }} />
          </div>
          <div style={{ fontSize: 12, color: T.muted, padding: '3px 12px', background: T.surface, flexShrink: 0 }}>Mustang vs Owasso, Round 2. Video credit: Dawn 2 Dusk Productions</div>
          <div style={{ minHeight: 22, display: 'flex', alignItems: 'center', gap: 8, padding: '2px 12px', background: T.surface2, flexShrink: 0 }}>
            <div style={{ fontSize: 12, color: T.gold, flex: 1, lineHeight: 1.25 }}>{cfg.labels.strip}</div>
            <button onClick={() => setSheet({ kind: 'about' })} style={{ ...ghost, minHeight: 44, minWidth: 44, border: 'none', color: T.teal }}>About</button>
          </div>

          {/* Lower pane */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
            <div style={{ position: 'absolute', inset: 0, bottom: 52, overflow: 'hidden' }}>
              {/* Offer pane (kept mounted so the spot player persists) */}
              <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', padding: 12, visibility: tab === 'offer' ? 'visible' : 'hidden' }}>
                {!ad.ad && (
                  <div style={{ textAlign: 'center', color: T.muted, padding: '8px 0' }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>Local sponsors are next</div>
                    <div style={{ fontSize: 13 }}>First spot in {untilFirst} seconds</div>
                  </div>
                )}
                {ad.ad && (
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: T.text }}>{ad.ad.brand}</div>
                      <span style={{ fontSize: 12, color: T.muted, background: T.surface2, borderRadius: 8, padding: '2px 8px' }}>{ad.ad.category}</span>
                    </div>
                    <div style={{ fontSize: 14, color: T.text, marginTop: 2 }}>{ad.ad.headline}</div>
                  </div>
                )}
                <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', minHeight: ad.ad ? 200 : 0, display: ad.ad ? 'block' : 'none', borderRadius: 12, overflow: 'hidden', background: '#000' }}>
                  {ad.ad?.visual !== 'audio_only' && (
                    <SpotPlayer ad={ad.ad} active={ad.phase === 'spot'} intoSpot={ad.intoSpot} playing={playing} mode={pb.mode} youtubeId={cfg.source.youtubeId} base={process.env.NEXT_PUBLIC_DEMO_ASSET_BASE} />
                  )}
                  {(ad.phase === 'hold' || ad.ad?.visual === 'audio_only') && ad.ad && (
                    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, ${T.surface2}, ${T.purple}55)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 3, height: 28, alignItems: 'center' }} aria-hidden>
                        {Array.from({ length: 9 }).map((_, i) => <div key={i} className="wv" style={{ width: 4, height: 28, background: T.teal, borderRadius: 2, animation: ad.phase === 'spot' ? `wv ${0.6 + (i % 4) * 0.15}s ease-in-out infinite` : 'none', transform: 'scaleY(.4)' }} />)}
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: T.text }}>{ad.ad.headline}</div>
                      {cfg.ads.find(x => x.id === ad.ad!.id)?.allowReplay && ad.phase === 'hold' && (
                        <button style={{ ...ghost, minHeight: 44 }} onClick={() => pb.seek(ad.ad!.startCut, 'replay')}>Replay spot</button>
                      )}
                    </div>
                  )}
                </div>
                {ad.ad && (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>{buttonEls(ad.ad)}</div>
                    {visibleButtons === 0 && !params.debug && <div style={{ fontSize: 13, color: T.muted, marginTop: 8 }}>Contact details are added once confirmed.</div>}
                    {params.debug && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }} />}
                    <div style={{ fontSize: 12, color: T.faint, marginTop: 8 }}>
                      Ad starts at {fmtClock(ad.ad.startCut)}, next ad at {ad.nextStart >= cfg.totalCutSec ? 'the end' : fmtClock(ad.nextStart)}
                    </div>
                  </>
                )}
              </div>
              {tab === 'wallet' && (
                <div style={{ position: 'absolute', inset: 0, background: T.bg }}>
                  <DemoWallet offers={offers} places={places} cards={cards}
                    removeOffer={id => setOffers(p => p.filter(x => x.id !== id))}
                    removePlace={id => setPlaces(p => p.filter(x => x.id !== id))}
                    removeCard={id => setCards(p => p.filter(x => x.id !== id))}
                    reset={reset} />
                </div>
              )}

              {!pb.started && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(13,15,20,.94)', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: T.text }}>Mustang vs Owasso, 20 minutes</div>
                  <div style={{ fontSize: 14, color: T.muted }}>Tap to start with sound. Sponsor spots appear here during the game.</div>
                  <button style={{ ...primary, minWidth: 160 }} disabled={!pb.ready} onClick={pb.start}>{pb.ready ? 'Tap to start' : 'Loading'}</button>
                </div>
              )}
              {pb.state === 'ended' && (
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(13,15,20,.94)', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20, textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: T.text }}>End of the demo</div>
                  <div style={{ fontSize: 14, color: T.muted }}>Check the Wallet to see what you saved.</div>
                  <button style={primary} onClick={() => { pb.seek(0); void pb.toggle(); }}>Watch again</button>
                </div>
              )}

              {sheet?.kind === 'about' && <AboutSheet onClose={() => setSheet(null)} />}
              {sheet?.kind === 'claim' && <ClaimSheet brand={sheet.ad.brand} title={String(sheet.b.offerTitle ?? '')} detail={String(sheet.b.offerDetail ?? '')} code={String(sheet.b.code ?? '')} onClose={() => setSheet(null)} />}
              {sheet?.kind === 'join' && <JoinSheet brand={sheet.ad.brand} program={String(sheet.b.programName ?? '')} perk={String(sheet.b.perk ?? '')} joined={cards.some(c => c.adId === sheet.ad.id && c.program === sheet.b.programName)} onJoin={() => joinCard(sheet.ad, sheet.b)} onClose={() => setSheet(null)} />}
            </div>

            {/* Tab bar */}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, display: 'flex', background: T.surface, borderTop: `1px solid ${T.border}` }}>
              {(['offer', 'wallet'] as const).map(k => (
                <button key={k} onClick={() => { setTab(k); if (k === 'wallet') logEvent('wallet_open', cut, adId); }}
                  style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: tab === k ? T.teal : T.muted, position: 'relative' }}>
                  {k === 'offer' ? 'Offer' : 'Wallet'}
                  {k === 'wallet' && savedCount > 0 && <span style={{ position: 'absolute', top: 8, marginLeft: 6, minWidth: 16, height: 16, borderRadius: 8, background: T.red, color: '#fff', fontSize: 11, lineHeight: '16px' }}>{savedCount}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </IPhoneFrame>

      {params.debug && (
        <div style={{ position: 'fixed', left: 8, bottom: 8, background: '#000c', color: '#9f9', fontSize: 12, padding: 6, fontFamily: 'monospace', zIndex: 99 }}>
          cut {cut.toFixed(1)} {pb.state} {pb.mode} ad {adId ?? 'none'} {ad.phase} into {ad.intoSpot.toFixed(1)}
        </div>
      )}
    </div>
  );
}
