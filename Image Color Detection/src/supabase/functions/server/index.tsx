import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import * as kv from './kv_store.tsx'

const app = new Hono()

// Middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

app.use('*', logger(console.log))

// Types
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

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Save a color palette
app.post('/make-server-5aed8f16/palettes', async (c) => {
  try {
    const body = await c.req.json();
    const { name, colors, imageUrl, isPublic = false, userId } = body;

    if (!name || !colors || !Array.isArray(colors)) {
      return c.json({ error: 'Missing required fields: name and colors' }, 400);
    }

    const paletteId = generateId();
    const palette: ColorPalette = {
      id: paletteId,
      name,
      colors,
      imageUrl,
      createdAt: new Date().toISOString(),
      isPublic,
      userId
    };

    await kv.set(`palette:${paletteId}`, palette);
    
    // Also store in user's palette list if userId provided
    if (userId) {
      const userPalettes = await kv.get(`user:${userId}:palettes`) || [];
      userPalettes.push(paletteId);
      await kv.set(`user:${userId}:palettes`, userPalettes);
    }

    // Add to public palettes list if public
    if (isPublic) {
      const publicPalettes = await kv.get('public:palettes') || [];
      publicPalettes.unshift(paletteId); // Add to beginning
      // Keep only last 100 public palettes
      if (publicPalettes.length > 100) {
        publicPalettes.splice(100);
      }
      await kv.set('public:palettes', publicPalettes);
    }

    return c.json({ success: true, palette });
  } catch (error) {
    console.log('Error saving palette:', error);
    return c.json({ error: 'Failed to save palette' }, 500);
  }
});

// Get a specific palette by ID
app.get('/make-server-5aed8f16/palettes/:id', async (c) => {
  try {
    const paletteId = c.req.param('id');
    const palette = await kv.get(`palette:${paletteId}`);
    
    if (!palette) {
      return c.json({ error: 'Palette not found' }, 404);
    }

    return c.json({ palette });
  } catch (error) {
    console.log('Error fetching palette:', error);
    return c.json({ error: 'Failed to fetch palette' }, 500);
  }
});

// Get user's palettes
app.get('/make-server-5aed8f16/users/:userId/palettes', async (c) => {
  try {
    const userId = c.req.param('userId');
    const paletteIds = await kv.get(`user:${userId}:palettes`) || [];
    
    const palettes = [];
    for (const id of paletteIds) {
      const palette = await kv.get(`palette:${id}`);
      if (palette) {
        palettes.push(palette);
      }
    }

    return c.json({ palettes: palettes.reverse() }); // Most recent first
  } catch (error) {
    console.log('Error fetching user palettes:', error);
    return c.json({ error: 'Failed to fetch user palettes' }, 500);
  }
});

// Get public palettes
app.get('/make-server-5aed8f16/palettes', async (c) => {
  try {
    const limit = parseInt(c.req.query('limit') || '20');
    const publicPaletteIds = await kv.get('public:palettes') || [];
    
    const palettes = [];
    for (let i = 0; i < Math.min(limit, publicPaletteIds.length); i++) {
      const palette = await kv.get(`palette:${publicPaletteIds[i]}`);
      if (palette && palette.isPublic) {
        palettes.push(palette);
      }
    }

    return c.json({ palettes });
  } catch (error) {
    console.log('Error fetching public palettes:', error);
    return c.json({ error: 'Failed to fetch public palettes' }, 500);
  }
});

// Delete a palette
app.delete('/make-server-5aed8f16/palettes/:id', async (c) => {
  try {
    const paletteId = c.req.param('id');
    const palette = await kv.get(`palette:${paletteId}`);
    
    if (!palette) {
      return c.json({ error: 'Palette not found' }, 404);
    }

    // Remove from palette storage
    await kv.del(`palette:${paletteId}`);
    
    // Remove from user's palette list
    if (palette.userId) {
      const userPalettes = await kv.get(`user:${palette.userId}:palettes`) || [];
      const updatedPalettes = userPalettes.filter((id: string) => id !== paletteId);
      await kv.set(`user:${palette.userId}:palettes`, updatedPalettes);
    }

    // Remove from public palettes if it was public
    if (palette.isPublic) {
      const publicPalettes = await kv.get('public:palettes') || [];
      const updatedPublicPalettes = publicPalettes.filter((id: string) => id !== paletteId);
      await kv.set('public:palettes', updatedPublicPalettes);
    }

    return c.json({ success: true });
  } catch (error) {
    console.log('Error deleting palette:', error);
    return c.json({ error: 'Failed to delete palette' }, 500);
  }
});

// Health check
app.get('/make-server-5aed8f16/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

Deno.serve(app.fetch)