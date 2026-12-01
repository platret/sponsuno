// The KI-Manager's face: the loop of the logo in four states (agent concept, "Ruhig / Arbeitet / Wartet auf Sie /
// Erledigt"). Ruhig = static loop, Arbeitet = a light runs along the loop (replaces spinners and typing dots),
// Wartet = a small Bernstein square with the count beside it, Erledigt = the loop turns Hafer for a moment.
// Styles live in styles/ki.css (prefix ki-loop).

export type KiState = 'ruhig' | 'arbeitet' | 'wartet' | 'erledigt';

const SHAPE =
  'M0 -571L204 -571L204 -269.5C204 -237.22 207.11 -202.52 233.36 -180.13C260.39 -157.08 303.01 -155.5 336.5 -155.5C369.99 -155.5 412.61 -157.08 439.64 -180.13C465.89 -202.52 469 -237.22 469 -269.5L469 -301.5C469 -343.5 473.43 -380.95 489.81 -419.99C504.8 -455.76 527.8 -486.64 557.29 -511.79C588.79 -538.66 625.99 -557.56 665.48 -569.6C712.19 -583.85 756.92 -587.5 805.5 -587.5C854.08 -587.5 898.81 -583.85 945.52 -569.6C985.01 -557.56 1022.21 -538.66 1053.71 -511.79C1083.2 -486.64 1106.2 -455.76 1121.19 -419.99C1137.57 -380.95 1142 -343.5 1142 -301.5L1142 0L938 0L938 -301.5C938 -333.78 934.89 -368.48 908.64 -390.87C881.61 -413.92 838.99 -415.5 805.5 -415.5C772.01 -415.5 729.39 -413.92 702.36 -390.87C676.11 -368.48 673 -333.78 673 -301.5L673 -269.5C673 -227.5 668.57 -190.05 652.19 -151.01C637.2 -115.24 614.2 -84.36 584.71 -59.21C553.21 -32.34 516.01 -13.44 476.52 -1.4C429.81 12.85 385.08 16.5 336.5 16.5C287.92 16.5 243.19 12.85 196.48 -1.4C156.99 -13.44 119.79 -32.34 88.29 -59.21C58.8 -84.36 35.8 -115.24 20.81 -151.01C4.43 -190.05 0 -227.5 0 -269.5Z';

/** Centre line of the loop, for the running light. */
const LINE = 'M102 -571 V-269.5 A234.5 200 0 0 0 571 -269.5 V-301.5 A234.5 200 0 0 1 1040 -301.5 V0';

export function KiLoop({ state, className }: { state: KiState; className?: string }) {
  return (
    <span className={`ki-loop${className ? ` ${className}` : ''}`} data-state={state} aria-hidden="true">
      <svg viewBox="-12 -600 1166 628">
        <path className="ki-loop-shape" d={SHAPE} />
        {state === 'arbeitet' && <path className="ki-loop-light" d={LINE} pathLength={100} />}
      </svg>
      {state === 'wartet' && <i className="ki-loop-dot" />}
    </span>
  );
}
