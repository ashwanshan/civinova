import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

export class StorageService {
  private static supabase: SupabaseClient | null = null;
  private static bucketName = 'civinova-media';
  private static isBucketInitialized = false;

  private static getClient(): SupabaseClient | null {
    if (this.supabase) return this.supabase;

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

    if (!url || !key) {
      return null;
    }

    class DummySocket {}
    this.supabase = createClient(url, key, {
      auth: { persistSession: false },
      realtime: {
        transport: ((globalThis as any).WebSocket || DummySocket) as any,
      },
    });
    return this.supabase;
  }

  static async ensureBucketExists(): Promise<boolean> {
    if (this.isBucketInitialized) return true;
    const client = this.getClient();
    if (!client) return false;

    try {
      const { data: buckets, error: listError } = await client.storage.listBuckets();
      if (listError) {
        console.warn('⚠️ [StorageService] Could not list buckets:', listError.message);
        return false;
      }

      const exists = buckets.some((b) => b.name === this.bucketName);
      if (!exists) {
        const { error: createError } = await client.storage.createBucket(this.bucketName, {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024, // 5MB limit
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        });
        if (createError) {
          console.warn('⚠️ [StorageService] Could not create storage bucket:', createError.message);
          return false;
        }
      }

      this.isBucketInitialized = true;
      return true;
    } catch (err: any) {
      console.warn('⚠️ [StorageService] Bucket initialization error:', err.message);
      return false;
    }
  }

  /**
   * Upload an image buffer or Base64 payload to Supabase Object Storage.
   * Returns the permanent public CDN URL.
   */
  static async uploadImage(
    bufferOrBase64: Buffer | string,
    options: {
      folder?: string;
      fileNamePrefix?: string;
      contentType?: string;
      userId?: string;
    } = {}
  ): Promise<{ url: string; path: string }> {
    const client = this.getClient();
    if (!client) {
      throw new Error('Supabase Storage is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).');
    }

    await this.ensureBucketExists();

    let buffer: Buffer;
    let mimeType = options.contentType || 'image/jpeg';

    if (typeof bufferOrBase64 === 'string') {
      const base64Str = bufferOrBase64.trim();
      const match = base64Str.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1].toLowerCase();
        buffer = Buffer.from(match[2], 'base64');
      } else {
        buffer = Buffer.from(base64Str, 'base64');
      }
    } else {
      buffer = bufferOrBase64;
    }

    // Validate size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (buffer.length > MAX_SIZE) {
      throw new Error('Image size exceeds the 5MB production limit.');
    }

    // Validate MIME type
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
    if (!allowedMimeTypes.includes(normalizedMime)) {
      throw new Error(`Unsupported image type "${mimeType}". Allowed types: JPEG, PNG, WebP.`);
    }

    // Determine extension
    let ext = 'jpg';
    if (normalizedMime === 'image/png') ext = 'png';
    else if (normalizedMime === 'image/webp') ext = 'webp';

    const folder = (options.folder || 'uploads').replace(/[^a-zA-Z0-9-_]/g, '');
    const userPrefix = options.userId ? `${options.userId.replace(/[^a-zA-Z0-9-_]/g, '')}_` : '';
    const namePrefix = options.fileNamePrefix ? `${options.fileNamePrefix.replace(/[^a-zA-Z0-9-_]/g, '')}_` : '';
    const uniqueId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const storagePath = `${folder}/${userPrefix}${namePrefix}${uniqueId}.${ext}`;

    const { data, error } = await client.storage.from(this.bucketName).upload(storagePath, buffer, {
      contentType: normalizedMime,
      upsert: false,
    });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data: publicData } = client.storage.from(this.bucketName).getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      path: data.path,
    };
  }
}
