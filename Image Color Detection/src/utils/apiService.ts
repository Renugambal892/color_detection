import { projectId, publicAnonKey } from './supabase/info';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-5aed8f16`;

interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  count: number;
}

interface ColorPalette {
  id: string;
  name: string;
  colors: Color[];
  imageUrl?: string;
  createdAt: string;
  isPublic: boolean;
  userId?: string;
}

class ApiService {
  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async savePalette(palette: {
    name: string;
    colors: Color[];
    imageUrl?: string;
    isPublic?: boolean;
    userId?: string;
  }): Promise<ColorPalette> {
    const response = await this.request('/palettes', {
      method: 'POST',
      body: JSON.stringify(palette),
    });
    return response.palette;
  }

  async getPalette(id: string): Promise<ColorPalette> {
    const response = await this.request(`/palettes/${id}`);
    return response.palette;
  }

  async getUserPalettes(userId: string): Promise<ColorPalette[]> {
    const response = await this.request(`/users/${userId}/palettes`);
    return response.palettes;
  }

  async getPublicPalettes(limit: number = 20): Promise<ColorPalette[]> {
    const response = await this.request(`/palettes?limit=${limit}`);
    return response.palettes;
  }

  async deletePalette(id: string): Promise<void> {
    await this.request(`/palettes/${id}`, {
      method: 'DELETE',
    });
  }

  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request('/health');
  }
}

export const apiService = new ApiService();
export type { ColorPalette, Color };