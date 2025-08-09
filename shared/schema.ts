import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const convertedFiles = pgTable("converted_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalName: text("original_name").notNull(),
  originalSize: integer("original_size").notNull(),
  convertedSize: integer("converted_size"),
  originalPath: text("original_path").notNull(),
  convertedPath: text("converted_path"),
  status: text("status").notNull().default("pending"), // pending, processing, completed, error
  progress: integer("progress").notNull().default(0),
  width: integer("width"),
  height: integer("height"),
  scaledWidth: integer("scaled_width"),
  scaledHeight: integer("scaled_height"),
  quality: integer("quality").notNull().default(80),
  enableScaling: boolean("enable_scaling").notNull().default(false),
  maxDimension: integer("max_dimension"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertConvertedFileSchema = createInsertSchema(convertedFiles).omit({
  id: true,
  createdAt: true,
});

export const conversionSettingsSchema = z.object({
  enableScaling: z.boolean().default(false),
  maxDimension: z.number().min(100).max(4000).optional(),
  quality: z.number().min(1).max(100).default(80),
});

export type InsertConvertedFile = z.infer<typeof insertConvertedFileSchema>;
export type ConvertedFile = typeof convertedFiles.$inferSelect;
export type ConversionSettings = z.infer<typeof conversionSettingsSchema>;
