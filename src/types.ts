export interface StudentRecord {
  sex: string;
  studytime: number;
  absences: number;
  G1: number;
  G2: number;
  G3: number;
  [key: string]: string | number;
}

export interface DatasetStats {
  totalRows: number;
  totalColumns: number;
  columnNames: string[];
}

export interface ImputationLog {
  column: string;
  row: number;
  reason: string;
  resolvedValue: string | number;
}

export interface EncodingLog {
  column: string;
  mapping: { [key: string]: number };
}

export interface PreprocessingResult {
  cleanedData: { [key: string]: number }[];
  imputationLogs: ImputationLog[];
  encodingLogs: EncodingLog[];
  featuresUsed: string[];
  targetFeature: string;
}

export interface RegressionMetrics {
  mae: number;
  mse: number;
  r2: number;
  equation: string;
  intercept: number;
  coefficients: { [feature: string]: number };
}
