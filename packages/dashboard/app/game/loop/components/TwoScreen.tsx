import { T } from '../lib/theme';
import type { Action, LoopState } from '../lib/types';
import type { Tab } from '../lib/runOfShow';
import { FanPhone } from './FanPhone';
import { StreamWindow, type Caption } from './StreamWindow';

// Two screens in one device: stream on top (45%), the fan phone UI underneath.
export function TwoScreen({ state, dispatch, caption, forceTab }: { state: LoopState; dispatch: (a: Action) => void; caption: Caption | null; forceTab: { tab: Tab; n: number } | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: T.bg }}>
      <div style={{ flex: '0 0 45%', minHeight: 0 }}><StreamWindow state={state} caption={caption} /></div>
      <div style={{ flex: 1, minHeight: 0, borderTop: `2px solid ${T.orange}` }}><FanPhone state={state} dispatch={dispatch} forceTab={forceTab} /></div>
    </div>
  );
}
