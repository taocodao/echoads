'use client';
import { useEffect, useRef, useState } from 'react';
import { T } from '../lib/theme';
import { cfg, makeToken } from '../lib/useLoop';
import { ladderPct, lineComplete, stopsDone, townProgress } from '../lib/machine';
import type { Action, LoopState, PassOffer } from '../lib/types';
import { card, chip, ghost, green, label, primary } from './ui';
import { LockScreenMock } from './LockScreenMock';
import type { Tab as BeatTab } from '../lib/runOfShow';

type Tab = 'play' | 'offers' | 'pass' | 'season';
interface P { state: LoopState; dispatch: (a: Action) => void }

const pctTitle = (o: PassOffer, pct: number) => (o.source === 'pick' ? o.title.replace(/^\d+/, String(pct)) : o.title);

function OfferCard({ o, pct, action }: { o: PassOffer; pct: number; action?: React.ReactNode }) {
  const m = cfg.merchants[o.merchant];
  return (
    <div style={{ ...card, borderLeft: `4px solid ${m.color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ fontWeight: 800, color: T.text }}>{m.name}</div>
        <span style={chip(o.status === 'confirmed' ? T.green : o.status === 'claimed' ? T.teal : T.gold)}>
          {o.status === 'confirmed' ? 'Visited' : o.status === 'claimed' ? 'Saved' : 'New'}
        </span>
      </div>
      <div style={{ color: T.text, fontWeight: 700, marginTop: 4 }}>{pctTitle(o, pct)}</div>
      <div style={{ color: T.muted, fontSize: 14, marginBottom: action ? 8 : 0 }}>{o.detail}</div>
      {action}
    </div>
  );
}

function PlayTab({ state, dispatch, go }: P & { go: (t: Tab) => void }) {
  const cells = cfg.cardCells;
  const marked = cells.filter(c => state.card.includes(c)).length;
  const fresh = state.offers.filter(o => o.status === 'shown');
  const recent = state.offers.filter(o => o.source === 'moment' && o.status !== 'shown').slice(-1);
  return (
    <div>
      <div style={card}>
        <div style={label}>Game Card</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {cells.map(c => <span key={c} style={chip(state.card.includes(c) ? T.teal : T.surface2)}><span style={{ color: state.card.includes(c) ? '#04211d' : T.muted }}>{c}</span></span>)}
        </div>
        <div style={{ height: 8, background: T.surface2, borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${(marked / cells.length) * 100}%`, height: '100%', background: T.teal, transition: 'width .4s' }} />
        </div>
        <div style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>
          {lineComplete(state, cfg) ? 'Line complete. Nice.' : `${marked} of ${cells.length} marked. A line is ${cfg.cardLineAt} in a row of moments.`}
        </div>
      </div>
      {state.questionOpen && (
        <div style={card}>
          <div style={label}>Timed question</div>
          <div style={{ color: T.text, fontWeight: 700, marginBottom: 8 }}>{cfg.question.prompt}</div>
          {cfg.question.options.map(op => (
            <button key={op.id} disabled={!!state.questionPick} onClick={() => dispatch({ type: 'answer_question', id: op.id })}
              style={{ ...ghost, width: '100%', marginBottom: 6, position: 'relative', textAlign: 'left', overflow: 'hidden', borderColor: state.questionPick === op.id ? T.teal : T.border }}>
              {state.questionPick && <span style={{ position: 'absolute', inset: 0, width: `${op.pct}%`, background: 'rgba(0,201,177,.18)' }} />}
              <span style={{ position: 'relative' }}>{op.label}{state.questionPick ? `  ${op.pct}% of fans` : ''}</span>
            </button>
          ))}
          {state.questionPick && <div style={{ color: T.muted, fontSize: 12 }}>Crowd numbers are scripted sample data.</div>}
        </div>
      )}
      {fresh.map(o => (
        <OfferCard key={o.id} o={o} pct={0} action={<button style={{ ...primary, width: '100%' }} onClick={() => dispatch({ type: 'claim_offer', id: o.id })}>Save to my pass</button>} />
      ))}
      {recent.map(o => <OfferCard key={'r' + o.id} o={o} pct={0} />)}
      {state.card.includes('Sponsor break') && state.pickedOffer && state.ladderStep < cfg.ladder.length - 1 && (
        <div style={card}>
          <div style={{ color: T.text, fontWeight: 700, marginBottom: 6 }}>Sponsor break: boost your offer</div>
          <button style={{ ...green, width: '100%' }} onClick={() => go('offers')}>Boost to {cfg.ladder[Math.min(state.ladderStep + 1, cfg.ladder.length - 1)]} percent</button>
        </div>
      )}
      {!state.card.length && !fresh.length && !state.questionOpen && <div style={{ color: T.muted, textAlign: 'center', padding: 20 }}>Waiting for kickoff. Moments from the stream show up here.</div>}
    </div>
  );
}

