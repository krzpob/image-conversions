import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import type { ConversionSettings } from "@shared/schema";

interface ConversionSettingsProps {
  settings: ConversionSettings;
  onChange: (settings: ConversionSettings) => void;
}

export function ConversionSettings({ settings, onChange }: ConversionSettingsProps) {
  const updateSettings = (updates: Partial<ConversionSettings>) => {
    onChange({ ...settings, ...updates });
  };

  return (
    <div className="space-y-4">
      <h3 className="font-medium text-macos-text">Conversion Settings</h3>
      
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="enable-scaling"
            checked={settings.enableScaling}
            onCheckedChange={(checked) => updateSettings({ enableScaling: !!checked })}
            data-testid="checkbox-enable-scaling"
          />
          <Label htmlFor="enable-scaling" className="text-sm text-macos-text">
            Enable image scaling
          </Label>
        </div>
        
        <div className={`ml-6 space-y-3 transition-opacity ${
          settings.enableScaling ? 'opacity-100' : 'opacity-50'
        }`}>
          <div>
            <Label className="block text-sm text-macos-text-secondary mb-1">
              Longer edge (pixels)
            </Label>
            <Input
              type="number"
              disabled={!settings.enableScaling}
              value={settings.maxDimension || ''}
              onChange={(e) => updateSettings({ 
                maxDimension: e.target.value ? parseInt(e.target.value) : undefined 
              })}
              placeholder="1920"
              min="100"
              max="4000"
              className="w-full"
              data-testid="input-max-dimension"
            />
          </div>
          
          <div>
            <Label className="block text-sm text-macos-text-secondary mb-1">
              Quality (1-100)
            </Label>
            <Slider
              value={[settings.quality]}
              onValueChange={([value]) => updateSettings({ quality: value })}
              max={100}
              min={1}
              step={1}
              className="w-full"
              data-testid="slider-quality"
            />
            <div className="flex justify-between text-xs text-macos-text-secondary mt-1">
              <span>Lower size</span>
              <span data-testid="text-quality-value">{settings.quality}%</span>
              <span>Higher quality</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
