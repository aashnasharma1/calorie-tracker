import { HttpError } from "@/lib/api";
import { ACTIVITY_LEVELS, GOALS, HEIGHT_UNITS, WEIGHT_UNITS, isDateKey, type HeightUnit, type WeightUnit } from "@/lib/nutrients";

const COLORS = ["#2f7d5b", "#c0563b", "#3c6fb4", "#9a5bb5", "#c48a1d", "#2a8a92", "#b54a7a"];

export function userInput(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  if (!name) throw new HttpError(400, "Name is required");
  if (body.gender !== "male" && body.gender !== "female") throw new HttpError(400, "Gender must be male or female");
  if (!isDateKey(String(body.dob))) throw new HttpError(400, "Date of birth is required");
  const heightCm = Number(body.heightCm);
  const weightKg = Number(body.weightKg);
  if (!(heightCm >= 30 && heightCm <= 260)) throw new HttpError(400, "Height must be between 30 and 260 cm");
  if (!(weightKg >= 2 && weightKg <= 400)) throw new HttpError(400, "Weight must be between 2 and 400 kg");
  const activity = String(body.activity ?? "light");
  const goal = String(body.goal ?? "maintain");
  if (!(activity in ACTIVITY_LEVELS)) throw new HttpError(400, "Unknown activity level");
  if (!(goal in GOALS)) throw new HttpError(400, "Unknown goal");
  const override = Number(body.calorieOverride);
  const heightUnit: HeightUnit = HEIGHT_UNITS.includes(body.heightUnit as HeightUnit) ? (body.heightUnit as HeightUnit) : "cm";
  const weightUnit: WeightUnit = WEIGHT_UNITS.includes(body.weightUnit as WeightUnit) ? (body.weightUnit as WeightUnit) : "kg";

  return {
    name,
    gender: body.gender,
    dob: String(body.dob),
    heightCm: Math.round(heightCm * 10) / 10,
    weightKg: Math.round(weightKg * 100) / 100,
    heightUnit,
    weightUnit,
    activity,
    goal,
    calorieOverride: override >= 500 && override <= 8000 ? Math.round(override) : null,
    color: typeof body.color === "string" && /^#[0-9a-f]{6}$/i.test(body.color) ? body.color : COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}
