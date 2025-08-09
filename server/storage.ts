import { type ConvertedFile, type InsertConvertedFile } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createFile(file: InsertConvertedFile): Promise<ConvertedFile>;
  getFile(id: string): Promise<ConvertedFile | undefined>;
  getAllFiles(): Promise<ConvertedFile[]>;
  updateFile(id: string, updates: Partial<ConvertedFile>): Promise<ConvertedFile | undefined>;
  deleteFile(id: string): Promise<boolean>;
  clearAllFiles(): Promise<void>;
}

export class MemStorage implements IStorage {
  private files: Map<string, ConvertedFile>;

  constructor() {
    this.files = new Map();
  }

  async createFile(insertFile: InsertConvertedFile): Promise<ConvertedFile> {
    const id = randomUUID();
    const file: ConvertedFile = {
      ...insertFile,
      id,
      progress: insertFile.progress ?? 0,
      status: insertFile.status ?? "pending",
      convertedSize: insertFile.convertedSize ?? null,
      convertedPath: insertFile.convertedPath ?? null,
      scaledWidth: insertFile.scaledWidth ?? null,
      scaledHeight: insertFile.scaledHeight ?? null,
      width: insertFile.width ?? null,
      height: insertFile.height ?? null,
      maxDimension: insertFile.maxDimension ?? null,
      errorMessage: insertFile.errorMessage ?? null,
      enableScaling: insertFile.enableScaling ?? false,
      quality: insertFile.quality ?? 80,
      createdAt: new Date(),
    };
    this.files.set(id, file);
    return file;
  }

  async getFile(id: string): Promise<ConvertedFile | undefined> {
    return this.files.get(id);
  }

  async getAllFiles(): Promise<ConvertedFile[]> {
    return Array.from(this.files.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async updateFile(id: string, updates: Partial<ConvertedFile>): Promise<ConvertedFile | undefined> {
    const existingFile = this.files.get(id);
    if (!existingFile) return undefined;

    const updatedFile = { ...existingFile, ...updates };
    this.files.set(id, updatedFile);
    return updatedFile;
  }

  async deleteFile(id: string): Promise<boolean> {
    return this.files.delete(id);
  }

  async clearAllFiles(): Promise<void> {
    this.files.clear();
  }
}

export const storage = new MemStorage();
