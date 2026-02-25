import { supabase } from '../lib/supabase';
import { UserActionType } from '../types';

// Helper to decode base64 to ArrayBuffer (native web implementation)
function base64ToArrayBuffer(base64: string) {
  // Fix: Handle if base64 string contains data URI prefix
  const rawBase64 = base64.includes(',') ? base64.split(',')[1] : base64;
  
  const binaryString = window.atob(rawBase64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Helper: Compress Image for Storage (Aggressive optimization for Supabase)
const compressImageForCloud = (base64Str: string, maxWidth = 800, quality = 0.5): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    // Ensure we have a valid src. If input is raw base64 (no header), assume jpeg.
    img.src = base64Str.startsWith('data:') ? base64Str : `data:image/jpeg;base64,${base64Str}`;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Scaling logic
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Returns "data:image/jpeg;base64,..."
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          // Return raw base64 to match expected interface
          resolve(dataUrl.split(',')[1]);
      } else {
          resolve(base64Str.includes(',') ? base64Str.split(',')[1] : base64Str);
      }
    };
    
    img.onerror = () => {
        // Fallback: return original if compression fails
        resolve(base64Str.includes(',') ? base64Str.split(',')[1] : base64Str);
    };
  });
};

interface TrainingLogParams {
  userId: string;
  base64Image: string;
  userContext: {
    skinType?: string;
    style?: string;
    occasion?: string;
    styles?: string[];
  };
  aiResponse: any; // Raw JSON from Gemini (Contains token_usage)
}

/**
 * LOGS THE AI INTERACTION START
 * 1. Uploads the input image to Supabase Storage.
 * 2. Creates a record in `ai_training_logs`.
 * Returns the Log ID so it can be updated later with user actions.
 */
export const logAiInteraction = async ({
  userId,
  base64Image,
  userContext,
  aiResponse
}: TrainingLogParams): Promise<string | null> => {
  // console.log("📝 [Training] Logging Interaction...", aiResponse?.token_usage ? `Tokens: ${aiResponse.token_usage.totalTokens}` : '');

  // REMOVED: The manual process.env check was blocking valid fallback connections.
  // We rely on the 'supabase' client exported from lib/supabase.ts which handles keys correctly.

  try {
    const timestamp = Date.now();
    // Sanitize ID for filename
    const safeUserId = userId === 'anonymous' ? 'anon' : userId.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${safeUserId}/${timestamp}_input.jpg`;

    // 0. Compress Image before upload
    const compressedImageBase64 = await compressImageForCloud(base64Image);

    // 1. Upload Image to Storage Bucket 'ai-inputs'
    const { error: uploadError } = await supabase.storage
      .from('ai-inputs')
      .upload(fileName, base64ToArrayBuffer(compressedImageBase64), {
        contentType: 'image/jpeg',
        upsert: true
      });

    let publicUrl = '';
    if (uploadError) {
      console.error("❌ [Training] Image Upload Error:", uploadError);
      // We continue even if upload fails to at least save the metadata/JSON
    } else {
      const { data } = supabase.storage.from('ai-inputs').getPublicUrl(fileName);
      publicUrl = data.publicUrl;
    }

    // 2. Insert into 'ai_training_logs'
    // The 'ai_response' field is JSONB, so it will store the full structure including token_usage
    const { data: insertData, error: dbError } = await supabase
      .from('ai_training_logs')
      .insert({
        user_id: userId === 'anonymous' ? null : userId,
        input_image_url: publicUrl,
        user_context: userContext,
        ai_response: aiResponse, 
        user_action: 'DISCARDED', // Default initial state
        timestamp: new Date().toISOString()
      })
      .select('id') // Return the ID so we can update it later
      .single();

    if (dbError) {
       console.error("❌ [Training] DB Insert Error:", dbError);
       return null;
    }

    // console.log("✅ [Training] Log saved. ID:", insertData.id);
    return insertData.id;

  } catch (error) {
    console.error("❌ [Training] Unexpected Error:", error);
    return null;
  }
};

/**
 * UPDATES THE USER ACTION (SAVED / SHARED)
 * Call this when the user clicks 'Save' or 'Share' on the result screen.
 */
export const updateTrainingAction = async (logId: string, action: UserActionType) => {
  if (!logId) return;
  
  try {
    const { error } = await supabase
      .from('ai_training_logs')
      .update({ user_action: action })
      .eq('id', logId);

    if (error) {
      console.error("❌ [Training] Update Action Error:", error);
    } else {
      // console.log(`✅ [Training] Action updated to: ${action}`);
    }
  } catch (error) {
    console.error("❌ [Training] Update Error:", error);
  }
};