import { FileItem } from "@/components/file-item";
import { Card, CardContent } from "@/components/ui/card";
import { Images } from "lucide-react";
import type { ConvertedFile } from "@shared/schema";

interface FileListProps {
  files: ConvertedFile[];
  onPreview: (file: ConvertedFile) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export function FileList({ files, onPreview, onRefresh, isLoading }: FileListProps) {
  if (isLoading) {
    return (
      <div className="text-center py-12" data-testid="loading-state">
        <div className="animate-spin h-8 w-8 border-2 border-macos-blue border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-macos-text-secondary">Loading files...</p>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="text-center py-12" data-testid="empty-state">
        <Images className="mx-auto h-16 w-16 text-macos-text-secondary mb-4 opacity-50" />
        <h3 className="text-lg font-medium text-macos-text mb-2">No files selected</h3>
        <p className="text-macos-text-secondary">Upload JPG files to start converting to WebP format</p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="file-list-items">
      {files.map((file) => (
        <FileItem 
          key={file.id} 
          file={file} 
          onPreview={onPreview}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  );
}
