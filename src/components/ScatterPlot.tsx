import React from "react";

interface ScatterPlotProps {
  actual: number[];
  predicted: number[];
}

export default function ScatterPlot({ actual, predicted }: ScatterPlotProps) {
  if (actual.length === 0 || predicted.length === 0) {
    return <div className="text-center text-slate-400 p-4 font-mono text-xs">Awaiting training...</div>;
  }

  // Find min and max ranges for scaling (typical grade range is 0 to 20, let's lock it to 0-20 for perfect academic comparison)
  const minRange = 0;
  const maxRange = 20;

  // SVG configuration
  const padding = 45;
  const size = 300;

  const chartSize = size - padding * 2;

  // Convert (actual, predicted) tuple into SVG coordinate position
  const getCoords = (act: number, pred: number) => {
    // scale to 0-20
    const xRatio = (act - minRange) / (maxRange - minRange);
    const yRatio = (pred - minRange) / (maxRange - minRange);

    const x = padding + xRatio * chartSize;
    const y = padding + chartSize - yRatio * chartSize; // Invert y-axis to draw upwards

    return { x, y };
  };

  // Convert numbers back for gridlines
  const gridTicks = [0, 5, 10, 15, 20];

  return (
    <div id="actual-vs-predicted-scatter-plot-card" className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">
      <h3 className="text-xs font-bold text-slate-500 uppercase mb-2 text-center tracking-wider">
        Actual vs Predicted (G3)
      </h3>
      <div className="flex justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[280px] overflow-visible font-sans"
        >
          {/* Scatter Plot Grid Panel background lines */}
          {gridTicks.map((tick) => {
            const posAct = getCoords(tick, 0); // vertical lines
            const posPred = getCoords(0, tick); // horizontal lines

            return (
              <g key={tick} className="opacity-30">
                {/* Horizontal line */}
                <line
                  x1={padding}
                  y1={posPred.y}
                  x2={size - padding}
                  y2={posPred.y}
                  stroke="#cbd5e1"
                  strokeWidth={0.5}
                />
                <text
                  x={padding - 6}
                  y={posPred.y + 3}
                  textAnchor="end"
                  className="text-[9px] fill-slate-400 font-mono"
                >
                  {tick}
                </text>

                {/* Vertical line */}
                <line
                  x1={posAct.x}
                  y1={padding}
                  x2={posAct.x}
                  y2={size - padding}
                  stroke="#cbd5e1"
                  strokeWidth={0.5}
                />
                <text
                  x={posAct.x}
                  y={size - padding + 12}
                  textAnchor="middle"
                  className="text-[9px] fill-slate-400 font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Perfect Fit Ideal Line (y = x) */}
          <line
            x1={getCoords(0, 0).x}
            y1={getCoords(0, 0).y}
            x2={getCoords(20, 20).x}
            y2={getCoords(20, 20).y}
            stroke="#94a3b8"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            className="opacity-70"
          />

          {/* Data Score Nodes - styled in Minimalism elegant blue */}
          {actual.map((actVal, idx) => {
            const predVal = predicted[idx] ?? 0;
            // Clamp forecast for visual plotting within 0-20 bounds comfortably
            const clampedPred = Math.max(0, Math.min(20, predVal));
            const { x, y } = getCoords(actVal, clampedPred);

            return (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r={3.5}
                fill="#3b82f6"
                stroke="#ffffff"
                strokeWidth={0.5}
                className="transition-all hover:scale-150 cursor-pointer hover:fill-blue-600"
                opacity={0.85}
              >
                <title>{`Student #${idx + 1}\nActual Score: ${actVal}\nPredicted Grade: ${predVal.toFixed(2)}`}</title>
              </circle>
            );
          })}

          {/* Border outline box */}
          <rect
            x={padding}
            y={padding}
            width={chartSize}
            height={chartSize}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={1.2}
          />

          {/* Axis Labels */}
          <text
            x={size / 2}
            y={size - 8}
            textAnchor="middle"
            className="text-[9px] font-bold fill-slate-400 tracking-wider uppercase"
          >
            Actual Grade (G3)
          </text>

          <text
            transform={`rotate(-90 ${12} ${size / 2})`}
            x={12}
            y={size / 2}
            textAnchor="middle"
            className="text-[9px] font-bold fill-slate-400 tracking-wider uppercase"
          >
            Predicted Grade (G3)
          </text>
        </svg>
      </div>
      <p className="text-[10px] text-center text-slate-400 mt-2 font-mono">
        Dashed Line represents Perfect Prediction (y = x)
      </p>
    </div>
  );
}
