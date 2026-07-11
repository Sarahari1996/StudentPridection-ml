import { PreprocessingResult, StudentRecord, ImputationLog, EncodingLog } from "./types";

// Standard demo dataset string (mimicking UCI student-mat layout with categorical & missing values to demonstrate automated processing)
export const DEMO_CSV_DATA = `sex,age,studytime,absences,G1,G2,G3
F,18,2,6,5,6,6
F,17,2,4,5,5,6
F,15,2,10,7,8,10
F,15,3,2,15,14,15
F,16,2,4,,10,10
M,16,,10,15,15,15
M,16,2,0,12,12,11
F,17,2,6,6,5,6
M,15,2,0,16,18,19
M,15,2,0,14,15,15
F,15,2,,10,8,9
F,15,3,4,10,12,12
M,15,1,2,14,14,14
M,15,2,2,10,10,11
M,15,1,0,14,16,16
F,16,3,0,14,14,14
M,,3,6,13,14,14
F,16,2,4,8,10,10
M,17,1,16,6,5,5
M,16,1,4,8,10,10
M,15,2,0,13,14,15
M,15,1,0,12,15,15
M,16,2,2,15,15,16
M,16,2,0,13,13,12
F,15,3,2,10,9,11
F,16,1,14,6,9,8
M,15,1,2,12,12,11
M,15,1,4,15,16,15
M,16,2,4,11,,11
M,15,2,0,10,12,11`;

// Small, elegant CSV Line parser to handle optional quote wrapping
export function parseCSV(rawText: string): string[][] {
  const lines = rawText.split(/\r?\n/);
  const result: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const row: string[] = [];
    let insideQuote = false;
    let currentCell = "";

    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        insideQuote = !insideQuote;
      } else if (char === "," && !insideQuote) {
        row.push(currentCell.trim());
        currentCell = "";
      } else {
        currentCell += char;
      }
    }
    row.push(currentCell.trim());
    result.push(row);
  }
  return result;
}

