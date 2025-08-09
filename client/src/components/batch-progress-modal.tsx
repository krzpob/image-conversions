import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Cog } from "lucide-react";
import type { ConvertedFile } from "@shared/schema";

interface BatchProgressModalProps {
  files: ConvertedFile[];
  progress: number;
  onClose: () => void;
}

export function BatchProgressModal({ files, progress, onClose }: BatchProgressModalProps) {
  const completedFiles = files.filter(f => f.status === "completed").length;
  const totalFiles = files.length;
  const isCompleted = completedFiles === totalFiles;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="batch-progress-modal-content">
        <div className="p-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-macos-blue/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Cog className={`h-8 w-8 text-macos-blue ${!isCompleted ? 'animate-spin' : ''}`} />
            </div>
            <h3 className="text-lg font-semibold text-macos-text mb-2">
              {isCompleted ? "Conversion Complete" : "Converting Images"}
            </h3>
            <p className="text-macos-text-secondary mb-6">
              {isCompleted ? "All files have been processed" : "Processing your files..."}
            </p>
            
            <Progress value={progress} className="w-full h-3 mb-4" data-testid="batch-progress-bar" />
            
            <div className="text-sm text-macos-text-secondary mb-6">
              <span data-testid="text-completed-files">{completedFiles}</span> of <span data-testid="text-total-files">{totalFiles}</span> files completed
            </div>

            {isCompleted && (
              <Button
                onClick={onClose}
                className="bg-macos-blue hover:bg-macos-blue/90 text-white"
                data-testid="button-close-batch-progress"
              >
                Close
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
