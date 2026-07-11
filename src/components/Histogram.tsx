import React from "react";

interface HistogramProps {
  grades: number[];
}

export default function Histogram({ grades }: HistogramProps) {
  // Determine bins from range 0 to 20 with width 2 (10 bins total)
  const binWidth = 2;
  const numBins = 10;
  const binsLabels = [
    "0-2",
    "2-4",
    "4-6",
    "6-8",
    "8-10",
    "10-12",
    "12-14",
    "14-16",
    "16-18",
    "18-20",
  ];
  const bins = Array(numBins).fill(0);

  grades.forEach((g) => {
    // Clamp grade within [0, 20]
    const clamped = Math.max(0, Math.min(20, g));
    let binIdx = Math.floor(clamped / binWidth);
    if (binIdx >= numBins) {
      binIdx = numBins - 1; // Put exactly 20 in the last bin [18-20]
    }
    bins[binIdx]++;
  });

  const maxCount = Math.max(...bins, 1);

  // SVG parameters
  const padding = 45;
  const width = 500;
  const height = 280;

  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // Grid line values
  const numGridLines = 4;
  const gridLines = Array.from({ length: numGridLines + 1 }, (_, i) => {
    const yVal = Math.round((maxCount / numGridLines) * i);
    const yPos = chartHeight - (yVal / maxCount) * chartHeight + padding;
    return { val: yVal, pos: yPos };
  });

  return (
    <div id="grade-distribution-histogram-card" className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">
      <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 text-center tracking-wider">
        Grade Distribution Histogram (G3)
      </h3>
      <div className="relative flex justify-center">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full max-w-lg overflow-visible font-sans"
        >
          {/* Background grid lines */}
          {gridLines.map((line, i) => (
            <g key={i} className="opacity-40">
              <line
                x1={padding}
                y1={line.pos}
                x2={width - padding}
                y2={line.pos}
                stroke="#e2e8f0"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={padding - 8}
                y={line.pos + 4}
                className="text-[9px] fill-slate-400 font-mono"
                textAnchor="end"
              >
                {line.val}
              </text>
            </g>
          ))}

          {/* Histogram Bars in elegant Clean Minimalism blue */}
          {bins.map((val, i) => {
            const barWidth = chartWidth / numBins - 4;
            const barHeight = (val / maxCount) * chartHeight;
            const x = padding + i * (chartWidth / numBins) + 2;
            const y = chartHeight - barHeight + padding;

            return (
              <g key={i} className="group cursor-help">
                {/* Bar */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, 2)} // Minimum visual indicator
                  fill="#3b82f6"
                  className="transition-all duration-200 hover:fill-blue-600"
                  rx={2}
                />
                {/* Label inside bar or above */}
                {val > 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-slate-700 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  >
                    {val}
                  </text>
                )}
                {/* X axis text label */}
                <text
                  x={x + barWidth / 2}
                  y={height - padding + 15}
                  textAnchor="middle"
                  className="text-[9px] fill-slate-500 font-medium rotate-12 origin-center"
                >
                  {binsLabels[i]}
                </text>
              </g>
            );
          })}

          {/* X Axis Line */}
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            stroke="#cbd5e1"
            strokeWidth={1.5}
          />

          {/* Y Axis Line */}
          <line
            x1={padding}
            y1={padding}
            x2={padding}
            y2={height - padding}
            stroke="#cbd5e1"
            strokeWidth={1.5}
          />

          {/* Axis Titles */}
          <text
            x={width / 2}
            y={height - 8}
            textAnchor="middle"
            className="text-[9px] font-bold uppercase tracking-wider fill-slate-400"
          >
            Final Grade (G3)
          </text>

          <text
            transform={`rotate(-90 ${12} ${height / 2})`}
            x={12}
            y={height / 2}
            textAnchor="middle"
            className="text-[9px] font-bold uppercase tracking-wider fill-slate-400"
          >
            Frequency (Count)
          </text>
        </svg>
      </div>
      <p className="text-[10px] text-center text-slate-400 mt-2 font-mono">
        Total Scored Students: {grades.length} (Grouped in steps of 2 points)
      </p>
    </div>
  );
}
