const activity = [
  0, 1, 0, 2, 1, 0, 1, 0, 2, 3,
  1, 2, 3, 2, 1, 0, 2, 3, 1, 0,
  0, 1, 2, 3, 3, 1, 0, 1, 2, 1,
  1, 0, 2, 1, 3, 2, 1, 0, 1, 2,
];

const activityColors = ["#302824", "#753a29", "#b85c37", "#e47745"];

export default function SignalVisualization() {
  return <figure className="mt-7 border border-line bg-void p-3 sm:p-4">
    <svg viewBox="0 0 680 360" className="block h-auto w-full" role="img" aria-labelledby="signal-title signal-description">
      <title id="signal-title">Heatrace signal illustration</title>
      <desc id="signal-description">A static engineering-style grid with sample signal traces, connected nodes, and a small activity heatmap. It does not show live telemetry.</desc>
      <defs>
        <pattern id="signal-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#4b413b" strokeOpacity=".34" strokeWidth=".7" />
        </pattern>
      </defs>
      <rect width="680" height="360" fill="url(#signal-grid)" />
      <path d="M28 266H650M28 74H650M28 170H650" stroke="#51443d" strokeOpacity=".5" strokeWidth=".7" strokeDasharray="2 5" />
      <path d="M90 82V276M245 82V276M400 82V276M555 82V276" stroke="#51443d" strokeOpacity=".32" strokeWidth=".7" />

      <path d="M30 210 C70 210 72 192 105 192 S140 228 168 228 S195 132 225 132 S257 232 286 232 S319 174 349 174 S381 200 411 200 S445 116 476 116 S508 218 538 218 S570 183 600 183 S629 201 650 201" fill="none" stroke="#e47745" strokeOpacity=".82" strokeWidth="1.5" />
      <path d="M30 242 C82 242 92 230 125 230 S168 250 202 250 S236 216 270 216 S304 240 338 240 S371 222 405 222 S438 244 472 244 S506 220 540 220 S600 238 650 238" fill="none" stroke="#b7795d" strokeOpacity=".48" strokeWidth="1" />
      <path className="signal-flow" d="M30 210 C70 210 72 192 105 192 S140 228 168 228 S195 132 225 132 S257 232 286 232 S319 174 349 174 S381 200 411 200 S445 116 476 116 S508 218 538 218 S570 183 600 183 S629 201 650 201" fill="none" stroke="#f0a075" strokeWidth="2" />

      <g stroke="#d98a66" strokeOpacity=".72" strokeWidth="1">
        <path d="M105 192L164 126L226 132L285 190L350 174L414 134L476 116" fill="none" />
        <path d="M285 190L326 278L416 278L476 244L540 220" fill="none" />
      </g>
      <g fill="#171411" stroke="#e47745" strokeWidth="1.4">
        <circle cx="105" cy="192" r="4" /><circle cx="164" cy="126" r="4" /><circle cx="226" cy="132" r="4" />
        <circle cx="285" cy="190" r="4" /><circle cx="350" cy="174" r="4" /><circle cx="414" cy="134" r="4" />
        <circle cx="476" cy="116" r="4" /><circle cx="326" cy="278" r="4" /><circle cx="416" cy="278" r="4" />
      </g>

      <g fill="#a89d93" fontFamily="monospace" fontSize="9" letterSpacing="1.1">
        <text x="30" y="32">REFERENCE TRACE / 01</text>
        <text x="506" y="32">NOT LIVE DATA</text>
        <text x="30" y="292">INGEST</text>
        <text x="300" y="292">WORKSPACE</text>
        <text x="438" y="292">OVERVIEW</text>
        <text x="30" y="338">ACTIVITY DISTRIBUTION · SAMPLE</text>
        <text x="560" y="338">UTC / 7D</text>
      </g>
      <g>
        {activity.map((level, index) => <rect key={index} x={30 + (index % 10) * 12} y={306 + Math.floor(index / 10) * 8} width="7" height="5" fill={activityColors[level]} />)}
      </g>
      <g fill="#857a71" fontFamily="monospace" fontSize="8">
        <text x="4" y="78">01</text><text x="4" y="174">00</text><text x="4" y="270">−01</text>
        <text x="87" y="286">A</text><text x="242" y="286">B</text><text x="397" y="286">C</text><text x="552" y="286">D</text>
      </g>
    </svg>
    <figcaption className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-ash-dim"><span>Heatrace signal · illustrative only</span><span>Sample trace / no connection</span></figcaption>
  </figure>;
}
