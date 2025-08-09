import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, X, Eye, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ConvertedFile } from "@shared/schema";

interface FileItemProps {
  file: ConvertedFile;
  onPreview: (file: ConvertedFile) => void;
  onRefresh: () => void;
}

export function FileItem({ file, onPreview, onRefresh }: FileItemProps) {
  const [isConverting, setIsConverting] = useState(false);
  const { toast } = useToast();

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const getSavings = () => {
    if (!file.convertedSize) return null;
    const savings = ((file.originalSize - file.convertedSize) / file.originalSize) * 100;
    return Math.round(savings);
  };

  const handleConvert = async () => {
    if (file.status === "processing" || isConverting) return;

    setIsConverting(true);
    try {
      const response = await fetch(`/api/convert/${file.id}`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Conversion failed");
      }

      toast({
        title: "Conversion completed",
        description: `${file.originalName} has been converted to WebP`,
      });

      onRefresh();
    } catch (error) {
      console.error("Conversion error:", error);
      toast({
        title: "Conversion failed",
        description: "Failed to convert the image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsConverting(false);
    }
  };

  const handleRemove = async () => {
    try {
      const response = await fetch(`/api/files/${file.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to remove file");
      }

      onRefresh();
    } catch (error) {
      console.error("Remove error:", error);
      toast({
        title: "Failed to remove file",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDownload = async () => {
    if (!file.convertedPath) return;

    try {
      const response = await fetch(`/api/download/${file.id}`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.originalName.replace(/\.(jpe?g)$/i, ".webp");
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Download failed",
        description: "Failed to download the converted file.",
        variant: "destructive",
      });
    }
  };

  const statusText = () => {
    switch (file.status) {
      case "pending":
        return "Ready to convert";
      case "processing":
        return "Converting...";
      case "completed":
        return "Conversion completed";
      case "error":
        return file.errorMessage || "Conversion failed";
      default:
        return "Unknown status";
    }
  };

  const statusColor = () => {
    switch (file.status) {
      case "pending":
        return "text-macos-text-secondary";
      case "processing":
        return "text-macos-blue";
      case "completed":
        return "text-macos-green";
      case "error":
        return "text-macos-red";
      default:
        return "text-macos-text-secondary";
    }
  };

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:shadow-md transition-shadow" data-testid={`file-item-${file.id}`}>
      <div className="flex items-center space-x-4">
        {/* File Preview */}
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden flex-shrink-0">
          {file.originalPath ? (
            <img
              src={`/api/file-data/${file.id}/original`}
              alt={file.originalName}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                target.nextElementSibling?.classList.remove("hidden");
              }}
            />
          ) : null}
          <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center hidden">
            <Eye className="h-6 w-6 text-gray-500" />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-macos-text truncate" data-testid={`text-filename-${file.id}`}>
              {file.originalName}
            </h4>
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="bg-macos-blue/10 text-macos-blue border-macos-blue/20">
                JPG
              </Badge>
              <ArrowRight className="h-3 w-3 text-macos-text-secondary" />
              <Badge variant="outline" className="bg-macos-green/10 text-macos-green border-macos-green/20">
                WebP
              </Badge>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm text-macos-text-secondary mb-3">
            <div className="flex items-center space-x-4">
              <span data-testid={`text-dimensions-${file.id}`}>
                {file.width}×{file.height}
              </span>
              <span data-testid={`text-size-${file.id}`}>
                {formatFileSize(file.originalSize)}
              </span>
            </div>
            {file.convertedSize && (
              <div className="flex items-center space-x-2">
                <span className="text-macos-green" data-testid={`text-savings-${file.id}`}>
                  -{getSavings()}%
                </span>
                <span data-testid={`text-converted-size-${file.id}`}>
                  {formatFileSize(file.convertedSize)}
                </span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          {file.status === "processing" && (
            <div className="mb-2">
              <Progress value={file.progress} className="h-2" data-testid={`progress-${file.id}`} />
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className={`text-xs ${statusColor()}`} data-testid={`status-${file.id}`}>
              {statusText()}
            </span>
            <div className="flex items-center space-x-2">
              {file.status === "completed" && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onPreview(file)}
                    className="text-macos-blue hover:text-macos-blue/80"
                    data-testid={`button-preview-${file.id}`}
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Preview
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDownload}
                    className="text-macos-blue hover:text-macos-blue/80"
                    data-testid={`button-download-${file.id}`}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    Download
                  </Button>
                </>
              )}
              {file.status === "pending" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleConvert}
                  disabled={isConverting}
                  className="text-macos-blue hover:text-macos-blue/80"
                  data-testid={`button-convert-${file.id}`}
                >
                  {isConverting ? "Converting..." : "Convert"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemove}
                className="text-macos-red hover:text-macos-red/80"
                data-testid={`button-remove-${file.id}`}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
