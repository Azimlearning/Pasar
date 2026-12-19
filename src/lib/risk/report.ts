import raw from "@/data/model-report.json";
import type { RiskLevel } from "@/lib/types";

/** Precision, recall and F1 as fractions from 0 to 1. Null when there was nothing to count. */
export interface ClassScores {
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

/** One row of the comparison table: our model or a simpler method. */
export interface MethodMetrics {
  id: string; // "forest", "persistence", "climatology", "linear"
  name: string;
  description: string;
  mae: number; // average miss, in points on the 0-100 scale
  r2: number; // share of the variation explained, 1 is perfect, below 0 is worse than the average
  high: ClassScores;
  mediumPlus: ClassScores; // MEDIUM or HIGH
}

export interface ReportPeriod {
  start: string; // YYYY-MM-DD
  end: string;
  rows: number; // district-days
}

export interface ReportFeature {
  key: string;
  label: string;
  driver: string; // which driver on the score card it belongs to
  importance: number; // 0 to 1, all features add up to 1
}

export interface DistrictMetrics {
  districtId: string;
  name: string;
  state: string;
  rows: number;
  mae: number;
  r2: number;
  highDays: number; // test days when HIGH really happened
  highRecall: number | null;
  highPrecision: number | null;
}

export interface ReliabilityBand {
  from: number;
  to: number;
  rows: number;
  meanPredicted: number;
  meanActual: number;
  highShare: number; // share of these days that turned out HIGH, 0 to 1
}

export interface ScenarioDistrictResult {
  districtId: string;
  name: string;
  score: number;
  level: RiskLevel;
  actualScore: number; // severity the river then reached in the next 7 days
  actualLevel: RiskLevel;
}

export interface ScenarioResult {
  id: string;
  label: string;
  date: string;
  summary: string;
  districts: ScenarioDistrictResult[]; // highest actual score first
}

export interface ModelReport {
  generatedAt: string; // ISO
  provisional: boolean; // true only while the numbers are placeholders
  model: {
    name: string;
    trees: number;
    maxDepth: number;
    nodes: number;
    fileKb: number;
    baseScore: number;
    target: string; // what the score means, in one sentence
    scale: { percentile: number; score: number }[];
  };
  periods: {
    train: ReportPeriod;
    validation: ReportPeriod; // last part of the training years, used to choose settings
    test: ReportPeriod;
    gapDays: number;
  };
  sources: { name: string; use: string; url: string; licence: string }[];
  features: ReportFeature[]; // most important first
  metrics: MethodMetrics[]; // the forest first, then the baselines
  /** The same test days scored with the rain forecast of the time instead of the rain that fell. */
  forecastRain: {
    period: ReportPeriod;
    observed: MethodMetrics;
    forecast: MethodMetrics;
    note: string;
  } | null;
  /** counts[actual][predicted], both in the order of labels. */
  confusion: { labels: RiskLevel[]; counts: number[][] };
  reliability: ReliabilityBand[];
  districts: DistrictMetrics[];
  scenarios: ScenarioResult[];
  limitations: string[];
}

export const modelReport = raw as unknown as ModelReport;
