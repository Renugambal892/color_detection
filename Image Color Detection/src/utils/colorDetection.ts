interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  count: number;
}

export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  }).join("");
}

export function colorDistance(c1: { r: number; g: number; b: number }, c2: { r: number; g: number; b: number }): number {
  return Math.sqrt(
    Math.pow(c1.r - c2.r, 2) +
    Math.pow(c1.g - c2.g, 2) +
    Math.pow(c1.b - c2.b, 2)
  );
}

export function extractColorsFromImage(imageElement: HTMLImageElement, maxColors: number = 8): Promise<Color[]> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      resolve([]);
      return;
    }

    // Set canvas size to match image, but limit max size for performance
    const maxSize = 300;
    const ratio = Math.min(maxSize / imageElement.width, maxSize / imageElement.height);
    canvas.width = imageElement.width * ratio;
    canvas.height = imageElement.height * ratio;

    ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);
    
    // Get image data
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // Sample pixels (every 4th pixel for performance)
    const colorMap = new Map<string, number>();
    const step = 4;
    
    for (let i = 0; i < data.length; i += 4 * step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      
      // Skip transparent pixels
      if (a < 128) continue;
      
      // Quantize colors to reduce similar colors
      const quantizedR = Math.round(r / 32) * 32;
      const quantizedG = Math.round(g / 32) * 32;
      const quantizedB = Math.round(b / 32) * 32;
      
      const key = `${quantizedR}-${quantizedG}-${quantizedB}`;
      colorMap.set(key, (colorMap.get(key) || 0) + 1);
    }
    
    // Convert to array and sort by frequency
    const colors: Color[] = Array.from(colorMap.entries())
      .map(([key, count]) => {
        const [r, g, b] = key.split('-').map(Number);
        return {
          rgb: { r, g, b },
          hex: rgbToHex(r, g, b),
          count
        };
      })
      .sort((a, b) => b.count - a.count);
    
    // Filter out very similar colors and limit to maxColors
    const filteredColors: Color[] = [];
    const minDistance = 50;
    
    for (const color of colors) {
      if (filteredColors.length >= maxColors) break;
      
      const isSimilar = filteredColors.some(existing => 
        colorDistance(color.rgb, existing.rgb) < minDistance
      );
      
      if (!isSimilar) {
        filteredColors.push(color);
      }
    }
    
    resolve(filteredColors);
  });
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    
    img.src = url;
  });
}