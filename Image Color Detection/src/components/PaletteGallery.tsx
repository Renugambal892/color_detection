import { useState, useEffect } from "react";
import {
  Images,
  Trash2,
  Eye,
  Calendar,
  User,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "./ui/tabs";
import { Badge } from "./ui/badge";
import { toast } from "sonner@2.0.3";
import {
  apiService,
  type ColorPalette,
  type Color,
} from "../utils/apiService";
import { ColorPalette as ColorPaletteComponent } from "./ColorPalette";

interface PaletteGalleryProps {
  onLoadPalette?: (colors: Color[]) => void;
}

export function PaletteGallery({
  onLoadPalette,
}: PaletteGalleryProps) {
  const [userPalettes, setUserPalettes] = useState<
    ColorPalette[]
  >([]);
  const [publicPalettes, setPublicPalettes] = useState<
    ColorPalette[]
  >([]);
  const [selectedPalette, setSelectedPalette] =
    useState<ColorPalette | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const userId = localStorage.getItem("color-detective-user");

  const loadUserPalettes = async () => {
    if (!userId) return;

    try {
      setIsLoading(true);
      const palettes = await apiService.getUserPalettes(userId);
      setUserPalettes(palettes);
    } catch (error) {
      console.error("Error loading user palettes:", error);
      toast.error("Failed to load your palettes");
    } finally {
      setIsLoading(false);
    }
  };

  const loadPublicPalettes = async () => {
    try {
      setIsLoading(true);
      const palettes = await apiService.getPublicPalettes(20);
      setPublicPalettes(palettes);
    } catch (error) {
      console.error("Error loading public palettes:", error);
      toast.error("Failed to load public palettes");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePalette = async (paletteId: string) => {
    if (
      !confirm("Are you sure you want to delete this palette?")
    )
      return;

    try {
      await apiService.deletePalette(paletteId);
      setUserPalettes((prev) =>
        prev.filter((p) => p.id !== paletteId),
      );
      toast.success("Palette deleted successfully");
    } catch (error) {
      console.error("Error deleting palette:", error);
      toast.error("Failed to delete palette");
    }
  };

  const handleLoadPalette = (palette: ColorPalette) => {
    onLoadPalette?.(palette.colors);
    setSelectedPalette(null);
    toast.success(`Loaded "${palette.name}" palette`);
  };

  useEffect(() => {
    loadPublicPalettes();
    if (userId) {
      loadUserPalettes();
    }
  }, [userId]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const PaletteCard = ({
    palette,
    showDelete = false,
  }: {
    palette: ColorPalette;
    showDelete?: boolean;
  }) => (
    <Card className="h-full">
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Color preview */}
          <div className="h-16 rounded overflow-hidden border flex">
            {palette.colors.map((color, index) => (
              <div
                key={index}
                className="flex-1"
                style={{ backgroundColor: color.hex }}
                title={color.hex}
              />
            ))}
          </div>

          {/* Palette info */}
          <div className="space-y-2">
            <div className="flex items-start justify-between">
              <h4 className="line-clamp-2">{palette.name}</h4>
              {palette.isPublic && (
                <Badge variant="secondary" className="ml-2">
                  Public
                </Badge>
              )}
            </div>

            <div className="flex items-center text-sm text-muted-foreground">
              <Calendar className="h-3 w-3 mr-1" />
              {formatDate(palette.createdAt)}
            </div>

            <div className="text-sm text-muted-foreground">
              {palette.colors.length} colors
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => setSelectedPalette(palette)}
            >
              <Eye className="h-3 w-3 mr-1" />
              View
            </Button>
            <Button
              size="sm"
              className="flex-1"
              onClick={() => handleLoadPalette(palette)}
            >
              Load
            </Button>
            {showDelete && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDeletePalette(palette.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (
    userPalettes.length === 0 &&
    publicPalettes.length === 0 &&
    !isLoading
  ) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Images className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3>No Palettes Yet</h3>
          <p className="text-muted-foreground">
            Save your first color palette to see it here, or
            check back later for public palettes from the
            community.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Images className="h-5 w-5 mr-2" />
            Color Palette Gallery
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs
            defaultValue={userId ? "my-palettes" : "public"}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2">
              {userId && (
                <TabsTrigger value="my-palettes">
                  My Palettes ({userPalettes.length})
                </TabsTrigger>
              )}
              <TabsTrigger value="public">
                Public Palettes ({publicPalettes.length})
              </TabsTrigger>
            </TabsList>

            {userId && (
              <TabsContent
                value="my-palettes"
                className="space-y-4"
              >
                {userPalettes.length === 0 ? (
                  <div className="text-center py-8">
                    <User className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">
                      You haven't saved any palettes yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {userPalettes.map((palette) => (
                      <PaletteCard
                        key={palette.id}
                        palette={palette}
                        showDelete={true}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            )}

            <TabsContent value="public" className="space-y-4">
              {publicPalettes.length === 0 ? (
                <div className="text-center py-8">
                  <Images className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">
                    No public palettes available yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {publicPalettes.map((palette) => (
                    <PaletteCard
                      key={palette.id}
                      palette={palette}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Palette Detail Modal */}
      {selectedPalette && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-auto">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{selectedPalette.name}</CardTitle>
                  <p className="text-muted-foreground">
                    Created{" "}
                    {formatDate(selectedPalette.createdAt)}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={() =>
                      handleLoadPalette(selectedPalette)
                    }
                  >
                    Load Palette
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setSelectedPalette(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ColorPaletteComponent
                colors={selectedPalette.colors}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}