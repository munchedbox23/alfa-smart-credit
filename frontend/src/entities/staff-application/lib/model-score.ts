import type { IStaffRow } from "../model/types";
import type { StatusTone } from "./presentation";

export const MODEL_THRESHOLDS = { low: 0.5, high: 0.7 } as const;

export interface IModelReading {
  tone: StatusTone;
  verdict: string;
  percent: number | null;
}

const NO_SCORE: IModelReading = { tone: "neutral", verdict: "Нужны данные", percent: null };

export function describeModel(score: number | null, recommendation?: string): IModelReading {
  if (score === null) {
    return NO_SCORE;
  }
  const percent = Math.round(score * 100);

  if (score >= MODEL_THRESHOLDS.high) {
    return { tone: "green", verdict: "Скорее одобрят", percent };
  }
  if (score >= MODEL_THRESHOLDS.low) {
    return { tone: "amber", verdict: "На усмотрение", percent };
  }

  return {
    tone: "red",
    verdict: recommendation === "LIKELY_DECLINE" ? "Скорее откажут" : "Повышенный риск",
    percent,
  };
}

export function modelChip(row: Pick<IStaffRow, "modelScore" | "modelRecommendation">) {
  if (row.modelScore === null && row.modelRecommendation !== "NEEDS_DATA") {
    return null;
  }
  const reading = describeModel(row.modelScore, row.modelRecommendation);

  return {
    tone: reading.tone,
    label: reading.percent === null ? "Модель: нужны данные" : `Модель ${reading.percent}%`,
    title: reading.verdict,
  };
}
