import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileUploadZone } from "@/components/file-upload-zone";
import { ConversionSettings } from "@/components/conversion-settings";
import { FileList } from "@/components/file-list";
import { PreviewModal } from "@/components/preview-modal";
import { BatchProgressModal } from "@/components/batch-progress-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Image, Play, Trash2 } from "lucide-react";
import type { ConvertedFile, ConversionSettings as ConversionSettingsType } from "@shared/schema";

export default function Converter() {
  const [settings, setSettings] = useState<ConversionSettingsType>({
    enableScaling: false,
    quality: 80,
  });
  const [previewFile, setPreviewFile] = useState<ConvertedFile | null>(null);
  const [showBatchProgress, setShowBatchProgress] = useState(false);

  const { data: files = [], refetch, isLoading } = useQuery<ConvertedFile[]>({
    queryKey: ["/api/files"],
  });

  const totalFiles = files.length;
  const totalSize = files.reduce((sum, file) => sum + file.originalSize, 0);
  const estimatedSavings = files.length > 0 
    ? Math.round((files.reduce((sum, file) => {
        if (file.convertedSize) {
          return sum + ((file.originalSize - file.convertedSize) / file.originalSize) * 100;
        }
        return sum + 65; // Estimated 65% savings for unconverted files
      }, 0) / files.length))
    : 0;

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const handleStartBatchConversion = async () => {
    const pendingFiles = files.filter(f => f.status === "pending");
    if (pendingFiles.length === 0) return;

    setShowBatchProgress(true);
    
    try {
      await fetch("/api/convert-batch", {
        method: "POST",
        credentials: "include",
      });
      
      // Poll for updates during batch processing
      const pollInterval = setInterval(() => {
        refetch();
        
        // Check if all files are done processing
        const updatedFiles = files.filter(f => f.status === "processing");
        if (updatedFiles.length === 0) {
          clearInterval(pollInterval);
          setShowBatchProgress(false);
        }
      }, 1000);
      
      // Stop polling after 5 minutes maximum
      setTimeout(() => {
        clearInterval(pollInterval);
        setShowBatchProgress(false);
      }, 300000);
      
    } catch (error) {
      console.error("Batch conversion failed:", error);
      setShowBatchProgress(false);
    }
  };

  const handleClearAll = async () => {
    try {
      await fetch("/api/files", {
        method: "DELETE",
        credentials: "include",
      });
      refetch();
    } catch (error) {
      console.error("Failed to clear files:", error);
    }
  };

  const batchProgress = files.length > 0 
    ? Math.round((files.filter(f => f.status === "completed").length / files.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-macos-bg p-6">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-macos-blue to-macos-purple rounded-lg flex items-center justify-center">
              <Image className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-macos-text">JPG to WebP Converter</h1>
              <p className="text-sm text-macos-text-secondary">Convert and resize your images with ease</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-macos-red rounded-full"></div>
            <div className="w-3 h-3 bg-macos-orange rounded-full"></div>
            <div className="w-3 h-3 bg-macos-green rounded-full"></div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* File Upload Section */}
        <div className="lg:col-span-1">
          <Card className="bg-macos-surface rounded-2xl shadow-macos">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-macos-text mb-4">Upload Images</h2>
              
              <FileUploadZone 
                settings={settings} 
                onUploadComplete={refetch}
                data-testid="file-upload-zone"
              />
              
              <Separator className="my-6" />
              
              <ConversionSettings 
                settings={settings} 
                onChange={setSettings}
                data-testid="conversion-settings"
              />
            </CardContent>
          </Card>
        </div>

        {/* Processing Section */}
        <div className="lg:col-span-2">
          <Card className="bg-macos-surface rounded-2xl shadow-macos">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-macos-text">Processing Queue</h2>
                <div className="flex items-center space-x-3">
                  <Button
                    onClick={handleStartBatchConversion}
                    disabled={files.filter(f => f.status === "pending").length === 0 || isLoading}
                    className="bg-macos-green hover:bg-macos-green/90 text-white"
                    data-testid="button-convert-all"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Convert All
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleClearAll}
                    disabled={files.length === 0 || isLoading}
                    data-testid="button-clear-all"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear
                  </Button>
                </div>
              </div>

              <FileList 
                files={files} 
                onPreview={setPreviewFile}
                onRefresh={refetch}
                isLoading={isLoading}
                data-testid="file-list"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Status Bar */}
      <footer className="mt-8 flex items-center justify-between text-sm text-macos-text-secondary">
        <div className="flex items-center space-x-4">
          <span data-testid="status-total-files">{totalFiles} files</span>
          <span data-testid="status-total-size">{formatFileSize(totalSize)}</span>
          <span data-testid="status-estimated-savings">Estimated savings: {estimatedSavings}%</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-macos-green rounded-full"></div>
          <span>Ready</span>
        </div>
      </footer>

      {/* Modals */}
      {previewFile && (
        <PreviewModal 
          file={previewFile} 
          onClose={() => setPreviewFile(null)}
          data-testid="preview-modal"
        />
      )}

      {showBatchProgress && (
        <BatchProgressModal 
          files={files}
          progress={batchProgress}
          onClose={() => setShowBatchProgress(false)}
          data-testid="batch-progress-modal"
        />
      )}
    </div>
  );
}
