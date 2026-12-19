'use client';
/**
 * /game/designer: simulated "Design your program" flow. No live AI call.
 * A deterministic rules engine builds the program from the owner's answers.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TEMPLATES, GOALS, BANNED_TRIES, CONTENT_TYPES, guardrails, PROGRAM_KEY, PASS_STORE_KEY, EXPIRY_RULE, gapThresholds,
  answersFor, build, autoFix, cases, toConfig,
  type Answers, type Template,
} from '../lib/programDesigner';

const T = {
  bg: '#0d0f14', surface: '#141720', surface2: '#1a1e2a',
  border: 'rgba(255,255,255,0.08)', text: '#f0f2ff', muted: '#8892b0',
  faint: '#4a5568', orange: '#ff6b35', teal: '#00c9b1',
  green: '#22c55e', purple: '#8b5cf6', amber: '#f59e0b', red: '#ef4444',
};

const STAGES = ['Pick', 'Answer', 'Build', 'Publish'];
const DRAFT_KEY = 'arenza_designer_draft_v1';

// Shrinks the chosen logo to a small square so it is cheap to keep in the draft.
function shrinkLogo(file: File, done: (url: string) => void) {
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d'); if (!g) return;
      const k = Math.min(96 / img.width, 96 / img.height);
      g.drawImage(img, (96 - img.width * k) / 2, (96 - img.height * k) / 2, img.width * k, img.height * k);
      done(c.toDataURL('image/png'));
    };
    img.src = String(r.result);
  };
  r.readAsDataURL(file);
}
const BUILD_LINES = [
  'Reading your answers',
  'Setting steps from your average check',
  'Pricing each reward at your real cost',
  'Pricing your bonuses',
  'Checking every rule',
  'Writing the summary',
];

const money = (n: number) => `${n < 0 ? '-' : n > 0 ? '+' : ''}$${Math.abs(Math.round(n)).toLocaleString()}`;

const card: React.CSSProperties = { background: T.surface, border: `1px solid ${T.border}`, borderRadius: 14, padding: 16 };
const label: React.CSSProperties = { fontSize: 11, color: T.muted, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700 };
const btn = (c: string, off = false): React.CSSProperties => ({
  padding: '11px 18px', borderRadius: 10, border: 'none', cursor: off ? 'not-allowed' : 'pointer',
  background: off ? '#2a2f3d' : c, color: off ? T.faint : '#fff', fontWeight: 800, fontSize: 14,
});
const ghost: React.CSSProperties = {
  padding: '9px 14px', borderRadius: 10, cursor: 'pointer', background: 'transparent',
  border: `1px solid ${T.border}`, color: T.text, fontWeight: 700, fontSize: 13,
};

export default function DesignerPage() {
  const [stage, setStage] = useState(0);
  const [tpl, setTpl] = useState<Template | null>(null);
  const [ans, setAns] = useState<Answers | null>(null);
  const [step, setStep] = useState(0); // build animation progress
  const [sales, setSales] = useState(30000);
  const [tryIdx, setTryIdx] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [publishing, setPublishing] = useState(0);
  const [fixNote, setFixNote] = useState('');
  const [fanSpend, setFanSpend] = useState(0);
  const [fanPlays, setFanPlays] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const built = useMemo(() => (tpl && ans ? build(tpl, ans) : null), [tpl, ans]);
  const previewBuilt = built ? { tiers: built.tiers } : null;
  const pct = built ? Math.round(built.totalShare * 1000) / 10 : 0;
  const [logo, setLogo] = useState('');
  const [draft, setDraft] = useState<{ tplId: string; ans: Answers; logo: string } | null>(null);
  const [savedAt, setSavedAt] = useState('');
  const [priceMode, setPriceMode] = useState<'share' | 'hybrid'>('share');
  const rows = useMemo(() => (built ? cases(sales, built.totalShare, 0.35, 0.03, priceMode, ans?.check ?? 25) : []), [built, sales, priceMode, ans]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  useEffect(() => { try { const d = localStorage.getItem(DRAFT_KEY); if (d) setDraft(JSON.parse(d)); } catch {} }, []);
  useEffect(() => {
    if (stage !== 1 || !tpl || !ans) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ tplId: tpl.id, ans, logo })); setSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); } catch {}
  }, [stage, tpl, ans, logo]);
  const resume = () => {
    if (!draft) return;
    const t = TEMPLATES.find(x => x.id === draft.tplId); if (!t) return;
    setTpl(t); setAns({ ...answersFor(t), ...draft.ans }); setLogo(draft.logo || ''); setStage(1);
  };
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const pick = (t: Template) => { setTpl(t); setAns(answersFor(t)); setStage(1); setFixNote(''); setTryIdx(null); };

  const startBuild = () => {
    setStage(2); setStep(0); setFixNote(''); setTryIdx(null);
    BUILD_LINES.forEach((_, i) => later(() => setStep(i + 1), 550 * (i + 1)));
  };
  const building = stage === 2 && step < BUILD_LINES.length;

  const askTry = (i: number) => {
    setTryIdx(i); setTyped('');
    const full = BANNED_TRIES[i].ask;
    for (let k = 1; k <= full.length; k++) later(() => setTyped(full.slice(0, k)), 18 * k);
  };

  const runFix = () => {
    if (!tpl || !ans) return;
    const before = pct;
    const next = autoFix(tpl, ans);
    setAns(next);
    const after = Math.round(build(tpl, next).totalShare * 1000) / 10;
    setFixNote(`The AI turned off the costliest bonus. Cost went from ${before.toFixed(1)}% to ${after.toFixed(1)}%.`);
  };

  const publish = () => {
    setStage(3); setPublishing(0); setFanSpend(0); setFanPlays(0);
    [1, 2, 3].forEach(n => later(() => setPublishing(n), 650 * n));
  };

  const saveProgram = () => {
    if (!tpl || !ans || !built) return;
    try { localStorage.setItem(PROGRAM_KEY, JSON.stringify(toConfig(tpl, ans, built))); } catch {}
  };

  const openFan = () => {
    if (!tpl || !ans || !built) return;
    try {
      localStorage.setItem(PROGRAM_KEY, JSON.stringify(toConfig(tpl, ans, built)));
      localStorage.removeItem(PASS_STORE_KEY);
    } catch {}
    window.location.href = '/game?tab=wallet';
  };

  const meterColor = built?.verdict === 'stop' ? T.red : built?.verdict === 'warn' ? T.amber : T.green;
  const check = ans?.check ?? 0;

  return (
    <div style={{ height: '100%', overflowY: 'auto', background: T.bg, color: T.text, fontFamily: 'system-ui, sans-serif' }}>
      <style>{`
        @keyframes dz-pop { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes dz-spin { to { transform: rotate(360deg); } }
        .dz-in { animation: dz-pop .35s ease both; }
        .dz-card:hover { border-color: ${T.orange} !important; transform: translateY(-2px); }
        .dz-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
        .dz-two { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
      `}</style>
      <div style={{ maxWidth: 940, margin: '0 auto', padding: '44px 16px 60px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: T.orange, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Arenza · Program Designer</div>
            <h1 style={{ fontSize: 26, fontWeight: 900, margin: '4px 0 2px' }}>Design your loyalty program in minutes</h1>
            <div style={{ fontSize: 13, color: T.muted }}>Demo simulation. The AI steps are scripted to show how setup will work. Numbers are examples.</div>
          </div>
          <a href="/game?tab=wallet" style={{ ...ghost, textDecoration: 'none' }}>Open the sample wallet pass</a>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, margin: '18px 0' }}>
          {STAGES.map((s, i) => (
            <div key={s}>
              <div style={{ height: 4, borderRadius: 2, background: i <= stage ? T.orange : 'rgba(255,255,255,0.1)', transition: 'background .3s' }} />
              <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: i === stage ? '#fff' : T.muted }}>{i + 1} {s}</div>
            </div>
          ))}
        </div>

        {/* Stage 0 */}
        {stage === 0 && draft && (
          <div style={{ ...card, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 14 }}>You have a saved draft: <b>{draft.ans.name}</b></span>
            <button style={btn(T.orange)} onClick={resume}>Resume draft</button>
          </div>
        )}
        {stage === 0 && (
          <div className="dz-in">
            <div style={{ ...label, marginBottom: 10 }}>Pick the template closest to your business</div>
            <div className="dz-grid">
              {TEMPLATES.map(t => (
                <button key={t.id} className="dz-card" onClick={() => pick(t)} style={{ ...card, cursor: 'pointer', textAlign: 'left', color: T.text, transition: 'all .2s' }}>
                  <div style={{ fontSize: 30, lineHeight: '36px', height: 36 }}>{t.icon}</div>
                  <div style={{ fontWeight: 800, fontSize: 15, marginTop: 6 }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{t.blurb}</div>
                  <div style={{ fontSize: 11, color: T.teal, marginTop: 8 }}>Typical check ${t.check}</div>
                </button>
              ))}
            </div>
            <div style={{ ...card, marginTop: 16, fontSize: 13, color: T.muted, lineHeight: 1.5 }}>
              Every program follows the same rules: points come only from purchases your staff confirms, game play is free and never earns store points, every reward is guaranteed (no chance), and reward cost stays within a cap.
            </div>
          </div>
        )}

        {/* Stage 1 */}
        {stage === 1 && tpl && ans && (
          <div className="dz-in" style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 28 }}>{tpl.icon}</span>
              <div><div style={{ fontWeight: 800, fontSize: 17 }}>{tpl.name}</div><div style={{ fontSize: 12, color: T.muted }}>Answers are prefilled. Change what you need.</div></div>
            </div>
            {(() => {
              const checks = [ans.name.trim().length > 0, !!logo, !!ans.goal, !!ans.visitGap];
              const done = checks.filter(Boolean).length;
              return (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: T.muted }}><span>Setup {Math.round((done / checks.length) * 100)}% complete</span><span>{savedAt ? `Draft saved at ${savedAt}` : 'Draft saves as you go'}</span></div>
                  <div style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,0.1)', marginTop: 4 }}><div style={{ height: 5, borderRadius: 3, width: `${(done / checks.length) * 100}%`, background: T.teal, transition: 'width .3s' }} /></div>
                </div>);
            })()}
            <div className="dz-two" style={{ marginTop: 16 }}>
              <div>
                <div style={label}>Logo (required)</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 10, border: `1px dashed ${logo ? T.teal : T.red}`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', fontSize: 11, color: T.muted }}>{logo ? <img src={logo} alt="Logo" style={{ width: 48, height: 48, objectFit: 'contain' }} /> : 'None'}</div>
                  <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) shrinkLogo(f, setLogo); }} style={{ fontSize: 12, color: T.muted, maxWidth: 190 }} />
                </div>
                <div style={{ fontSize: 11, color: T.faint, marginTop: 4 }}>Shown on the wallet pass and the join screen.</div>
              </div>
              <div>
                <div style={label}>Business name</div>
                <input value={ans.name} maxLength={28} onChange={e => setAns({ ...ans, name: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', marginTop: 6, padding: '10px 12px', borderRadius: 8, border: `1px solid ${T.border}`, background: T.surface2, color: T.text, fontSize: 15 }} />
              </div>
              <div>
                <div style={label}>Average check: ${ans.check}</div>
                <input type="range" min={5} max={80} step={1} value={ans.check} onChange={e => setAns({ ...ans, check: Number(e.target.value) })} style={{ width: '100%', marginTop: 10, accentColor: T.orange }} />
              </div>
              <div>
                <div style={label}>Item cost: {Math.round(ans.costShare * 100)}% of menu price</div>
                <input type="range" min={20} max={50} step={1} value={Math.round(ans.costShare * 100)} onChange={e => setAns({ ...ans, costShare: Number(e.target.value) / 100 })} style={{ width: '100%', marginTop: 10, accentColor: T.orange }} />
                <div style={{ fontSize: 11, color: T.faint }}>What it costs you to make what you give away.</div>
              </div>
              <div>
                <div style={label}>Main goal</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {GOALS.map(g => (
                    <button key={g.key} onClick={() => setAns({ ...ans, goal: g.key })} style={{ ...ghost, padding: '7px 12px', borderColor: ans.goal === g.key ? T.orange : T.border, color: ans.goal === g.key ? T.orange : T.text, background: ans.goal === g.key ? `${T.orange}18` : 'transparent' }}>{g.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <div style={label}>How often does a regular visit?</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {([[7, 'Weekly'], [14, 'Every 2 weeks'], [28, 'Monthly']] as const).map(([g, l]) => (
                    <button key={g} onClick={() => setAns({ ...ans, visitGap: g })} style={{ ...ghost, padding: '7px 12px', borderColor: ans.visitGap === g ? T.orange : T.border, color: ans.visitGap === g ? T.orange : T.text, background: ans.visitGap === g ? `${T.orange}18` : 'transparent' }}>{l}</button>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: T.faint, marginTop: 4 }}>Sets when a member counts as At risk ({gapThresholds(ans.visitGap).atRisk} days) and Lapsed ({gapThresholds(ans.visitGap).lapsed} days). Estimated starting point, to be tested in the pilot.</div>
              </div>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={ans.pledge} onChange={e => setAns({ ...ans, pledge: e.target.checked })} style={{ marginTop: 3, accentColor: T.orange }} />
                <span>Give 25 cents per confirmed purchase to the school or team fund. Fixed amount, no draws.</span>
              </label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={ans.gameNight} onChange={e => setAns({ ...ans, gameNight: e.target.checked })} style={{ marginTop: 3, accentColor: T.orange }} />
                <span>Show one offer during game streams. Same offer for every fan who joins the game.</span>
              </label>
            </div>
            <div style={{ marginTop: 16 }}>
              <div style={label}>Live preview</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
                <div style={{ width: 200, borderRadius: 14, background: T.surface2, border: `1px solid ${T.border}`, padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{logo ? <img src={logo} alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} /> : <span style={{ width: 28, height: 28, borderRadius: 6, background: T.faint }} />}<b style={{ fontSize: 14 }}>{ans.name || 'Your business'}</b></div>
                  <div style={{ fontSize: 12, color: T.muted, marginTop: 8 }}>Wallet pass</div>
                  <div style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>{built ? built.starter : 0}<span style={{ fontSize: 12, color: T.muted, fontWeight: 600 }}> points</span></div>
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>{previewBuilt ? `${previewBuilt.tiers[0].name}: ${previewBuilt.tiers[0].at} points` : ''}</div>
                </div>
                <div style={{ width: 200, borderRadius: 14, background: T.surface2, border: `1px solid ${T.border}`, padding: 12, textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{ans.name || 'Your business'}</div>
                  <div style={{ fontSize: 12, color: T.muted, margin: '6px 0 10px' }}>Join our rewards. {built ? built.starter : 0} starter points.</div>
                  <div style={{ background: T.orange, borderRadius: 8, padding: '6px 0', fontSize: 12, fontWeight: 800 }}>Join with one tap</div>
                  <div style={{ fontSize: 10, color: T.muted, marginTop: 6 }}>First name and phone. Text consent is an unticked box.</div>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button style={ghost} onClick={() => setStage(0)}>Back</button>
              <button style={{ ...btn(T.orange), opacity: logo && ans.name.trim() ? 1 : 0.45 }} disabled={!logo || !ans.name.trim()} onClick={startBuild}>Build my program</button>
              {!logo && <span style={{ alignSelf: 'center', fontSize: 12, color: T.amber }}>Add a logo to continue</span>}
            </div>
          </div>
        )}

        {/* Stage 2 */}
        {stage === 2 && tpl && ans && built && (
          <div className="dz-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={card}>
              <div style={label}>AI program builder (simulated)</div>
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {BUILD_LINES.map((l, i) => {
                  const done = step > i; const active = step === i;
                  if (!done && !active && step < BUILD_LINES.length) return <div key={l} style={{ fontSize: 13, color: T.faint }}>○ {l}</div>;
                  return (
                    <div key={l} className="dz-in" style={{ fontSize: 13, color: done ? T.green : T.text, display: 'flex', gap: 8, alignItems: 'center' }}>
                      {done ? <span>✓</span> : <span style={{ display: 'inline-block', width: 10, height: 10, border: `2px solid ${T.orange}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'dz-spin .7s linear infinite' }} />}
                      {l}
                    </div>
                  );
                })}
              </div>
            </div>

            {!building && (
              <>
                <div className="dz-two dz-in">
                  <div style={card}>
                    <div style={label}>Your three steps</div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8, fontSize: 13 }}>
                      <thead><tr style={{ color: T.muted, textAlign: 'left' }}><th style={{ padding: '4px 0' }}>Level</th><th>Points</th><th>Reward</th><th style={{ textAlign: 'right' }}>Menu value</th></tr></thead>
                      <tbody>
                        {built.tiers.map((t, i) => (
                          <tr key={t.name} style={{ borderTop: `1px solid ${T.border}` }}>
                            <td style={{ padding: '8px 0', fontWeight: 800 }}>{t.name}</td>
                            <td>{t.at}</td>
                            <td style={{ paddingRight: 6 }}>{t.reward}</td>
                            <td style={{ textAlign: 'right' }}>${built.rewardMenu[i].toFixed(2).replace('.00', '')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ fontSize: 12, color: T.muted, marginTop: 8, lineHeight: 1.5 }}>
                      Steps are set at {built.ladder.join(', ')} average checks. New fans start with {built.starter} point{built.starter === 1 ? '' : 's'} (about {Math.round((built.starter / built.tiers[0].at) * 100)}% of {built.tiers[0].name}), never enough for {built.tiers[0].name} on the first purchase. Estimates leave out starter and referral points. {EXPIRY_RULE}
                    </div>
                  </div>

                  <div style={card}>
                    <div style={label}>Reward cost meter</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
                      <div style={{ fontSize: 34, fontWeight: 900, color: meterColor, transition: 'color .3s' }}>{pct.toFixed(1)}%</div>
                      <div style={{ fontSize: 12, color: T.muted }}>of loyalty spend, at your real cost</div>
                    </div>
                    <div style={{ position: 'relative', height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.08)', marginTop: 6, overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', inset: 0, width: `${Math.min(100, (pct / 6) * 100)}%`, background: meterColor, transition: 'width .6s ease, background .3s' }} />
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(4 / 6) * 100}%`, width: 2, background: '#fff', opacity: 0.6 }} />
                      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${(5 / 6) * 100}%`, width: 2, background: T.red }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: T.faint, marginTop: 3 }}><span>0%</span><span>Aim under 4%</span><span>Hard stop 5%</span></div>
                    <div style={{ fontSize: 12, color: T.muted, marginTop: 8, lineHeight: 1.5 }}>
                      Full cycle menu value ${built.menuTotal.toFixed(2).replace('.00', '')} (about {((built.menuTotal / built.tiers[2].at) * 100).toFixed(1)}% of the spend that unlocks it), real cost ${built.realCost.toFixed(2)} (about {((built.realCost / built.tiers[2].at) * 100).toFixed(1)}%). The meter uses real cost. Rewards {(built.baseShare * 100).toFixed(1)}%, bonuses {(built.bonusShare * 100).toFixed(1)}%.
                    </div>
                    {built.verdict !== 'ok' && (
                      <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: `${meterColor}18`, border: `1px solid ${meterColor}55`, fontSize: 12 }}>
                        {built.verdict === 'stop' ? 'Over the 5% limit. This cannot be published.' : 'Above 4%. You can publish, but the AI suggests a fix.'}
                        <div style={{ marginTop: 8 }}><button style={{ ...ghost, borderColor: meterColor }} onClick={runFix}>Ask the AI to bring it under 4%</button></div>
                      </div>
                    )}
                    {fixNote && <div className="dz-in" style={{ marginTop: 8, fontSize: 12, color: T.teal }}>{fixNote}</div>}
                  </div>
                </div>

                <div style={card} className="dz-in">
                  <div style={label}>Bonuses (each one is priced in the meter)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                    {tpl.bonuses.map(b => {
                      const line = built.bonusLines.find(x => x.id === b.id);
                      return (
                        <label key={b.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', fontSize: 13 }}>
                          <input type="checkbox" checked={!!ans.enabled[b.id]} onChange={e => { setFixNote(''); setAns({ ...ans, enabled: { ...ans.enabled, [b.id]: e.target.checked } }); }} style={{ marginTop: 3, accentColor: T.orange }} />
                          <span style={{ flex: 1 }}><b>{b.label}</b><br /><span style={{ color: T.muted, fontSize: 12 }}>{b.note}</span></span>
                          <span style={{ color: T.muted, fontSize: 12, whiteSpace: 'nowrap' }}>{line ? `+${line.extraPct.toFixed(2)} pt of cost` : 'off'}</span>
                        </label>
                      );
                    })}
                    <div style={{ fontSize: 12, color: T.muted, borderTop: `1px solid ${T.border}`, paddingTop: 8, lineHeight: 1.6 }}>
                      Always included: private feedback (3 points), friend pass (25 points each after the friend's first purchase), win-back nudge at {gapThresholds(ans.visitGap).lapsed} days without a visit (At risk at {gapThresholds(ans.visitGap).atRisk}), a third visit badge at no cost, reward redeemed confirmation and one points expiry reminder, weekly digest (2 messages a week at most, none from 9 PM to 8 AM){ans.pledge ? ', school fund pledge' : ''}.
                      {ans.gameNight && <><br />Game night offer: {tpl.gameNight.offer}. Badge: {tpl.gameNight.badge}.</>}
                    </div>
                  </div>
                </div>

                <div className="dz-two dz-in">
                  <div style={card}>
                    <div style={label}>Badge and status perks (zero cost)</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                      <div style={{ width: 44, height: 44, borderRadius: '50%', background: `linear-gradient(135deg, ${T.orange}, ${T.purple})`, display: 'grid', placeItems: 'center', fontSize: 22 }}>{tpl.emblem}</div>
                      <div><div style={{ fontWeight: 800, fontSize: 14 }}>{tpl.gameNight.badge}</div><div style={{ fontSize: 12, color: T.muted }}>Earned by buying in 3 game weeks in a row</div></div>
                    </div>
                    <div style={{ fontSize: 12, color: T.muted, marginTop: 10 }}>Perks for {built.tiers[1].name} and {built.tiers[2].name} holders (pick up to 3). No cash value, same for every fan.</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {tpl.perks.map(pk => {
                        const on = ans.perks.includes(pk);
                        return <button key={pk} onClick={() => setAns({ ...ans, perks: on ? ans.perks.filter(x => x !== pk) : ans.perks.length < 3 ? [...ans.perks, pk] : ans.perks })} style={{ ...ghost, fontSize: 12, padding: '6px 10px', borderColor: on ? T.teal : T.border, color: on ? T.teal : T.text, background: on ? `${T.teal}18` : 'transparent' }}>{pk}</button>;
                      })}
                    </div>
                  </div>
                  <div style={card}>
                    <div style={label}>Game night play layer (free)</div>
                    {ans.gameNight ? (
                      <>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                          {CONTENT_TYPES.map(c => <button key={c.key} onClick={() => setAns({ ...ans, content: c.key })} style={{ ...ghost, fontSize: 12, padding: '6px 10px', borderColor: ans.content === c.key ? T.orange : T.border, color: ans.content === c.key ? T.orange : T.text, background: ans.content === c.key ? `${T.orange}18` : 'transparent' }}>{c.label}</button>)}
                        </div>
                        {(() => {
                          const c = CONTENT_TYPES.find(x => x.key === ans.content) ?? CONTENT_TYPES[0];
                          return (
                            <div style={{ fontSize: 12, color: T.muted, marginTop: 10, lineHeight: 1.6 }}>
                              Fan prompts: {c.prompts.join(', ')}.<br />
                              Play {[2, 3].map(n => <button key={n} onClick={() => setAns({ ...ans, interactions: n })} style={{ ...ghost, padding: '2px 8px', fontSize: 12, margin: '0 3px', borderColor: ans.interactions === n ? T.orange : T.border }}>{n}</button>)} free interactions to unlock: <b style={{ color: T.text }}>{tpl.gameNight.offer}</b>.<br />
                              Redeem: {c.window}. Same offer for every fan who plays.<br />
                              Leaderboard resets every game. Play Score never becomes store points or cash.
                            </div>
                          );
                        })()}
                      </>
                    ) : <div style={{ fontSize: 12, color: T.muted, marginTop: 10 }}>Game night offer is off. Turn it on in your answers.</div>}
                  </div>
                </div>

                <div style={card} className="dz-in">
                  <div style={label}>Guardrail audit (live)</div>
                  <div className="dz-two" style={{ marginTop: 8, gap: 6 }}>
                    {guardrails(tpl, ans, built).map(g => (
                      <div key={g.label} style={{ display: 'flex', gap: 8, fontSize: 12, alignItems: 'flex-start' }}>
                        <span style={{ color: g.ok ? T.green : T.red, fontWeight: 900 }}>{g.ok ? '✓' : '✕'}</span>
                        <span><b>{g.label}</b><br /><span style={{ color: T.muted }}>{g.detail}</span></span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={card} className="dz-in">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <div style={label}>What it could mean per month</div>
                    <div style={{ fontSize: 12, color: T.muted }}>Monthly sales: ${sales.toLocaleString()}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    {([['share', '3% of loyalty spend plus setup (earlier idea)'], ['hybrid', '$39 to $79 a month plus $3 per new customer (working plan)']] as const).map(([k, l]) => (
                      <button key={k} onClick={() => setPriceMode(k)} style={{ ...ghost, fontSize: 12, padding: '6px 10px', borderColor: priceMode === k ? T.orange : T.border, color: priceMode === k ? T.orange : T.text }}>{l}</button>
                    ))}
                  </div>
                  <input type="range" min={10000} max={80000} step={5000} value={sales} onChange={e => setSales(Number(e.target.value))} style={{ width: '100%', marginTop: 8, accentColor: T.orange }} aria-label="Monthly sales" />
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 6, minWidth: 460 }}>
                      <thead><tr style={{ color: T.muted, textAlign: 'right' }}><th style={{ textAlign: 'left', padding: '4px 0' }}>Case</th><th>Loyalty share</th><th>New sales</th><th>Profit on new</th><th>Rewards</th><th>Fee</th><th>Net</th></tr></thead>
                      <tbody>
                        {rows.map(r => (
                          <tr key={r.name} style={{ borderTop: `1px solid ${T.border}`, textAlign: 'right' }}>
                            <td style={{ textAlign: 'left', padding: '8px 0', fontWeight: 800 }}>{r.name}</td>
                            <td>{Math.round(r.share * 100)}%</td><td>${Math.round(r.newSales).toLocaleString()}</td><td>${Math.round(r.profit).toLocaleString()}</td>
                            <td>-${Math.round(r.rewards).toLocaleString()}</td><td>-${Math.round(r.fee).toLocaleString()}</td>
                            <td style={{ fontWeight: 900, color: r.net >= 0 ? T.green : T.red }}>{money(r.net)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ fontSize: 11, color: T.faint, marginTop: 6, lineHeight: 1.5 }}>
                    Assumes 35% margin on new sales. Current: a placeholder 3% Arenza share of loyalty spend and $150 per 3 month season. Working plan, not final: $39 to $79 a month plus $3 per new customer. This table uses $49 as the example, counting 1.5 purchases per new customer. New sales are assumptions, not results. If few purchases are truly new, the net can be negative.
                  </div>
                </div>

                <div style={card} className="dz-in">
                  <div style={label}>Try asking the AI for something not allowed</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {BANNED_TRIES.map((b, i) => <button key={b.ask} style={{ ...ghost, fontSize: 12, borderColor: tryIdx === i ? T.orange : T.border }} onClick={() => askTry(i)}>{b.ask}</button>)}
                  </div>
                  {tryIdx !== null && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ alignSelf: 'flex-end', maxWidth: '85%', background: T.purple, borderRadius: 12, padding: '8px 12px', fontSize: 13 }}>{typed}</div>
                      {typed === BANNED_TRIES[tryIdx].ask && (
                        <div className="dz-in" style={{ alignSelf: 'flex-start', maxWidth: '90%', background: T.surface2, border: `1px solid ${T.border}`, borderRadius: 12, padding: '10px 12px', fontSize: 13, lineHeight: 1.5 }}>
                          <b style={{ color: T.red }}>Blocked by the rules engine.</b> {BANNED_TRIES[tryIdx].why}<br />
                          <b style={{ color: T.green }}>Allowed instead:</b> {BANNED_TRIES[tryIdx].instead}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button style={ghost} onClick={() => setStage(1)}>Edit answers</button>
                  <button style={btn(T.orange, built.verdict === 'stop' || built.problems.length > 0)} disabled={built.verdict === 'stop' || built.problems.length > 0} onClick={publish}>Approve and publish</button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Stage 3 */}
        {stage === 3 && tpl && ans && built && (
          <div className="dz-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={card}>
              <div style={label}>Publishing (simulated)</div>
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
                <div style={{ color: publishing >= 1 ? T.green : T.faint }}>{publishing >= 1 ? '✓' : '○'} Rules engine passed ({pct.toFixed(1)}% reward cost)</div>
                <div style={{ color: publishing >= 2 ? T.green : T.faint }}>{publishing >= 2 ? '✓' : '○'} Steps locked for 90 days (rewards may only get more generous)</div>
                <div style={{ color: publishing >= 3 ? T.green : T.faint }}>{publishing >= 3 ? '✓' : '○'} Live on the wallet pass and your staff screen</div>
              </div>
            </div>

            {publishing >= 3 && (
              <a href="/game/hub?program=mine" onClick={saveProgram} style={{ alignSelf: 'flex-start', background: T.orange, color: '#fff', fontWeight: 800, fontSize: 14, borderRadius: 10, padding: '10px 16px', textDecoration: 'none' }}>See your program run in the hub (sample)</a>
            )}
            {publishing >= 3 && (
              <div className="dz-two dz-in">
                <div style={card}>
                  <div style={label}>What a fan sees (try it)</div>
                  {(() => {
                    const pts = fanSpend > 0 ? built.starter + fanSpend : 0;
                    const tierIdx = built.tiers.reduce((acc, tt, i) => (pts >= tt.at ? i : acc), -1);
                    const gold = built.tiers[2].at;
                    const need = ans.interactions;
                    const unlocked = fanPlays >= need;
                    return (
                      <div style={{ marginTop: 10, borderRadius: 14, overflow: 'hidden', border: `1px solid ${T.border}`, background: 'linear-gradient(160deg,#1b1f3a,#12141f)' }}>
                        <div style={{ padding: '10px 14px', background: `linear-gradient(90deg, ${T.orange}, ${T.purple})`, fontWeight: 900, fontSize: 14, display: 'flex', justifyContent: 'space-between' }}><span>{ans.name || tpl.defaultName} Pass</span><span>{tierIdx >= 0 ? built.tiers[tierIdx].name : 'Starter'}</span></div>
                        <div style={{ padding: 14 }}>
                          <div style={{ position: 'relative', height: 12, borderRadius: 6, background: 'rgba(255,255,255,0.1)' }}>
                            <div style={{ position: 'absolute', inset: 0, width: `${Math.min(100, (pts / gold) * 100)}%`, borderRadius: 6, background: T.teal, transition: 'width .6s ease' }} />
                            {built.tiers.map(tt => <div key={tt.name} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(tt.at / gold) * 100}%`, width: 2, background: T.orange }} />)}
                          </div>
                          <div style={{ fontSize: 12, color: T.muted, marginTop: 6 }}>{pts} points · ${fanSpend} confirmed spend</div>
                          {built.tiers.map((tt, i) => (
                            <div key={tt.name} style={{ display: 'flex', gap: 10, padding: '5px 0', borderTop: i ? `1px solid ${T.border}` : 'none', fontSize: 13, color: tierIdx >= i ? T.green : T.text }}>
                              <div style={{ width: 76, fontWeight: 800 }}>{tierIdx >= i ? '✓ ' : ''}{tt.name}</div>
                              <div style={{ width: 66, color: tierIdx >= i ? T.green : T.teal }}>{tt.at} pts</div>
                              <div style={{ flex: 1, opacity: 0.85 }}>{tt.reward}</div>
                            </div>
                          ))}
                          {tierIdx >= 1 && ans.perks.length > 0 && <div className="dz-in" style={{ fontSize: 12, color: T.teal, marginTop: 8 }}>Status perks unlocked: {ans.perks.join(', ')}.</div>}
                          {ans.gameNight && (
                            <div style={{ fontSize: 12, marginTop: 8, color: unlocked ? T.green : T.muted }}>
                              {unlocked ? `Game night offer unlocked: ${tpl.gameNight.offer}.` : `Stream play ${fanPlays} of ${need}. Play free to unlock tonight's offer.`}
                            </div>
                          )}
                          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                            <button style={{ ...ghost, fontSize: 12 }} onClick={() => setFanSpend(v => Math.min(gold + check * 2, v + Math.max(1, Math.round(check))))}>+1 verified visit (${Math.round(check)})</button>
                            {ans.gameNight && <button style={{ ...ghost, fontSize: 12 }} onClick={() => setFanPlays(v => Math.min(need, v + 1))}>Simulate stream play</button>}
                            <button style={{ ...ghost, fontSize: 12 }} onClick={() => { setFanSpend(0); setFanPlays(0); }}>Reset fan</button>
                          </div>
                          <div style={{ fontSize: 11, color: T.faint, marginTop: 8 }}>1 point per $1 your staff confirms. Stream play never adds points.</div>
                        </div>
                      </div>
                    );
                  })()}
                  <button style={{ ...btn(T.teal), marginTop: 12, width: '100%' }} onClick={openFan}>Open this program as a wallet pass</button>
                  <div style={{ fontSize: 11, color: T.faint, marginTop: 6 }}>Opens the sample wallet pass using your program. Replay the flow there.</div>
                </div>

                <div style={card}>
                  <div style={label}>Your first weekly report (demo numbers)</div>
                  {(() => {
                    const purchases = 118; const spend = purchases * check;
                    const redeemed = 14; const rcost = redeemed * (built.realCost / 3);
                    const items: [string, string][] = [
                      ['Confirmed purchases from Arenza fans', String(purchases)],
                      ['Loyalty spend', `$${spend.toLocaleString()}`],
                      ['New fans (first confirmed purchase)', '31'],
                      ['Repeat fans (2 or more in 30 days)', '44'],
                      ['Rewards redeemed and real cost', `${redeemed} · $${Math.round(rcost)}`],
                      ['Game night purchases', '36'],
                      ['New to this merchant (the $3 count)', '31'],
                      ['Points outstanding (sample)', `${(purchases * 52).toLocaleString()} · about $${Math.round(purchases * 52 * (built.realCost / built.tiers[2].at))} at real cost`],
                    ];
                    return (
                      <div style={{ marginTop: 8 }}>
                        {items.map(([k, v], i) => (
                          <div key={k} className="dz-in" style={{ animationDelay: `${i * 120}ms`, display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: i ? `1px solid ${T.border}` : 'none', fontSize: 13 }}>
                            <span style={{ color: T.muted }}>{k}</span><b>{v}</b>
                          </div>
                        ))}
                        <div style={{ fontSize: 11, color: T.faint, marginTop: 6 }}>Illustrative numbers. Real reports use confirmed ledger numbers and compare members with non members.</div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button style={ghost} onClick={() => { setStage(0); setTpl(null); setAns(null); }}>Design another program</button>
              <button style={ghost} onClick={() => setStage(2)}>Back to the program</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
