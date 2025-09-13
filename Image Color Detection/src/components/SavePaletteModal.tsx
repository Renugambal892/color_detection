import { useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { toast } from 'sonner@2.0.3';
import { apiService, type Color } from '../utils/apiService';

interface SavePaletteModalProps {
  colors: Color[];
  imageUrl?: string;
  onSaved?: (paletteId: string) => void;
}

export function SavePaletteModal({ colors, imageUrl, onSaved }: SavePaletteModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Please enter a name for your palette');
      return;
    }

    setIsSaving(true);
    try {
      // Generate a simple user ID for demo purposes
      const userId = localStorage.getItem('color-detective-user') || (() => {
        const id = `user_${Date.now()}`;
        localStorage.setItem('color-detective-user', id);
        return id;
      })();

      const palette = await apiService.savePalette({
        name: name.trim(),
        colors,
        imageUrl,
        isPublic,
        userId,
      });

      toast.success('Palette saved successfully!');
      setIsOpen(false);
      setName('');
      setIsPublic(false);
      onSaved?.(palette.id);
    } catch (error) {
      console.error('Error saving palette:', error);
      toast.error('Failed to save palette. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button disabled={colors.length === 0}>
          <Save className="h-4 w-4 mr-2" />
          Save Palette
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Save Color Palette</DialogTitle>
          <DialogDescription>
            Save this color palette to access it later and optionally share it with others.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="palette-name">Palette Name</Label>
            <Input
              id="palette-name"
              placeholder="e.g., Sunset Colors, Ocean Vibes..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSave()}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="make-public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
            <Label htmlFor="make-public" className="text-sm">
              Make this palette public (others can discover it)
            </Label>
          </div>
          
          {/* Preview colors */}
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="flex space-x-1 h-8 rounded overflow-hidden border">
              {colors.map((color, index) => (
                <div
                  key={index}
                  className="flex-1"
                  style={{ backgroundColor: color.hex }}
                  title={color.hex}
                />
              ))}
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !name.trim()}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Palette
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}