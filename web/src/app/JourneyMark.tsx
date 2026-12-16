import { useId } from 'react';
import styles from './JourneyMark.module.css';

// The favicon's journey, A to B, on its own 112-unit grid.
const GRID = 112;
const ROUTE = 'M31 80 C 88 80, 24 34, 81 34';
const A = { x: 31, y: 80, dot: 8.5, halo: 15 };
const B = { x: 81, y: 34, ring: 11, dot: 3.2 };
const STROKE = 5.5;
// A dot every 10.5 units, as the favicon spaces them.
const DOTS = '0.1 10.4';
const ENDPOINT_CLEARANCE = 14.5;
const CAR_RADIUS = 4.5;
// Wide enough to uncover the round dots whole.
const REVEAL_WIDTH = STROKE * 3;
const RIPPLE = { width: 2, reach: 21, opacity: 0.6 };

// One SMIL timeline, so the car, the trail it lights and B's ripple never drift apart: the trip
// takes the first 60 % of the cycle, B answers, then the lit trail fades before the next run.
const CYCLE = '2.4s';
const ARRIVAL = 0.6;
const FADE_START = ARRIVAL + 0.12;
const RIPPLE_END = 0.9;
const FADE_END = 0.92;
const EASE_IN_OUT = '0.65 0 0.35 1';
const HOLD = '0 0 1 1';
const TRIP = { keyTimes: `0;${ARRIVAL};1`, keySplines: `${EASE_IN_OUT};${HOLD}` };
const RIPPLE_TIMES = `0;${ARRIVAL};${RIPPLE_END};1`;

/** OTOQI's mark as a journey travelled: a car goes from A to B and lights the trail behind it. */
export function JourneyMark() {
  const id = useId();
  const routeId = `${id}-route`;
  const endsMaskId = `${id}-ends`;
  const revealMaskId = `${id}-reveal`;
  const grid = { x: 0, y: 0, width: GRID, height: GRID };

  return (
    <svg className={styles.mark} viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden>
      <defs>
        <path id={routeId} d={ROUTE} />
        {/* The trail stops short of A and B, as on the favicon. */}
        <mask id={endsMaskId} maskUnits="userSpaceOnUse" {...grid}>
          <rect width={GRID} height={GRID} fill="#fff" />
          <circle cx={A.x} cy={A.y} r={ENDPOINT_CLEARANCE} fill="#000" />
          <circle cx={B.x} cy={B.y} r={ENDPOINT_CLEARANCE} fill="#000" />
        </mask>
        {/* Drawn from A as the car moves: what it uncovers of the trail is lit. */}
        <mask id={revealMaskId} maskUnits="userSpaceOnUse" {...grid}>
          <path
            d={ROUTE}
            fill="none"
            stroke="#fff"
            strokeWidth={REVEAL_WIDTH}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1}
          >
            <animate
              attributeName="stroke-dashoffset"
              values="1;0;0"
              dur={CYCLE}
              calcMode="spline"
              repeatCount="indefinite"
              {...TRIP}
            />
          </path>
        </mask>
      </defs>

      <path
        className={styles.trail}
        d={ROUTE}
        mask={`url(#${endsMaskId})`}
        strokeWidth={STROKE}
        strokeDasharray={DOTS}
      />
      <circle className={styles.halo} cx={A.x} cy={A.y} r={A.halo} />
      <circle className={styles.fill} cx={A.x} cy={A.y} r={A.dot} />
      <circle className={styles.ring} cx={B.x} cy={B.y} r={B.ring} strokeWidth={STROKE} />
      <circle className={styles.fill} cx={B.x} cy={B.y} r={B.dot} />

      <g className={styles.motion}>
        <g>
          <animate
            attributeName="opacity"
            values="1;1;0;0"
            keyTimes={`0;${FADE_START};${FADE_END};1`}
            dur={CYCLE}
            repeatCount="indefinite"
          />
          <g mask={`url(#${endsMaskId})`}>
            <path
              className={styles.trailLit}
              d={ROUTE}
              mask={`url(#${revealMaskId})`}
              strokeWidth={STROKE}
              strokeDasharray={DOTS}
            />
          </g>
          <circle className={styles.car} r={CAR_RADIUS}>
            <animateMotion
              dur={CYCLE}
              calcMode="spline"
              keyPoints="0;1;1"
              repeatCount="indefinite"
              {...TRIP}
            >
              <mpath href={`#${routeId}`} />
            </animateMotion>
          </circle>
        </g>
        <circle
          className={styles.ripple}
          cx={B.x}
          cy={B.y}
          r={B.ring}
          strokeWidth={RIPPLE.width}
          opacity={0}
        >
          <animate
            attributeName="r"
            values={`${B.ring};${B.ring};${RIPPLE.reach};${RIPPLE.reach}`}
            keyTimes={RIPPLE_TIMES}
            dur={CYCLE}
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values={`0;${RIPPLE.opacity};0;0`}
            keyTimes={RIPPLE_TIMES}
            dur={CYCLE}
            repeatCount="indefinite"
          />
        </circle>
      </g>
    </svg>
  );
}