function Spotlight({ onDone, done }: { onDone: () => void; done: boolean }) {
  const secs = cfg.tasks.find(t => t.id === 'spotlight')?.seconds ?? 15;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => { if (left === 0) onDone(); }, [left, onDone]);
  if (done) return <span style={chip(T.green)}>Done</span>;
  if (left === null) return <div style={{ display: 'flex', gap: 8 }}><button style={primary} onClick={() => setLeft(secs)}>Start</button></div>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 8, background: T.surface2, borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${((secs - left) / secs) * 100}%`, height: '100%', background: T.gold }} /></div>
      <span style={{ color: T.muted, fontSize: 13 }}>{left}s</span>
      <button style={ghost} onClick={onDone}>Demo skip</button>
    </div>
  );
}

function OffersTab({ state, dispatch }: P) {
  const shownAt = useRef(Date.now());
  const pct = ladderPct(state, cfg);
  const picked = cfg.pickOfThree.find(o => o.id === state.pickedOffer);
  const open = state.card.includes('Sponsor break');
  const [qa, setQa] = useState<number | null>(null);
  if (!picked) {
    return (
      <div>
        <div style={label}>Pick 1 of 3</div>
        <div style={{ color: T.muted, fontSize: 14, marginBottom: 8 }}>Choose the offer you want. The others go back to the shelf.</div>
        {cfg.pickOfThree.map((o, i) => (
          <div key={o.id} style={{ ...card, animationDelay: `${i * 0.15}s`, animationFillMode: 'backwards', borderLeft: `4px solid ${cfg.merchants[o.merchant].color}` }}>
            <div style={{ fontWeight: 800, color: T.text }}>{cfg.merchants[o.merchant].name}</div>
            <div style={{ color: T.text }}>{o.title}</div>
            <div style={{ color: T.muted, fontSize: 14, marginBottom: 8 }}>{o.detail}</div>
            <button style={{ ...primary, width: '100%' }} disabled={!state.joined}
              onClick={() => dispatch({ type: 'pick_offer', id: o.id, token: makeToken(o.merchant), ms: Date.now() - shownAt.current })}>Choose this one</button>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div>
      <div style={label}>Your pick</div>
      <div style={card}>
        <div style={{ fontWeight: 800, color: T.text }}>{cfg.merchants[picked.merchant].name}</div>
        <div key={pct} style={{ color: T.text, fontSize: 22, fontWeight: 800, animation: 'loopPop .5s ease-out', transformOrigin: 'left' }}>{pct} percent off</div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          {cfg.ladder.map((p, i) => <div key={p} style={{ flex: 1, textAlign: 'center', padding: '6px 0', borderRadius: 8, fontWeight: 800, fontSize: 13, background: i <= state.ladderStep ? T.teal : T.surface2, transition: 'background .5s', color: i <= state.ladderStep ? '#04211d' : T.muted }}>{p}%</div>)}
        </div>
        <div style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>Two quick tasks raise the offer. It tops out at {cfg.ladder[cfg.ladder.length - 1]} percent. A higher Local Pass level starts the ladder higher, and it is the same for every fan at that level, win or lose.</div>
      </div>
      {!open && <div style={{ color: T.muted, fontSize: 14 }}>Tasks appear at the next sponsor break.</div>}
      {open && cfg.tasks.map(t => {
        const done = state.tasksDone.includes(t.id);
        return (
          <div key={t.id} style={card}>
            <div style={{ color: T.text, fontWeight: 700, marginBottom: 8 }}>{t.title}</div>
            {t.kind === 'watch'
              ? <Spotlight done={done} onDone={() => { if (!done) dispatch({ type: 'complete_task', id: t.id }); }} />
              : done ? <span style={chip(T.green)}>Done</span> : (
                <div>
                  <div style={{ color: T.muted, fontSize: 14, marginBottom: 6 }}>{t.question}</div>
                  {t.options?.map((op, i) => (
                    <button key={op} style={{ ...ghost, width: '100%', marginBottom: 6, textAlign: 'left', borderColor: qa === i ? T.red : T.border }}
                      onClick={() => { if (i === t.answer) dispatch({ type: 'complete_task', id: t.id, answer: i }); else setQa(i); }}>{op}</button>
                  ))}
                  {qa !== null && <div style={{ color: T.muted, fontSize: 13 }}>Not quite. Try again.</div>}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

function PassTab({ state, dispatch }: P) {
  const sealedFor = (m: string) => state.confirms.some(c => c.merchant === m);
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    const id = setInterval(() => {
      const tokens: Record<string, string> = {};
      stateRef.current.offers.filter(o => o.status !== 'confirmed').forEach(o => { tokens[o.id] = makeToken(o.merchant); });
      if (Object.keys(tokens).length) dispatch({ type: 'refresh_tokens', tokens });
    }, 120000);
    return () => clearInterval(id);
  }, [dispatch]);
  const pct = ladderPct(state, cfg);
  const morning = state.offers.find(o => o.source === 'morning');
  const list = state.offers.filter(o => o.status !== 'shown' && o.source !== 'morning');
  const sealedMerchants = Array.from(new Set(state.confirms.map(c => c.merchant)));
  return (
    <div>
      {state.phase === 'morning' && morning && <LockScreenMock offer={morning} />}
      <div style={label}>Your pass</div>
      {!list.length && !morning && <div style={{ color: T.muted }}>Nothing saved yet. Pick an offer or save one from the game.</div>}
      {list.map(o => (
        <OfferCard key={o.id} o={o} pct={pct} action={o.status === 'claimed' ? (
          <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, color: T.muted, wordBreak: 'break-all' }}>Demo pass code: {o.token}<br />Refreshes every 2 minutes. Demo only.</div>
        ) : undefined} />
      ))}
      {morning && state.phase !== 'morning' && (
        <div style={{ ...card, borderStyle: 'dashed' }}>
          <div style={label}>Armed for tomorrow morning</div>
          <div style={{ color: T.text, fontWeight: 700 }}>{morning.title}</div>
          <div style={{ color: T.muted, fontSize: 14 }}>{morning.detail}</div>
        </div>
      )}
      {morning && state.phase === 'morning' && <OfferCard o={morning} pct={0} action={<div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, color: T.muted, wordBreak: 'break-all' }}>Demo pass code: {morning.token}</div>} />}
      {(state.confirms.length > 0 || state.denials.some(d => d.reason === 'reveal_locked')) && (
        <div style={{ ...card, marginTop: 12 }}>
          <div style={label}>{cfg.sealed.title}</div>
          {sealedMerchants.length === 0 && <div style={{ color: T.muted, fontSize: 14 }}>{cfg.denials.reveal_locked}</div>}
          {sealedMerchants.map(m => state.revealed.includes(m)
            ? <div key={m} style={{ color: T.gold, fontWeight: 800 }}>{cfg.merchants[m].name}: {cfg.sealed.reveal}</div>
            : <button key={m} style={{ ...primary, width: '100%', marginBottom: 6 }} disabled={!sealedFor(m)} onClick={() => dispatch({ type: 'open_sealed', merchant: m })}>Open sealed card, {cfg.merchants[m].short}</button>)}
          <div style={{ color: T.muted, fontSize: 12 }}>The same card for every fan. It opens only after staff confirm a visit.</div>
        </div>
      )}
    </div>
  );
}

function SeasonTab({ state }: P) {
  const attended = Math.max(state.attended, cfg.streak.attended);
  const done = stopsDone(state, cfg);
  const town = townProgress(state, cfg);
  const wall = [...cfg.regulars, ...(state.confirms.length ? [{ name: 'You', badge: 'Visited tonight' }] : [])].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div>
      <div style={card}>
        <div style={label}>Season streak</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {Array.from({ length: cfg.streak.of }, (_, i) => <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: i < attended ? T.orange : T.surface2 }} />)}
        </div>
        <div style={{ color: T.text, marginTop: 6 }}>{attended} of {cfg.streak.of} home games</div>
      </div>
      <div style={card}>
        <div style={label}>Three stop loop</div>
        {cfg.loopStops.map(m => <div key={m} style={{ display: 'flex', justifyContent: 'space-between', color: T.text, padding: '4px 0' }}><span>{cfg.merchants[m].name}</span><span style={chip(done.includes(m) ? T.green : T.surface2)}><span style={{ color: done.includes(m) ? '#04210f' : T.muted }}>{done.includes(m) ? 'Visited' : 'Not yet'}</span></span></div>)}
        <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>Visit all three and the merchants add a shared bonus.</div>
      </div>
      <div style={card}>
        <div style={label}>Town meter</div>
        <div style={{ height: 10, background: T.surface2, borderRadius: 5, overflow: 'hidden' }}><div style={{ width: `${(town / cfg.town.goal) * 100}%`, height: '100%', background: T.teal, transition: 'width .4s' }} /></div>
        <div style={{ color: T.text, marginTop: 6 }}>{town} of {cfg.town.goal} neighbors this week</div>
        <div style={{ color: T.muted, fontSize: 13 }}>At {cfg.town.goal}: {cfg.town.bonus}</div>
      </div>
      <div style={card}>
        <div style={label}>Regulars wall</div>
        {wall.map(r => <div key={r.name} style={{ display: 'flex', justifyContent: 'space-between', color: T.text, padding: '3px 0', fontWeight: r.name === 'You' ? 800 : 500 }}><span>{r.name}</span><span style={{ color: T.muted, fontSize: 13 }}>{r.badge}</span></div>)}
        <div style={{ color: T.muted, fontSize: 12, marginTop: 4 }}>Sample names, listed A to Z.</div>
      </div>
    </div>
  );
}

export function FanPhone({ state, dispatch, forceTab }: P & { forceTab?: { tab: BeatTab; n: number } | null }) {
  const [tab, setTab] = useState<Tab>('play');
  const { home, away } = cfg.teams;
  const tabs: [Tab, string][] = [['play', 'Play'], ['offers', 'Offers'], ['pass', 'Pass'], ['season', 'Season']];
  useEffect(() => { if (state.joined && state.side && !state.pickedOffer) setTab('offers'); }, [state.joined, state.side, state.pickedOffer]);
  useEffect(() => { if (forceTab) setTab(forceTab.tab); }, [forceTab]);
  const intro = !state.joined || !state.side;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', color: T.text, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ padding: '10px 14px', background: T.surface, borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
        <div style={{ fontWeight: 800 }}>{home} {state.score[0]} : {state.score[1]} {away}</div>
        <div style={{ color: T.muted, fontSize: 12 }}>{state.clockLine}</div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {intro ? (
          <div style={{ ...card, textAlign: 'center', marginTop: 20 }}>
            {!state.joined ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Scan the code on the stream</div>
                <div style={{ color: T.muted, marginBottom: 12 }}>Scan once and your phone becomes the second window.</div>
                <div aria-hidden style={{ position: 'relative', height: 96, margin: '0 auto 12px', width: 96, border: `2px dashed ${T.orange}`, borderRadius: 12, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, height: 3, background: T.orange, boxShadow: `0 0 8px ${T.orange}`, animation: 'loopScan 1.4s linear infinite alternate' }} />
                </div>
                <button style={{ ...primary, width: '100%' }} onClick={() => dispatch({ type: 'scan_join' })}>Scan the code</button>
              </>
            ) : (
              <>
                <div style={{ marginBottom: 6 }}><span style={{ ...chip(T.green), animation: 'loopPop .5s ease-out' }}>Joined</span></div>
                <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 4 }}>Pick your side</div>
                <div style={{ color: T.muted, fontSize: 14, marginBottom: 10 }}>Who are you rooting for tonight?</div>
                <button style={{ ...primary, width: '100%', marginBottom: 8, animation: 'loopNudge 1.4s infinite' }} onClick={() => dispatch({ type: 'pick_side', side: 'home' })}>{home}</button>
                <button style={{ ...ghost, width: '100%', animation: 'loopNudge 1.4s infinite .3s' }} onClick={() => dispatch({ type: 'pick_side', side: 'away' })}>{away}</button>
              </>
            )}
          </div>
        ) : (
          <>
            {tab === 'play' && <PlayTab state={state} dispatch={dispatch} go={setTab} />}
            {tab === 'offers' && <OffersTab state={state} dispatch={dispatch} />}
            {tab === 'pass' && <PassTab state={state} dispatch={dispatch} />}
            {tab === 'season' && <SeasonTab state={state} dispatch={dispatch} />}
          </>
        )}
      </div>
      {!intro && (
        <div style={{ display: 'flex', borderTop: `1px solid ${T.border}`, background: T.surface, flexShrink: 0 }}>
          {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} style={{ flex: 1, minHeight: 48, background: 'none', border: 'none', color: tab === k ? T.orange : T.muted, fontWeight: 800, fontSize: 14, cursor: 'pointer', borderTop: `2px solid ${tab === k ? T.orange : 'transparent'}` }}>{l}</button>)}
        </div>
      )}
    </div>
  );
}
