import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { CloudUpload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ConversionSettings } from "@shared/schema";

interface FileUploadZoneProps {
  settings: ConversionSettings;
  onUploadComplete: () => void;
}

export function FileUploadZone({ settings, onUploadComplete }: FileUploadZoneProps) {
  const { toast } = useToast();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;

    const formData = new FormData();
    acceptedFiles.forEach(file => {
      formData.append('files', file);
    });
    
    // Add settings to form data
    formData.append('enableScaling', settings.enableScaling.toString());
    formData.append('quality', settings.quality.toString());
    if (settings.maxDimension) {
      formData.append('maxDimension', settings.maxDimension.toString());
    }

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const uploadedFiles = await response.json();
      
      toast({
        title: "Files uploaded successfully",
        description: `${uploadedFiles.length} file(s) added to the queue`,
      });

      onUploadComplete();
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    }
  }, [settings, onUploadComplete, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
    },
    multiple: true,
  });

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        isDragActive
          ? 'border-macos-blue bg-blue-50 dark:bg-blue-950/20'
          : 'border-gray-300 bg-gray-50 dark:bg-gray-900/20 hover:border-macos-blue hover:bg-blue-50 dark:hover:bg-blue-950/20'
      }`}
      data-testid="drag-drop-zone"
    >
      <input {...getInputProps()} data-testid="file-input" />
      <div className="space-y-3">
        <CloudUpload className="mx-auto h-12 w-12 text-macos-text-secondary" />
        <div>
          <p className="text-macos-text font-medium">
            {isDragActive ? 'Drop files here' : 'Drop JPG files here'}
          </p>
          <p className="text-sm text-macos-text-secondary">or click to browse</p>
        </div>
        <Button 
          type="button" 
          className="bg-macos-blue hover:bg-macos-blue/90 text-white"
          data-testid="button-choose-files"
        >
          Choose Files
        </Button>
      </div>
    </div>
  );
}
