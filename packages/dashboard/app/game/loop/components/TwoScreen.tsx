import { T } from '../lib/theme';
import type { Action, LoopState } from '../lib/types';
import { FanPhone } from './FanPhone';
import { StreamWindow } from './StreamWindow';

// Two screens in one device: stream on top (45%), the fan phone UI underneath.
export function TwoScreen({ state, dispatch }: { state: LoopState; dispatch: (a: Action) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: T.bg }}>
      <div style={{ flex: '0 0 45%', minHeight: 0 }}><StreamWindow state={state} /></div>
      <div style={{ flex: 1, minHeight: 0, borderTop: `2px solid ${T.orange}` }}><FanPhone state={state} dispatch={dispatch} /></div>
    </div>
  );
}
