import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { insertConvertedFileSchema, conversionSettingsSchema } from "@shared/schema";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({
  dest: "uploads/",
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/jpg"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG/JPEG files are allowed"));
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 20, // Maximum 20 files at once
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Ensure directories exist
  await fs.mkdir("uploads", { recursive: true });
  await fs.mkdir("converted", { recursive: true });

  // Get all files
  app.get("/api/files", async (req, res) => {
    try {
      const files = await storage.getAllFiles();
      res.json(files);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch files" });
    }
  });

  // Upload files
  app.post("/api/upload", (req, res, next) => {
    upload.array("files")(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: "File is too large. Maximum size is 50MB." });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({ message: "Too many files. Maximum 20 files at once." });
        }
        if (err.message === 'Only JPG/JPEG files are allowed') {
          return res.status(400).json({ message: "Only JPG/JPEG files are allowed." });
        }
        return res.status(400).json({ message: err.message || "Upload error occurred." });
      }
      next();
    });
  }, async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files)) {
        return res.status(400).json({ message: "No files uploaded" });
      }

      // Convert form data strings to appropriate types
      const rawSettings = {
        enableScaling: req.body.enableScaling === 'true',
        quality: parseInt(req.body.quality, 10) || 80,
        maxDimension: req.body.maxDimension ? parseInt(req.body.maxDimension, 10) : undefined,
      };
      
      const settings = conversionSettingsSchema.parse(rawSettings);
      const uploadedFiles = [];

      for (const file of req.files) {
        try {
          // Get image metadata
          const metadata = await sharp(file.path).metadata();
          
          const fileData = {
            originalName: file.originalname,
            originalSize: file.size,
            originalPath: file.path,
            status: "pending" as const,
            progress: 0,
            width: metadata.width || 0,
            height: metadata.height || 0,
            quality: settings.quality,
            enableScaling: settings.enableScaling,
            maxDimension: settings.maxDimension,
          };

          const createdFile = await storage.createFile(fileData);
          uploadedFiles.push(createdFile);
        } catch (error) {
          console.error("Error processing file:", error);
          // Clean up the uploaded file if there's an error
          await fs.unlink(file.path).catch(() => {});
        }
      }

      res.json(uploadedFiles);
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "Failed to upload files" });
    }
  });

  // Convert single file
  app.post("/api/convert/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const file = await storage.getFile(id);

      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      if (file.status === "processing") {
        return res.status(400).json({ message: "File is already being processed" });
      }

      // Update status to processing
      await storage.updateFile(id, { status: "processing", progress: 10 });

      try {
        let pipeline = sharp(file.originalPath);

        // Apply scaling if enabled
        if (file.enableScaling && file.maxDimension) {
          const shouldScale = Math.max(file.width || 0, file.height || 0) > file.maxDimension;
          
          if (shouldScale) {
            pipeline = pipeline.resize({
              width: file.width && file.height && file.width > file.height ? file.maxDimension : undefined,
              height: file.height && file.width && file.height > file.width ? file.maxDimension : undefined,
              withoutEnlargement: true,
            });
          }
        }

        // Update progress
        await storage.updateFile(id, { progress: 50 });

        // Convert to WebP
        const convertedPath = path.join("converted", `${id}.webp`);
        const result = await pipeline
          .webp({ quality: file.quality })
          .toFile(convertedPath);

        // Update progress
        await storage.updateFile(id, { progress: 90 });

        // Get converted file stats
        const stats = await fs.stat(convertedPath);
        const metadata = await sharp(convertedPath).metadata();

        // Update file record
        const updatedFile = await storage.updateFile(id, {
          convertedPath,
          convertedSize: stats.size,
          scaledWidth: metadata.width,
          scaledHeight: metadata.height,
          status: "completed",
          progress: 100,
        });

        res.json(updatedFile);
      } catch (conversionError) {
        console.error("Conversion error:", conversionError);
        await storage.updateFile(id, {
          status: "error",
          errorMessage: "Failed to convert image",
        });
        res.status(500).json({ message: "Failed to convert image" });
      }
    } catch (error) {
      console.error("Convert error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Batch convert all pending files
  app.post("/api/convert-batch", async (req, res) => {
    try {
      const files = await storage.getAllFiles();
      const pendingFiles = files.filter(f => f.status === "pending");

      if (pendingFiles.length === 0) {
        return res.json({ message: "No pending files to convert" });
      }

      // Start batch conversion (fire and forget)
      processBatchConversion(pendingFiles);

      res.json({ message: "Batch conversion started", count: pendingFiles.length });
    } catch (error) {
      console.error("Batch convert error:", error);
      res.status(500).json({ message: "Failed to start batch conversion" });
    }
  });

  // Download converted file
  app.get("/api/download/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const file = await storage.getFile(id);

      if (!file || !file.convertedPath) {
        return res.status(404).json({ message: "Converted file not found" });
      }

      const filename = file.originalName.replace(/\.(jpe?g)$/i, ".webp");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "image/webp");
      
      const fileBuffer = await fs.readFile(file.convertedPath);
      res.send(fileBuffer);
    } catch (error) {
      console.error("Download error:", error);
      res.status(500).json({ message: "Failed to download file" });
    }
  });

  // Get file data (for preview)
  app.get("/api/file-data/:id/:type", async (req, res) => {
    try {
      const { id, type } = req.params;
      const file = await storage.getFile(id);

      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      let filePath: string;
      let contentType: string;

      if (type === "original") {
        filePath = file.originalPath;
        contentType = "image/jpeg";
      } else if (type === "converted" && file.convertedPath) {
        filePath = file.convertedPath;
        contentType = "image/webp";
      } else {
        return res.status(404).json({ message: "File type not available" });
      }

      try {
        const fileBuffer = await fs.readFile(filePath);
        res.setHeader("Content-Type", contentType);
        res.send(fileBuffer);
      } catch (fileError) {
        res.status(404).json({ message: "File not found on disk" });
      }
    } catch (error) {
      console.error("File data error:", error);
      res.status(500).json({ message: "Failed to get file data" });
    }
  });

  // Delete file
  app.delete("/api/files/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const file = await storage.getFile(id);

      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      // Clean up files from disk
      try {
        await fs.unlink(file.originalPath);
        if (file.convertedPath) {
          await fs.unlink(file.convertedPath);
        }
      } catch (unlinkError) {
        console.warn("Could not delete files from disk:", unlinkError);
      }

      await storage.deleteFile(id);
      res.json({ message: "File deleted successfully" });
    } catch (error) {
      console.error("Delete error:", error);
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  // Clear all files
  app.delete("/api/files", async (req, res) => {
    try {
      const files = await storage.getAllFiles();
      
      // Clean up files from disk
      for (const file of files) {
        try {
          await fs.unlink(file.originalPath);
          if (file.convertedPath) {
            await fs.unlink(file.convertedPath);
          }
        } catch (unlinkError) {
          console.warn("Could not delete file from disk:", unlinkError);
        }
      }

      await storage.clearAllFiles();
      res.json({ message: "All files cleared successfully" });
    } catch (error) {
      console.error("Clear error:", error);
      res.status(500).json({ message: "Failed to clear files" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function for batch processing
async function processBatchConversion(files: any[]) {
  for (const file of files) {
    try {
      await convertSingleFile(file.id);
    } catch (error) {
      console.error(`Failed to convert file ${file.id}:`, error);
      await storage.updateFile(file.id, {
        status: "error",
        errorMessage: "Batch conversion failed",
      });
    }
  }
}

async function convertSingleFile(id: string) {
  const file = await storage.getFile(id);
  if (!file) return;

  await storage.updateFile(id, { status: "processing", progress: 10 });

  let pipeline = sharp(file.originalPath);

  if (file.enableScaling && file.maxDimension) {
    const shouldScale = Math.max(file.width || 0, file.height || 0) > file.maxDimension;
    
    if (shouldScale) {
      pipeline = pipeline.resize({
        width: file.width && file.height && file.width > file.height ? file.maxDimension : undefined,
        height: file.height && file.width && file.height > file.width ? file.maxDimension : undefined,
        withoutEnlargement: true,
      });
    }
  }

  await storage.updateFile(id, { progress: 50 });

  const convertedPath = path.join("converted", `${id}.webp`);
  await pipeline.webp({ quality: file.quality }).toFile(convertedPath);

  await storage.updateFile(id, { progress: 90 });

  const stats = await fs.stat(convertedPath);
  const metadata = await sharp(convertedPath).metadata();

  await storage.updateFile(id, {
    convertedPath,
    convertedSize: stats.size,
    scaledWidth: metadata.width,
    scaledHeight: metadata.height,
    status: "completed",
    progress: 100,
  });
}
