import React, { useState, useEffect } from "react";
import { parseCSV, preprocessDataset, autoDetectMappings, DEMO_CSV_DATA } from "./data";
import { trainLinearRegression } from "./math_utils";
import { PreprocessingResult, RegressionMetrics } from "./types";
import Histogram from "./components/Histogram";
import Heatmap from "./components/Heatmap";
import ScatterPlot from "./components/ScatterPlot";
import { Upload, GraduationCap, Info, Activity } from "lucide-react";

export default function App() {
  // Raw parsed text of CSV before processing
  const [csvRawText, setCsvRawText] = useState<string>(DEMO_CSV_DATA);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  
  // Column mapping target identifiers
  const [columnMappings, setColumnMappings] = useState({
    studytime: "studytime",
    absences: "absences",
    g1: "G1",
    g2: "G2",
    g3: "G3",
  });

  // Preprocessing results
  const [preprocessing, setPreprocessing] = useState<PreprocessingResult | null>(null);

  // Loaded Trained Regression model metrics
  const [regression, setRegression] = useState<RegressionMetrics | null>(null);

  // Prediction Form States
  const [studyTimeInput, setStudyTimeInput] = useState<string>("2");
  const [absencesInput, setAbsencesInput] = useState<string>("4");
  const [g1Input, setg1Input] = useState<string>("12");
  const [g2Input, setg2Input] = useState<string>("13");
  const [predictionOutput, setPredictionOutput] = useState<number | null>(null);

  // Status indicators string errors
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [trainingError, setTrainingError] = useState<string | null>(null);

  // Parse and set default raw CSV text
  useEffect(() => {
    handleParseText(csvRawText);
  }, []);

  const handleParseText = (text: string) => {
    try {
      setUploadError(null);
      const rows = parseCSV(text);
      if (rows.length < 2) {
        throw new Error("Dataset is empty or malformed; missing header/body rows.");
      }
      setParsedRows(rows);
      
      const headers = rows[0].map(h => h.trim());
      const detected = autoDetectMappings(headers);
      setColumnMappings(detected);
      
      const processed = preprocessDataset(rows, detected);
      setPreprocessing(processed);
      setRegression(null);
      setPredictionOutput(null);
    } catch (err: any) {
      setUploadError(err?.message || "Invalid dataset layout or structure.");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setCsvRawText(text);
        handleParseText(text);
      }
    };
    reader.readAsText(file);
  };

  const handleMapChange = (field: string, val: string) => {
    const newMappings = { ...columnMappings, [field]: val };
    setColumnMappings(newMappings);
    
    try {
      const processed = preprocessDataset(parsedRows, newMappings);
      setPreprocessing(processed);
      setRegression(null);
      setPredictionOutput(null);
    } catch (err: any) {
      setUploadError(err?.message || "Failed updating mapping factors.");
    }
  };

  const handleTrainModel = () => {
    if (!preprocessing) return;
    try {
      setTrainingError(null);
      
      const { cleanedData, featuresUsed, targetFeature } = preprocessing;
      
      const X: number[][] = cleanedData.map((row) =>
        featuresUsed.map((feat) => row[feat] ?? 0)
      );
      const y: number[] = cleanedData.map((row) => row[targetFeature] ?? 0);

      const trainedModel = trainLinearRegression(X, y, featuresUsed);
      setRegression(trainedModel);
    } catch (err: any) {
      setTrainingError(err?.message || "Linear regression training failed.");
    }
  };

  const handlePredictG3 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regression) return;

    const st = parseFloat(studyTimeInput) || 0;
    const abs = parseFloat(absencesInput) || 0;
    const g1 = parseFloat(g1Input) || 0;
    const g2 = parseFloat(g2Input) || 0;

    const b0 = regression.intercept;
    const b_st = regression.coefficients[columnMappings.studytime] ?? 0;
    const b_abs = regression.coefficients[columnMappings.absences] ?? 0;
    const b_g1 = regression.coefficients[columnMappings.g1] ?? 0;
    const b_g2 = regression.coefficients[columnMappings.g2] ?? 0;

    let predicted = b0 + b_st * st + b_abs * abs + b_g1 * g1 + b_g2 * g2;
    predicted = Math.max(0, Math.min(20, predicted));
    setPredictionOutput(Number(predicted.toFixed(2)));
  };

  const headers = parsedRows[0] || [];
  const previewRows = parsedRows.slice(1, 6);

  const actualGradesList = preprocessing?.cleanedData.map(
    (row) => row[columnMappings.g3] ?? 0
  ) || [];

  const predictedGradesList = preprocessing && regression
    ? preprocessing.cleanedData.map((row) => {
         let val = regression.intercept;
         preprocessing.featuresUsed.forEach((feature) => {
           val += (regression.coefficients[feature] ?? 0) * (row[feature] ?? 0);
         });
         return Math.max(0, Math.min(20, val));
       })
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex flex-col justify-between">
      {/* Upper Unified Academic Navigation Header */}
      <header id="academic-header-bar" className="bg-white border-b border-slate-250 px-8 py-5 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-xs">
              <GraduationCap size={22} className="stroke-[2]" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight leading-none">
                Student Performance Prediction Using Linear Regression
              </h1>
              <p className="text-xs text-slate-400 font-mono mt-1.5 uppercase tracking-wider">
                BCA Major Project Academic Submission
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main id="main-content" className="max-w-7xl w-full mx-auto px-6 py-10 flex-grow space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Block - Data Upload & Preprocessing */}
          <div className="lg:col-span-6 space-y-8">
            
            {/* Dataset Upload Card */}
            <div id="dataset-upload-card" className="bg-white border border-slate-200 text-slate-800 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Dataset Selection &amp; Upload
                  </h3>
                </div>
                <div>
                  <button
                    id="reset-sample-data-btn"
                    type="button"
                    onClick={() => {
                      setCsvRawText(DEMO_CSV_DATA);
                      handleParseText(DEMO_CSV_DATA);
                    }}
                    className="px-3 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all font-mono"
                  >
                    Reset Sample Student CSV
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Upload a student record dataset in comma-separated values (CSV) format, or continue with the loaded sample dataset.
                </p>

                <div className="border-2 border-dashed border-slate-200 bg-slate-50/55 rounded-xl p-6 text-center transition-all hover:bg-slate-50 hover:border-slate-300">
                  <label className="cursor-pointer flex flex-col items-center justify-center">
                    <Upload size={24} className="text-blue-500 mb-2.5" />
                    <span className="text-xs font-semibold text-slate-700 hover:text-blue-600 transition-colors">
                      Choose CSV File
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-1.5">
                      Plaintext tables ending in .csv
                    </span>
                    <input
                      id="dataset-file-input"
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-xs font-mono">
                    {uploadError}
                  </div>
                )}

                {/* CSV File Metrics & Summary */}
                {parsedRows.length > 0 && (
                  <div className="space-y-4 pt-2">
                    <div id="dataset-summary-container" className="grid grid-cols-2 gap-3.5">
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-center">
                        <span className="block text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Total Rows</span>
                        <span className="text-base font-extrabold text-slate-900 font-mono">{parsedRows.length - 1}</span>
                      </div>
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-center">
                        <span className="block text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider">Total Columns</span>
                        <span className="text-base font-extrabold text-slate-900 font-mono">{headers.length}</span>
                      </div>
                    </div>

                    {/* Table Preview */}
                    <div id="dataset-preview-table-container" className="space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">
                        Dataset Row Preview:
                      </span>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-[10px] font-mono">
                          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                            <tr>
                              <th className="p-2.5 border-r border-slate-200 text-center w-8">#</th>
                              {headers.map((h, i) => (
                                <th key={i} className="p-2.5 border-r border-slate-200 select-none">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {previewRows.map((row, rowIdx) => (
                              <tr key={rowIdx} className="border-b border-slate-200 last:border-0 even:bg-slate-50/30 hover:bg-slate-50">
                                <td className="p-2.5 border-r border-slate-200 text-center text-slate-400 bg-slate-50 font-bold">{rowIdx + 1}</td>
                                {row.map((cell, cellIdx) => (
                                  <td key={cellIdx} className="p-2.5 border-r border-slate-200 max-w-[125px] truncate">
                                    {cell === "" ? (
                                      <span className="text-rose-500 italic font-semibold">Null</span>
                                    ) : (
                                      cell
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Column Sorters */}
                    <div id="feature-column-mappings-container" className="bg-slate-50 border border-slate-200 rounded-xl p-4.5 space-y-3.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono flex items-center gap-2">
                        <Info size={14} className="text-slate-400" /> Detected Attribute Mappings
                      </span>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Study Time</label>
                          <select
                            value={columnMappings.studytime}
                            onChange={(e) => handleMapChange("studytime", e.target.value)}
                            className="w-full text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-mono focus:border-blue-500 focus:outline-none transition-all"
                          >
                            {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">Absences</label>
                          <select
                            value={columnMappings.absences}
                            onChange={(e) => handleMapChange("absences", e.target.value)}
                            className="w-full text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-mono focus:border-blue-500 focus:outline-none transition-all"
                          >
                            {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">G1 Grade</label>
                          <select
                            value={columnMappings.g1}
                            onChange={(e) => handleMapChange("g1", e.target.value)}
                            className="w-full text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-mono focus:border-blue-500 focus:outline-none transition-all"
                          >
                            {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 font-mono">G2 Grade</label>
                          <select
                            value={columnMappings.g2}
                            onChange={(e) => handleMapChange("g2", e.target.value)}
                            className="w-full text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-mono focus:border-blue-500 focus:outline-none transition-all"
                          >
                            {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div className="col-span-2 md:col-span-1">
                          <label className="block text-[9px] font-bold text-blue-700 uppercase tracking-wider mb-1.5 font-mono">Target G3</label>
                          <select
                            value={columnMappings.g3}
                            onChange={(e) => handleMapChange("g3", e.target.value)}
                            className="w-full text-[11px] bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-2 py-1.5 font-mono font-bold focus:border-blue-500 focus:outline-none"
                          >
                            {headers.map((h, i) => <option key={i} value={h}>{h}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Preprocessing Logs Card */}
            {preprocessing && (
              <div id="dataset-preprocessing-card" className="bg-white border border-slate-200 text-slate-800 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Automatic Data Preprocessing
                  </h3>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    The training system automatically inspects data columns, performs mean value replacement on empty numeric rows, and encodes text groupings into serial levels block metrics.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Imputation Column Logs */}
                    <div id="imputation-logs-container" className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                      <span className="font-bold text-slate-600 uppercase tracking-wider block mb-2 font-mono text-[9px]">
                        Null Value Imputations ({preprocessing.imputationLogs.length}):
                      </span>
                      {preprocessing.imputationLogs.length === 0 ? (
                        <p className="text-slate-400 italic font-mono text-[10px] py-1">All numeric cells are complete.</p>
                      ) : (
                        <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1">
                          {preprocessing.imputationLogs.map((log, idx) => (
                            <div key={idx} className="bg-white p-2 border border-slate-100 rounded-lg text-[10px] font-mono text-slate-500">
                              Row <span className="font-bold text-slate-800">#{log.row}</span>: <span className="text-slate-800 font-semibold">"{log.column}"</span> calculated to <span className="font-bold text-slate-800">{log.resolvedValue}</span>.
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Category Mappings Encoding */}
                    <div id="encoding-logs-container" className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                      <span className="font-bold text-slate-600 uppercase tracking-wider block mb-2 font-mono text-[9px]">
                        Label Categorical Encodings ({preprocessing.encodingLogs.length}):
                      </span>
                      {preprocessing.encodingLogs.length === 0 ? (
                        <p className="text-slate-400 italic font-mono text-[10px] py-1">No string columns mapped as independent metrics.</p>
                      ) : (
                        <div className="max-h-[140px] overflow-y-auto space-y-2 pr-1">
                          {preprocessing.encodingLogs.map((log, idx) => (
                            <div key={idx} className="bg-white p-2 border border-slate-100 rounded-lg text-[10px] font-mono text-slate-500">
                              Column <span className="font-semibold text-slate-800">"{log.column}"</span> encoded options:
                              <div className="mt-1 flex flex-wrap gap-1">
                                {Object.entries(log.mapping).map(([label, encodedVal]) => (
                                  <span key={label} className="bg-slate-50 text-[9px] text-slate-600 px-1.5 py-0.5 border border-slate-100 rounded font-mono">
                                    "{label}" &rarr; {encodedVal}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Model Train Button */}
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 mt-3">
                    <div className="text-xs text-blue-950 flex gap-2.5">
                      <div className="pt-0.5"><Info size={14} className="text-blue-500 shrink-0" /></div>
                      <div>
                        <span className="font-bold">Linear Regression Model</span>
                        <p className="text-slate-500 text-[10.5px] mt-0.5">Train the model dynamically with the current configured Student data matrices.</p>
                      </div>
                    </div>
                    <button
                      id="train-model-btn"
                      type="button"
                      onClick={handleTrainModel}
                      className="whitespace-nowrap px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs transition-all active:translate-y-px"
                    >
                      Train Model
                    </button>
                  </div>

                  {trainingError && (
                    <div className="p-3 bg-rose-50 text-rose-700 border border-rose-100 rounded-xl text-xs font-mono">
                      {trainingError}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

          {/* Right Block - Prediction Form, Evaluator, Visual Graphs */}
          <div className="lg:col-span-6 space-y-8">
            
            {!regression ? (
              <div id="incomplete-state-splash" className="bg-white border border-slate-200 text-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-4 py-16 shadow-xs">
                <Activity size={32} className="text-slate-300 animate-pulse" />
                <h4 className="text-sm font-bold text-slate-700">Model Not Trained</h4>
                <p className="text-xs text-slate-400 max-w-[340px] leading-relaxed">
                  Please review the dataset upload on the left and click the <strong>"Train Model"</strong> button to execute linear regression calculations and unlock evaluations, grade prediction forms, and visualizations.
                </p>
              </div>
            ) : (
              <>
                {/* Model Evaluation Metrics Card */}
                <div id="model-evaluation-card" className="bg-white border border-slate-200 text-slate-800 rounded-2xl p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Model Evaluation Metrics
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="border border-orange-100 p-4 rounded-xl bg-orange-50/50 text-center">
                        <span className="block text-[9px] font-bold text-orange-500 uppercase font-mono tracking-wider">MSE</span>
                        <span className="text-base font-extrabold text-orange-600 font-mono select-all block mt-1">{regression.mse.toFixed(4)}</span>
                        <span className="block text-[8px] text-orange-700 mt-1 font-sans">Mean Squared Error</span>
                      </div>

                      <div className="border border-rose-100 p-4 rounded-xl bg-rose-50/50 text-center">
                        <span className="block text-[9px] font-bold text-rose-500 uppercase font-mono tracking-wider">MAE</span>
                        <span className="text-base font-extrabold text-rose-600 font-mono select-all block mt-1">{regression.mae.toFixed(4)}</span>
                        <span className="block text-[8px] text-rose-700 mt-1 font-sans">Mean Absolute Error</span>
                      </div>

                      <div className="border border-blue-200 p-4 rounded-xl bg-blue-50/55 text-center">
                        <span className="block text-[9px] font-bold text-blue-500 uppercase font-mono tracking-wider">R² Score</span>
                        <span className="text-base font-extrabold text-blue-600 font-mono select-all block mt-1">{regression.r2.toFixed(4)}</span>
                        <span className="block text-[8px] text-blue-750 mt-1 font-sans font-semibold">Variance Score</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive Grade Prediction Form Card */}
                <div id="grade-prediction-card" className="bg-slate-900 border border-slate-800 text-white rounded-2xl p-6 shadow-xs">
                  <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-800">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Grade Prediction Form
                    </h3>
                  </div>

                  <form id="grade-prediction-form" onSubmit={handlePredictG3} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                          Study Time (Weekly)
                        </label>
                        <input
                          id="predict-study-time-input"
                          type="number"
                          min="1"
                          max="10"
                          step="0.5"
                          required
                          value={studyTimeInput}
                          onChange={(e) => setStudyTimeInput(e.target.value)}
                          className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-lg p-2.5 text-xs font-mono focus:border-blue-500 focus:outline-none focus:bg-slate-750 transition-all"
                        />
                        <span className="text-[8px] text-slate-500 font-mono block mt-1">Scale: 1 to 10 hours</span>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                          Absences Count
                        </label>
                        <input
                          id="predict-absences-input"
                          type="number"
                          min="0"
                          max="100"
                          required
                          value={absencesInput}
                          onChange={(e) => setAbsencesInput(e.target.value)}
                          className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-lg p-2.5 text-xs font-mono focus:border-blue-500 focus:outline-none focus:bg-slate-750 transition-all"
                        />
                        <span className="text-[8px] text-slate-500 font-mono block mt-1">Total recorded days</span>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                          G1 Grade
                        </label>
                        <input
                          id="predict-g1-input"
                          type="number"
                          min="0"
                          max="20"
                          step="0.5"
                          required
                          value={g1Input}
                          onChange={(e) => setg1Input(e.target.value)}
                          className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-lg p-2.5 text-xs font-mono focus:border-blue-500 focus:outline-none focus:bg-slate-755 transition-all"
                        />
                        <span className="text-[8px] text-slate-500 font-mono block mt-1">Grade out of 20 points</span>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono">
                          G2 Grade
                        </label>
                        <input
                          id="predict-g2-input"
                          type="number"
                          min="0"
                          max="20"
                          step="0.5"
                          required
                          value={g2Input}
                          onChange={(e) => setg2Input(e.target.value)}
                          className="w-full bg-slate-800 text-slate-100 border border-slate-700 rounded-lg p-2.5 text-xs font-mono focus:border-blue-500 focus:outline-none focus:bg-slate-755 transition-all"
                        />
                        <span className="text-[8px] text-slate-500 font-mono block mt-1">Grade out of 20 points</span>
                      </div>
                    </div>

                    <button
                      id="predict-grade-submit-btn"
                      type="submit"
                      className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all active:translate-y-px"
                    >
                      Calculate Predicted G3 Grade
                    </button>

                    {predictionOutput !== null && (
                      <div id="predicted-g3-output-box" className="p-4 bg-slate-800 border border-slate-700 rounded-xl text-center space-y-1">
                        <span className="text-[9px] font-bold tracking-widest uppercase text-slate-400 font-mono block">
                          Predicted G3
                        </span>
                        <div className="text-3xl font-extrabold text-blue-400 select-all font-mono tracking-tight leading-none pt-1">
                          {predictionOutput} <span className="text-sm font-semibold text-slate-400">/ 20</span>
                        </div>
                      </div>
                    )}
                  </form>
                </div>

                {/* Visualizations Card */}
                <div id="visualizations-container-card" className="space-y-6">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Visualizations
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    {/* Correlation Heatmap */}
                    <div id="heatmap-visualization-block">
                      <Heatmap
                        data={preprocessing?.cleanedData || []}
                        variables={
                          preprocessing
                            ? [...preprocessing.featuresUsed, preprocessing.targetFeature]
                            : []
                        }
                      />
                    </div>

                    {/* Grade Distribution Histogram */}
                    <div id="histogram-visualization-block">
                      <Histogram grades={actualGradesList} />
                    </div>

                    {/* Actual vs Predicted comparative Scatter Plot */}
                    <div id="scatter-visualization-block">
                      <ScatterPlot
                        actual={actualGradesList}
                        predicted={predictedGradesList}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      </main>

      {/* Footer Block */}
      <footer id="academic-viva-footer" className="bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-400 font-mono mt-16 leading-relaxed">
        <div className="max-w-7xl mx-auto px-6 space-y-2">
          <p className="font-extrabold text-slate-700 uppercase tracking-widest text-[10px]">
            Student Performance Prediction Using Linear Regression
          </p>
          <p className="text-[11px] text-slate-500 max-w-3xl mx-auto leading-relaxed">
            A major university BCA academic project submission.
          </p>

        </div>
      </footer>
    </div>
  );
}