// Automatic Preprocessing: Null Imputation (Mean for numbers, Mode for strings), Category Encoding, Feature Matching
export function preprocessDataset(
  rawRows: string[][],
  columnMappings: {
    studytime: string;
    absences: string;
    g1: string;
    g2: string;
    g3: string;
  }
): PreprocessingResult {
  if (rawRows.length < 2) {
    throw new Error("Dataset is too small; must include a header and at least one student record.");
  }

  const headers = rawRows[0].map((h) => h.trim());
  const dataLines = rawRows.slice(1);

  const imputationLogs: ImputationLog[] = [];
  const encodingLogs: EncodingLog[] = [];

  // Determine actual columns index
  const idxOf = (colName: string) => headers.findIndex((h) => h.toLowerCase() === colName.toLowerCase());

  // Initial column datatypes detection based on majority of rows (numeric vs categorical)
  const isNumericColumn: boolean[] = headers.map((_, colIdx) => {
    let numericCount = 0;
    let totalCount = 0;
    dataLines.forEach((row) => {
      if (row[colIdx] !== undefined && row[colIdx] !== "") {
        totalCount++;
        if (!isNaN(Number(row[colIdx]))) {
          numericCount++;
        }
      }
    });
    return totalCount === 0 || numericCount / totalCount > 0.5;
  });

  // 1. Core Imputation Phase (Handle Missing Values Automatically)
  const tempMatrix: (string | number)[][] = dataLines.map((row) => [...row]);

  headers.forEach((_, colIdx) => {
    if (isNumericColumn[colIdx]) {
      // Numerical: Impute with Column Mean
      let sum = 0;
      let count = 0;
      dataLines.forEach((row) => {
        const val = row[colIdx];
        if (val !== undefined && val !== "" && !isNaN(Number(val))) {
          sum += Number(val);
          count++;
        }
      });
      const mean = count === 0 ? 0 : sum / count;

      dataLines.forEach((row, rowIdx) => {
        const val = row[colIdx];
        if (val === undefined || val === "" || isNaN(Number(val))) {
          tempMatrix[rowIdx][colIdx] = mean;
          imputationLogs.push({
            column: headers[colIdx],
            row: rowIdx + 2, // 1-indexed plus header row offset
            reason: "Missing numeric value",
            resolvedValue: Number(mean.toFixed(2)),
          });
        } else {
          tempMatrix[rowIdx][colIdx] = Number(val);
        }
      });
    } else {
      // Categorical: Impute with Column Mode (Most frequent text)
      const freq: { [key: string]: number } = {};
      dataLines.forEach((row) => {
        const val = row[colIdx];
        if (val !== undefined && val !== "") {
          freq[val] = (freq[val] || 0) + 1;
        }
      });
      let mode = "";
      let maxCount = -1;
      Object.entries(freq).forEach(([k, count]) => {
        if (count > maxCount) {
          maxCount = count;
          mode = k;
        }
      });
      if (!mode) mode = "Unknown";

      dataLines.forEach((row, rowIdx) => {
        const val = row[colIdx];
        if (val === undefined || val === "") {
          tempMatrix[rowIdx][colIdx] = mode;
          imputationLogs.push({
            column: headers[colIdx],
            row: rowIdx + 2,
            reason: "Missing categorical value",
            resolvedValue: mode,
          });
        } else {
          tempMatrix[rowIdx][colIdx] = val;
        }
      });
    }
  });

  // 2. Encoding Phase (Encode Categorical Data Automatically to integers)
  const encodedMatrix: number[][] = tempMatrix.map(() => Array(headers.length).fill(0));

  headers.forEach((colName, colIdx) => {
    if (isNumericColumn[colIdx]) {
      tempMatrix.forEach((row, rowIdx) => {
        encodedMatrix[rowIdx][colIdx] = Number(row[colIdx]);
      });
    } else {
      // Categorical Column: Identify unique levels and assign integers alphabetical-wise
      const distinctCategories: string[] = [];
      tempMatrix.forEach((row) => {
        const val = String(row[colIdx]);
        if (!distinctCategories.includes(val)) {
          distinctCategories.push(val);
        }
      });
      distinctCategories.sort();

      const mapping: { [key: string]: number } = {};
      distinctCategories.forEach((catVal, index) => {
        mapping[catVal] = index;
      });

      encodingLogs.push({
        column: colName,
        mapping,
      });

      tempMatrix.forEach((row, rowIdx) => {
        const originalVal = String(row[colIdx]);
        encodedMatrix[rowIdx][colIdx] = mapping[originalVal];
      });
    }
  });

  // 3. Clean structure mapping
  const cleanedData: { [key: string]: number }[] = encodedMatrix.map((row) => {
    const record: { [key: string]: number } = {};
    headers.forEach((colName, colIdx) => {
      record[colName] = row[colIdx];
    });
    return record;
  });

  // Find targeted/exact feature names to keep compatibility
  const selectedKeys = [
    columnMappings.studytime,
    columnMappings.absences,
    columnMappings.g1,
    columnMappings.g2,
  ];
  const targetKey = columnMappings.g3;

  return {
    cleanedData,
    imputationLogs,
    encodingLogs,
    featuresUsed: selectedKeys,
    targetFeature: targetKey,
  };
}

// Automatically detect matched columns from a dataset's headers list
export function autoDetectMappings(headers: string[]) {
  const findMatch = (pattern: RegExp, fallback: string): string => {
    const found = headers.find((h) => pattern.test(h.replace(/[\s_-]/g, "").toLowerCase()));
    return found || fallback;
  };

  const studytime = findMatch(/studytime|hours|study/i, headers[2] || "studytime");
  const absences = findMatch(/absences|absence|leaves|missed/i, headers[3] || "absences");
  const g1 = findMatch(/g1|grade1|period1|term1|test1/i, headers[4] || "G1");
  const g2 = findMatch(/g2|grade2|period2|term2|test2/i, headers[5] || "G2");
  const g3 = findMatch(/g3|grade3|period3|term3|test3|final/i, headers[6] || "G3");

  return { studytime, absences, g1, g2, g3 };
}
