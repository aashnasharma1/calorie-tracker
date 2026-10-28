import mongoose, { Schema, type Model, type Types } from "mongoose";
import { ACTIVITY_LEVELS, GOALS, HEIGHT_UNITS, WEIGHT_UNITS, type EntryDTO, type FoodItem, type FoodUnit, type Nutrients, type UserDTO } from "./nutrients";

interface Timestamps {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDoc extends Timestamps {
  name: string;
  gender: string;
  dob: string;
  heightCm: number;
  weightKg: number;
  heightUnit?: string;
  weightUnit?: string;
  activity: string;
  goal: string;
  calorieOverride?: number | null;
  color?: string;
  email?: string;
  phone?: string;
}

export interface FoodDoc extends Timestamps {
  name: string;
  brand?: string;
  source: string;
  basis: string;
  per100: Nutrients;
  units: FoodUnit[];
  imageId?: Types.ObjectId;
  barcode?: string;
  createdBy?: Types.ObjectId;
}

export interface EntryDoc extends Timestamps {
  userId: Types.ObjectId;
  date: string;
  foodId: string;
  name: string;
  brand?: string;
  source?: string;
  basis: string;
  amount: number;
  unitLabel: string;
  grams: number;
  per100: Nutrients;
  units: FoodUnit[];
  nutrients: Nutrients;
  imageId?: Types.ObjectId;
}

export interface LabelImageDoc extends Timestamps {
  data: Buffer;
  contentType: string;
}

export interface OtpDoc extends Timestamps {
  contact: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
}

const unitSchema = new Schema({ label: String, grams: Number }, { _id: false });

const userSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true, trim: true },
    gender: { type: String, enum: ["male", "female"], required: true },
    dob: { type: String, required: true }, // YYYY-MM-DD
    heightCm: { type: Number, required: true, min: 30, max: 260 },
    weightKg: { type: Number, required: true, min: 2, max: 400 },
    heightUnit: { type: String, enum: HEIGHT_UNITS, default: "cm" },
    weightUnit: { type: String, enum: WEIGHT_UNITS, default: "kg" },
    activity: { type: String, enum: Object.keys(ACTIVITY_LEVELS), default: "light" },
    goal: { type: String, enum: Object.keys(GOALS), default: "maintain" },
    calorieOverride: { type: Number, default: null },
    color: { type: String, default: "#2f7d5b" },
    // Sign-in contact: at least one is set. Sparse unique indexes allow either to be missing.
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    phone: { type: String, trim: true, unique: true, sparse: true },
  },
  { timestamps: true },
);

// Foods the family saved themselves: scanned labels, manual entries, AI estimates, Open Food Facts picks.
const foodSchema = new Schema<FoodDoc>(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, trim: true },
    source: { type: String, enum: ["custom", "label", "openfoodfacts", "ai"], default: "custom" },
    basis: { type: String, enum: ["g", "ml"], default: "g" },
    per100: { type: Schema.Types.Mixed, default: {} },
    units: { type: [unitSchema], default: [] },
    imageId: { type: Schema.Types.ObjectId, ref: "LabelImage" },
    barcode: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
foodSchema.index({ name: "text", brand: "text" });

const entrySchema = new Schema<EntryDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD, the user's local day
    foodId: { type: String, required: true },
    name: { type: String, required: true },
    brand: String,
    source: String,
    basis: { type: String, enum: ["g", "ml"], default: "g" },
    amount: { type: Number, required: true },
    unitLabel: { type: String, required: true },
    grams: { type: Number, required: true },
    // Snapshot of the food at logging time so later edits to a saved food don't rewrite history.
    per100: { type: Schema.Types.Mixed, default: {} },
    units: { type: [unitSchema], default: [] },
    nutrients: { type: Schema.Types.Mixed, default: {} },
    imageId: { type: Schema.Types.ObjectId, ref: "LabelImage" },
  },
  { timestamps: true },
);
entrySchema.index({ userId: 1, date: 1 });

const labelImageSchema = new Schema<LabelImageDoc>(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
  },
  { timestamps: true },
);

// Pending sign-in codes; MongoDB deletes them automatically once expired.
const otpSchema = new Schema<OtpDoc>(
  {
    contact: { type: String, required: true, unique: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true },
);
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

function model<T>(name: string, schema: Schema<T>): Model<T> {
  // In development, hot reload re-runs this file: rebuild the model so schema edits take effect
  // (a cached model would silently drop new fields). In production, reuse the cached one.
  if (mongoose.models[name]) {
    if (process.env.NODE_ENV === "production") return mongoose.models[name] as Model<T>;
    mongoose.deleteModel(name);
  }
  return mongoose.model<T>(name, schema);
}

export const User = model<UserDoc>("User", userSchema);
export const Food = model<FoodDoc>("Food", foodSchema);
export const Entry = model<EntryDoc>("Entry", entrySchema);
export const LabelImage = model<LabelImageDoc>("LabelImage", labelImageSchema);
export const Otp = model<OtpDoc>("Otp", otpSchema);

/** Contact details are only included for the person themselves. */
export function userToDTO(u: UserDoc, viewerId?: string): UserDTO {
  const self = viewerId === String(u._id);
  return {
    id: String(u._id),
    name: u.name,
    gender: u.gender as UserDTO["gender"],
    dob: u.dob,
    heightCm: u.heightCm,
    weightKg: u.weightKg,
    heightUnit: (u.heightUnit ?? "cm") as UserDTO["heightUnit"],
    weightUnit: (u.weightUnit ?? "kg") as UserDTO["weightUnit"],
    activity: u.activity as UserDTO["activity"],
    goal: u.goal as UserDTO["goal"],
    calorieOverride: u.calorieOverride ?? null,
    color: u.color ?? "#2f7d5b",
    createdAt: new Date(u.createdAt).toISOString(),
    ...(self ? { email: u.email, phone: u.phone } : {}),
  };
}

export function foodToItem(f: FoodDoc, viewerId?: string): FoodItem {
  return {
    id: `c:${f._id}`,
    name: f.name,
    brand: f.brand || undefined,
    source: f.source as FoodItem["source"],
    basis: f.basis as FoodItem["basis"],
    per100: f.per100 ?? {},
    units: (f.units ?? []).map((u) => ({ label: u.label, grams: u.grams })),
    imageId: f.imageId ? String(f.imageId) : undefined,
    mine: viewerId !== undefined && (!f.createdBy || String(f.createdBy) === viewerId),
  };
}

export function entryToDTO(e: EntryDoc): EntryDTO {
  return {
    id: String(e._id),
    userId: String(e.userId),
    date: e.date,
    foodId: e.foodId,
    name: e.name,
    brand: e.brand || undefined,
    source: (e.source ?? "custom") as EntryDTO["source"],
    basis: e.basis as EntryDTO["basis"],
    amount: e.amount,
    unitLabel: e.unitLabel,
    grams: e.grams,
    per100: e.per100 ?? {},
    units: (e.units ?? []).map((u) => ({ label: u.label, grams: u.grams })),
    nutrients: e.nutrients ?? {},
    imageId: e.imageId ? String(e.imageId) : undefined,
    createdAt: new Date(e.createdAt).toISOString(),
  };
}
