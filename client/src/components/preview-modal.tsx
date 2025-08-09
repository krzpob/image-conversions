import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ConvertedFile } from "@shared/schema";

interface PreviewModalProps {
  file: ConvertedFile;
  onClose: () => void;
}

export function PreviewModal({ file, onClose }: PreviewModalProps) {
  const { toast } = useToast();

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const getSavings = () => {
    if (!file.convertedSize) return 0;
    return Math.round(((file.originalSize - file.convertedSize) / file.originalSize) * 100);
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

      toast({
        title: "Download started",
        description: "Your converted image is being downloaded.",
      });
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Download failed",
        description: "Failed to download the converted file.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto" data-testid="preview-modal-content">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Image Preview & Comparison</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              data-testid="button-close-preview"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Original Image */}
            <div>
              <h4 className="font-medium text-macos-text mb-3">Original (JPG)</h4>
              <div className="bg-gray-100 dark:bg-gray-800 rounded-xl overflow-hidden aspect-video">
                <img
                  src={`/api/file-data/${file.id}/original`}
                  alt="Original image"
                  className="w-full h-full object-contain"
                  data-testid="image-original"
                />
              </div>
              <div className="mt-3 text-sm text-macos-text-secondary">
                <div className="flex justify-between">
                  <span>Size: <span className="font-medium" data-testid="text-original-size">{formatFileSize(file.originalSize)}</span></span>
                  <span>Dimensions: <span className="font-medium" data-testid="text-original-dimensions">{file.width}×{file.height}</span></span>
                </div>
              </div>
            </div>

            {/* Converted Image */}
            <div>
              <h4 className="font-medium text-macos-text mb-3">Converted (WebP)</h4>
              <div className="bg-gray-100 dark:bg-gray-800 rounded-xl overflow-hidden aspect-video">
                {file.convertedPath ? (
                  <img
                    src={`/api/file-data/${file.id}/converted`}
                    alt="Converted image"
                    className="w-full h-full object-contain"
                    data-testid="image-converted"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-macos-text-secondary">
                    <span>Not yet converted</span>
                  </div>
                )}
              </div>
              {file.convertedSize && (
                <div className="mt-3 text-sm text-macos-text-secondary">
                  <div className="flex justify-between">
                    <span>Size: <span className="font-medium text-macos-green" data-testid="text-converted-size">{formatFileSize(file.convertedSize)}</span></span>
                    <span>Savings: <span className="font-medium text-macos-green" data-testid="text-savings">-{getSavings()}%</span></span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              data-testid="button-close"
            >
              Close
            </Button>
            {file.convertedPath && (
              <Button
                onClick={handleDownload}
                className="bg-macos-blue hover:bg-macos-blue/90 text-white"
                data-testid="button-download-webp"
              >
                <Download className="h-4 w-4 mr-2" />
                Download WebP
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
