export function Fx() {
  return (
    <style>{`
      @keyframes loopIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
      @keyframes loopPop { 0% { transform: scale(.5); opacity: 0; } 60% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); } }
      @keyframes loopScan { 0% { top: 0; } 100% { top: calc(100% - 3px); } }
      @keyframes loopNudge { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,107,53,.7); } 50% { box-shadow: 0 0 0 8px rgba(255,107,53,0); } }
      @keyframes loopShake { 0%, 100% { transform: none; } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      @keyframes loopFlash { 0% { background: rgba(34,197,94,.45); } 100% { background: transparent; } }
      @keyframes loopGlow { 0%, 100% { outline-color: rgba(255,107,53,.9); } 50% { outline-color: rgba(255,107,53,.25); } }
      @keyframes loopSub { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
    `}</style>
  );
}
