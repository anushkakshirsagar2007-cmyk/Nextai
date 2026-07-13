import { z } from "zod";

export const examOptions = [
  { value: "MHT_CET", label: "MHT CET (Maharashtra)" },
  { value: "JEE_MAIN", label: "JEE Main (NITs / IIITs)" },
  { value: "NEET", label: "NEET (Medical)" },
  { value: "DSE_DIPLOMA", label: "DSE / Diploma (Direct 2nd year)" },
  { value: "OTHER", label: "Other" },
] as const;

export const categoryOptions = [
  "OPEN",
  "OBC",
  "SC",
  "ST",
  "EWS",
  "VJ",
  "NT-B",
  "NT-C",
  "NT-D",
  "SBC",
] as const;

export const genderOptions = ["ALL", "MALE", "FEMALE"] as const;

export const intakeSchema = z.object({
  exam: z.enum(["MHT_CET", "JEE_MAIN", "NEET", "DSE_DIPLOMA", "OTHER"]),
  scoreType: z.enum(["percentile", "percentage", "rank"]),
  score: z.coerce
    .number({ message: "Enter your score" })
    .refine((v) => !Number.isNaN(v), "Enter a valid number"),
  category: z.enum(categoryOptions),
  gender: z.enum(genderOptions).default("ALL"),
  domicile: z.string().max(60).optional(),
  homeUniversity: z.string().max(120).optional(),
  preferredBranches: z.string().max(300).optional(),
  preferredCities: z.string().max(200).optional(),
  budgetMax: z.coerce.number().int().nonnegative().optional(),
});

export type IntakeInput = z.infer<typeof intakeSchema>;

export function toCsvList(input?: string): string[] {
  if (!input) return [];
  return input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function generateReportCode(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `NCA-${y}${m}${d}-${rand}`;
}
