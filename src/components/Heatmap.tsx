import React from "react";
import { calculateCorrelation } from "../math_utils";

interface HeatmapProps {
  data: { [key: string]: number }[];
  variables: string[];
}

export default function Heatmap({ data, variables }: HeatmapProps) {
  // If no columns are found yet
  if (!variables || variables.length === 0 || data.length === 0) {
    return <div className="text-center text-slate-400 p-4 font-mono text-xs">Awaiting training...</div>;
  }

  // Pre-calculate correlation matrix
  const matrix: number[][] = [];
  for (let i = 0; i < variables.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < variables.length; j++) {
      const colA = data.map((d) => d[variables[i]] ?? 0);
      const colB = data.map((d) => d[variables[j]] ?? 0);
      matrix[i][j] = calculateCorrelation(colA, colB);
    }
  }

  // Color generator based on standard correlation limits [-1, +1]
  const getCellColor = (val: number) => {
    if (val >= 0) {
      // Scale from white (0) to Blue (1.0)
      const pct = Math.round(val * 100);
      if (pct < 10) return "rgba(59, 130, 246, 0.05)";
      if (pct < 30) return "rgba(59, 130, 246, 0.15)";
      if (pct < 50) return "rgba(59, 130, 246, 0.35)";
      if (pct < 70) return "rgba(59, 130, 246, 0.6)";
      if (pct < 90) return "rgba(59, 130, 246, 0.8)";
      return "rgba(29, 78, 216, 0.95)"; // Dark blue
    } else {
      // Scale from white (0) to Red (-1.0) for negative coefficients
      const absVal = Math.abs(val);
      if (absVal < 10) return "rgba(239, 68, 68, 0.05)";
      if (absVal < 30) return "rgba(239, 68, 68, 0.15)";
      if (absVal < 50) return "rgba(239, 68, 68, 0.35)";
      if (absVal < 70) return "rgba(239, 68, 68, 0.6)";
      return "rgba(185, 28, 28, 0.85)";
    }
  };

  // Convert logical computer column name to human friendly subtitle
  const formatVarLabel = (v: string) => {
    if (v.toLowerCase() === "studytime") return "Study Time";
    if (v.toLowerCase() === "absences") return "Absences";
    return v;
  };

  return (
    <div id="correlation-heatmap-matrix-card" className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col">
      <h3 className="text-xs font-bold text-slate-500 uppercase mb-4 text-center tracking-wider">
        Feature Correlation Heatmap
      </h3>

      <div className="overflow-x-auto flex justify-center py-2">
        <table className="border-collapse select-none">
          <thead>
            <tr>
              <th className="p-2 text-[10px] font-mono text-slate-400 font-medium text-right bg-transparent"></th>
              {variables.map((v, i) => (
                <th
                  key={i}
                  className="p-2 text-[10px] font-mono text-slate-500 font-medium text-center align-bottom max-w-[70px] truncate"
                  title={v}
                >
                  {formatVarLabel(v)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variables.map((rowVar, rIdx) => (
              <tr key={rIdx}>
                {/* Row Header Label */}
                <td className="p-2 text-[10px] font-mono text-slate-500 font-medium text-right whitespace-nowrap min-w-[75px]">
                  {formatVarLabel(rowVar)}
                </td>

                {/* Heatmap Grid Cells */}
                {variables.map((colVar, cIdx) => {
                  const val = matrix[rIdx][cIdx];
                  const bgColor = getCellColor(val);
                  // Text contrast color
                  const textColor = Math.abs(val) > 0.5 ? "text-white" : "text-slate-800";

                  return (
                    <td
                      key={cIdx}
                      style={{ backgroundColor: bgColor }}
                      className="p-1 border border-white text-center w-14 h-14 min-w-[56px] transition-all hover:scale-105 duration-100 cursor-default"
                      title={`Correlation between ${formatVarLabel(rowVar)} and ${formatVarLabel(colVar)}: ${val}`}
                    >
                      <span className={`text-[11px] font-bold font-mono tracking-tighter ${textColor}`}>
                        {val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-center gap-6 items-center text-[10px] text-slate-400 font-mono">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-blue-600 rounded-sm"></span>
          <span>Positive (+1)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-slate-50 border border-slate-200 rounded-sm"></span>
          <span>Neutral (0)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 bg-red-600 rounded-sm"></span>
          <span>Negative (-1)</span>
        </div>
      </div>
    </div>
  );
}
