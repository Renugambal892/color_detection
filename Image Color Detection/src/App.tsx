import { useState } from 'react';
import { Palette, Loader2, History } from 'lucide-react';
import { ImageUpload } from './components/ImageUpload';
import { ColorPalette } from './components/ColorPalette';
import { SavePaletteModal } from './components/SavePaletteModal';
import { PaletteGallery } from './components/PaletteGallery';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Toaster } from './components/ui/sonner';
import { extractColorsFromImage, loadImageFromFile } from './utils/colorDetection';

interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  count: number;
}

export default function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [colors, setColors] = useState<Color[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('detect');

  const handleImageSelect = async (file: File) => {
    try {
      setError(null);
      setIsAnalyzing(true);
      
      // Create preview URL
      const imageUrl = URL.createObjectURL(file);
      setSelectedImage(imageUrl);
      
      // Load and analyze the image
      const imageElement = await loadImageFromFile(file);
      const detectedColors = await extractColorsFromImage(imageElement, 12);
      
      setColors(detectedColors);
    } catch (err) {
      setError('Failed to analyze image. Please try another image.');
      console.error('Error analyzing image:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRemoveImage = () => {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }
    setSelectedImage(null);
    setColors([]);
    setError(null);
  };

  const handleReanalyze = async () => {
    if (!selectedImage) return;
    
    try {
      setError(null);
      setIsAnalyzing(true);
      
      const img = new Image();
      img.onload = async () => {
        const detectedColors = await extractColorsFromImage(img, 12);
        setColors(detectedColors);
        setIsAnalyzing(false);
      };
      img.src = selectedImage;
    } catch (err) {
      setError('Failed to re-analyze image.');
      setIsAnalyzing(false);
    }
  };

  const handleLoadPaletteFromGallery = (loadedColors: Color[]) => {
    setColors(loadedColors);
    setActiveTab('detect');
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
      setSelectedImage(null);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader className="text-center">
            <div className="flex items-center justify-center mb-2">
              <Palette className="h-8 w-8 text-primary mr-3" />
              <CardTitle className="text-3xl">Color Detective</CardTitle>
            </div>
            <p className="text-muted-foreground">
              Extract colors from images, save palettes, and discover color combinations from the community
            </p>
          </CardHeader>
        </Card>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="detect">
              <Palette className="h-4 w-4 mr-2" />
              Color Detection
            </TabsTrigger>
            <TabsTrigger value="gallery">
              <History className="h-4 w-4 mr-2" />
              Palette Gallery
            </TabsTrigger>
          </TabsList>

          <TabsContent value="detect" className="space-y-6">
            {/* Image Upload */}
            <ImageUpload
              onImageSelect={handleImageSelect}
              selectedImage={selectedImage}
              onRemoveImage={handleRemoveImage}
            />

            {/* Analysis Controls */}
            {selectedImage && (
              <div className="flex justify-center space-x-4">
                <Button 
                  onClick={handleReanalyze}
                  disabled={isAnalyzing}
                  variant="outline"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Palette className="h-4 w-4 mr-2" />
                      Re-analyze Colors
                    </>
                  )}
                </Button>
                {colors.length > 0 && (
                  <SavePaletteModal
                    colors={colors}
                    imageUrl={selectedImage}
                    onSaved={() => setActiveTab('gallery')}
                  />
                )}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <Card className="border-destructive">
                <CardContent className="p-4">
                  <p className="text-destructive text-center">{error}</p>
                </CardContent>
              </Card>
            )}

            {/* Loading State */}
            {isAnalyzing && (
              <Card>
                <CardContent className="p-8">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Analyzing image colors...</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Color Palette Results */}
            {colors.length > 0 && !isAnalyzing && (
              <ColorPalette colors={colors} />
            )}

            {/* Instructions */}
            {!selectedImage && !colors.length && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="mb-4">How it works</h3>
                  <div className="grid md:grid-cols-4 gap-4 text-sm">
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        1
                      </div>
                      <h4>Upload Image</h4>
                      <p className="text-muted-foreground">
                        Select or drag & drop any image file (JPG, PNG, GIF, WebP)
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        2
                      </div>
                      <h4>Color Analysis</h4>
                      <p className="text-muted-foreground">
                        Our algorithm extracts the most dominant colors from your image
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        3
                      </div>
                      <h4>Copy & Save</h4>
                      <p className="text-muted-foreground">
                        Get color values in multiple formats and save your favorite palettes
                      </p>
                    </div>
                    <div className="space-y-2">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                        4
                      </div>
                      <h4>Share & Discover</h4>
                      <p className="text-muted-foreground">
                        Browse community palettes and share your creations publicly
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="gallery">
            <PaletteGallery onLoadPalette={handleLoadPaletteFromGallery} />
          </TabsContent>
        </Tabs>
      </div>
      
      <Toaster />
    </div>
  );
}