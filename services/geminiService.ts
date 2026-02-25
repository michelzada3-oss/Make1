import { GoogleGenAI, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { UserProfile, GeminiResponse, StructuralAnalysis } from '../types';
import { getStyleDetails, STYLE_MENU } from '../data/styles_menu';
import { translations, TranslationKey } from '../i18n/translations';

// --- CONSTANTS ---
const NO_WING_NEGATIVES = "(winged eyeliner:1.5), (cat eye:1.5), (extended liner:1.5), (sharp flick:1.5), ";

// UPDATED: Base boosters focus on QUALITY, not INTENSITY
const BASE_QUALITY_BOOSTERS = `
  (professional makeup application:1.5), 
  (subsurface scattering:1.3),
  (clean eyeshadow boundaries:1.5),      
  (seamless gradient blending:1.4),      
  (symmetrical eye makeup:1.4),
  (seamless foundation blending:1.4)
`;

// NEW: Boosters specifically for HEAVY/GLAM looks
const HIGH_PIGMENT_BOOSTERS = `
  (high pigment payoff:1.6),
  (clearly visible cosmetic texture:1.5),
  (pigment blends into skin pores:1.4),
  (precise pigment placement:1.5),
  (eyeliner hugging the lash line:1.5),
  (rich color saturation:1.5)
`;

// NEW: Boosters specifically for SUBTLE/NATURAL looks
const SUBTLE_REALISM_BOOSTERS = `
  (sheer cosmetic application:1.5),
  (translucent pigment:1.4),
  (skin texture strictly visible through makeup:1.6),
  (tinted moisturizer finish:1.4),
  (delicate enhancement:1.5),
  (imperceptible blending:1.5),
  (soft focus definition:1.4),
  (natural lash definition:1.4)
`;

// "Messy" negatives - these clean up the look but kill Smokey/Grunge styles
const MAKEUP_MESS_NEGATIVES = `
  (messy makeup:1.7), (smudged eyeshadow:1.6), (bleeding pigment:1.6), 
  (raccoon eyes effect:1.6), (blurred eyeliner lines:1.6), (shaky lines:1.5),
  (uneven blending:1.5), (patchy eyeshadow:1.5), (pigment migrating down face:1.5)
`;

// NEW: Enhanced Brow Protocol - Focus on GAPS and IMPERFECTION
const BROW_REALISM = `
  (individual brow hairs:1.8), 
  (distinct hair strands:1.8),
  (hyper-detailed keratin texture:1.7), 
  (natural spacing between hairs:1.6), 
  (visible skin through brows:1.5),
  (random hair growth direction:1.5), 
  (wispy brow edges:1.5),
  (fluffy soap brow effect:1.4)
`;

const ANTI_BLOCK_BROWS = `
  (blocky eyebrows:2.5), (sharpie marker brows:2.5), (solid fill eyebrows:2.5), 
  (flat eyebrow color:2.5), (cartoon brows:2.0), (pasted eyebrows:2.0), 
  (stencil eyebrows:2.0), (hard geometric brow edges:2.0),
  (perfectly outlined brows:2.0), (tattooed eyebrows:2.0), (microblading stencil:2.0),
  (dense powder brows:2.0)
`;

// NEW: Face Structure Protocol - Ensures makeup sits on the correct anatomy
const FACE_STRUCTURE = `
  (high cheekbones:1.4), 
  (lifted facial features:1.4), 
  (defined jawline:1.3),
  (sculpted face:1.3)
`;

// NEW: Protocol specifically for BAD PHOTOS (Low light, blur, bad angles)
const SELFIE_RESCUE_KIT = `
  (image restoration:1.6), (upscale:1.5), (denoise:1.5), (sharpen details:1.5),
  (correct selfie lens distortion:1.4), (fix wide angle distortion:1.4),
  (studio lighting correction:1.4), (remove shadows from face:1.3),
  (balanced exposure:1.4), (clear facial features:1.5),
  (anatomically correct makeup projection:1.6), (3D depth aware application:1.5)
`;

const BAD_QUALITY_NEGATIVES = `
  (blur:1.6), (motion blur:1.6), (out of focus:1.6), (jpeg artifacts:1.6),
  (compression artifacts:1.6), (noise:1.5), (grain:1.5), (low resolution:1.6),
  (pixelated:1.5), (bad lighting:1.5), (underexposed:1.5), (overexposed:1.5),
  (shadows on eyes:1.4), (distorted face:1.5), (fish eye effect:1.3)
`;

const EYE_QUALITY = `(intricate iris detail:1.4), (sharp pupils:1.4), (separated lashes:1.4), (white sclera:1.4), (distinct eyeliner line on skin:1.5)`;
// UPDATED: Added specific negatives to prevent liner looking like lashes
const ANTI_CLUMP = `(clumpy mascara:1.8), (solid block lashes:1.8), (spidery lashes:1.7), (solid black block at lash line:1.8), (eyeliner fused with lashes:1.7), (thick hairy eyeliner:1.7)`;

const COLOR_FIDELITY_BOOSTERS = `
  (accurate color reproduction:1.5), (true to hex color:1.5), 
  (no color shifting:1.4), (no desaturation:1.4)
`;

// NEW: Protocol for Skin Realism (Visible Correction vs Visible Art)
const SKIN_LAYER_PROTOCOL = `
  **SKIN PHYSICS & VISIBILITY LAYERS:**
  
  1. **BASE & COMPLEXION:**
     - **Goal:** Flawless cosmetic finish that MATCHES ORIGINAL SKIN TONE.
     - **Visuals:** Foundation must match the neck and body color exactly.
     - **Texture:** Retain pore visibility. Do not smooth into plastic.
  
  2. **SCULPTING & COLOR:**
     - **Blush Placement:** APPLY HIGH on the cheekbones. Blend upwards.
     - **Contour:** Softly sculpt UNDER the cheekbones.
     - **Visibility:** Pigments (Blush/Bronzer) must be CLEARLY VISIBLE against the skin tone.
  
  3. **SCOPE RESTRICTION (CRITICAL):**
     - **FACE ONLY:** Apply makeup ONLY to the face area.
     - **BODY PROTECTION:** DO NOT apply makeup to the neck, chest, or shoulders.
     - **TONE LOCK:** The body skin tone must remain EXACTLY identical to the original image.
`;

// NEW: Identity Protection Protocol to stop Hair/Skin changes
const IDENTITY_PROTECTION_PROTOCOL = `
  **⚠️ IDENTITY PRESERVATION LOCK (HIGHEST PRIORITY) ⚠️**
  1. **HAIR LOCK:** DO NOT CHANGE HAIR COLOR. DO NOT CHANGE HAIRSTYLE. DO NOT ADD OR REMOVE HAIR. The hair pixels must remain virtually identical to the source.
  2. **SKIN TONE LOCK:** DO NOT LIGHTEN OR DARKEN THE NATURAL MELANIN. The foundation must look transparent/matched. DO NOT ADD FAKE TAN.
  3. **FEATURE LOCK:** Preserve exact nose shape, eye shape, and lip shape. Only enhance with makeup, do not morph features.
`;

// NEW: Special Identity Protocol for Matte/Correction Looks
// This explicitly ALLOWS changing the skin texture (to remove oil) while locking structure.
const MATTE_STRUCTURE_LOCK = `
  **⚠️ STRUCTURE LOCK & TEXTURE OVERRIDE ⚠️**
  1. **STRUCTURE:** Preserve exact nose shape, eye shape, lip shape, and jawline. DO NOT MORPH FEATURES.
  2. **HAIR:** Preserve hair color and style.
  3. **SKIN SURFACE:** **OVERRIDE source skin texture.** The source image has oil/shine that MUST BE REMOVED.
     - Replace shiny pixels with matte, powdered skin pixels.
     - Keep the original skin color/melanin, but change the finish to 100% matte.
`;

// --- NEW: MATTE VS GLOW PROTOCOLS ---
// UPDATED: Aggressively increased weights to kill shine for matte looks as requested
// Added photography terms like "polarizing filter" which cuts glare
const MATTE_SKIN_BOOSTERS = `
  (matte skin:3.0), (no shine:3.0), (powdered skin:2.8), (velvet finish:2.8),
  (dry skin texture:2.5), (absorbent powder:2.5), (anti-shine:3.0),
  (soft diffuse lighting:2.5), (no specular highlights:3.0), (flat lighting on skin:2.0),
  (retouched skin:2.0), (airbrushed finish:2.0), (full coverage matte foundation:2.5),
  (polarizing filter:2.0), (studio matte lighting:2.0), (blotting paper effect:2.5)
`;

const ANTI_SHINE_NEGATIVES = `
  (shiny skin:3.5), (oily skin:3.5), (sweat:3.5), (specular highlights:3.5),
  (reflection:3.5), (glossy skin:3.5), (wet skin:3.5), (flash photography:3.0),
  (harsh light:3.0), (greasy:3.5), (dewy:3.5), (moist:3.5), (highlight:3.0),
  (reflected light:3.0), (plastic skin:1.5), (sebum:3.5), (glare:3.5)
`;

// --- INITIALIZATION ---
// Use single client with the mandated environment variable
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- LANCZOS3 UPSCALE IMPLEMENTATION ---
// High-fidelity resampling algorithm replacing Neural Networks for sharpness

const lanczosKernel = (x: number): number => {
  if (x === 0) return 1;
  if (x > 3 || x < -3) return 0;
  const xPi = x * Math.PI;
  return (Math.sin(xPi) / xPi) * (Math.sin(xPi / 3) / (xPi / 3));
};

// EXPORTED for UI usage (Download High-Res)
// ADDED: addWatermark boolean param
export async function applyLanczos3(base64Image: string, scale: number = 2, addWatermark: boolean = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Image;
    img.onload = () => {
      try {
        const srcW = img.width;
        const srcH = img.height;
        const destW = Math.round(srcW * scale);
        const destH = Math.round(srcH * scale);

        const canvas = document.createElement('canvas');
        canvas.width = destW;
        canvas.height = destH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Canvas context null");

        // 1. Draw source to get data
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = srcW;
        tempCanvas.height = srcH;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) throw new Error("Temp Canvas context null");
        
        tempCtx.drawImage(img, 0, 0);
        const srcData = tempCtx.getImageData(0, 0, srcW, srcH).data;
        
        // 2. Create destination buffer
        const destImageData = ctx.createImageData(destW, destH);
        const destData = destImageData.data;

        const ratio = srcW / destW;
        const rc = ratio; // Scale factor inverted

        // OPTIMIZED IMPLEMENTATION: Direct mapping
        for (let y = 0; y < destH; y++) {
          for (let x = 0; x < destW; x++) {
            
            // Map dest coord to source coord
            const centerSrcX = (x + 0.5) * rc - 0.5;
            const centerSrcY = (y + 0.5) * rc - 0.5;

            // Range of the kernel in source coordinates
            const xStart = Math.floor(centerSrcX - 3);
            const xEnd = Math.ceil(centerSrcX + 3);
            const yStart = Math.floor(centerSrcY - 3);
            const yEnd = Math.ceil(centerSrcY + 3);

            let r = 0, g = 0, b = 0, a = 0;
            let weightSum = 0;

            for (let j = yStart; j < yEnd; j++) {
              if (j < 0 || j >= srcH) continue;
              const wy = lanczosKernel(centerSrcY - j);
              
              for (let i = xStart; i < xEnd; i++) {
                if (i < 0 || i >= srcW) continue;
                const wx = lanczosKernel(centerSrcX - i);
                
                const weight = wx * wy;
                if (weight === 0) continue;

                const srcIdx = (j * srcW + i) * 4;
                r += srcData[srcIdx] * weight;
                g += srcData[srcIdx + 1] * weight;
                b += srcData[srcIdx + 2] * weight;
                a += srcData[srcIdx + 3] * weight;
                weightSum += weight;
              }
            }

            const destIdx = (y * destW + x) * 4;
            destData[destIdx] = r / weightSum;
            destData[destIdx + 1] = g / weightSum;
            destData[destIdx + 2] = b / weightSum;
            destData[destIdx + 3] = a / weightSum;
          }
        }

        ctx.putImageData(destImageData, 0, 0);

        // 3. APPLY WATERMARK IF REQUESTED
        if (addWatermark) {
            ctx.save();
            const text = "MakeMatch AI";
            // Dynamic font size relative to image width
            const fontSize = Math.max(20, Math.floor(destW * 0.035));
            
            // Text Styles
            ctx.font = `bold ${fontSize}px "Bodoni Moda", serif`;
            ctx.textAlign = "left"; // Aligned to Left
            ctx.textBaseline = "middle"; // Vertically centered
            
            // Shadow for contrast
            ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
            ctx.shadowBlur = 4;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 2;
            
            // Fill
            ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
            
            // Draw
            // Position: Left side (~5% padding), Middle height (~50% down)
            const paddingX = Math.floor(destW * 0.05);
            const positionY = Math.floor(destH * 0.50);
            
            ctx.fillText(text, paddingX, positionY);
            
            ctx.restore();
        }

        console.log("✅ Lanczos3 Upscale Complete");
        resolve(canvas.toDataURL('image/png')); 

      } catch (e) {
        console.error("Lanczos error:", e);
        // Fallback to basic canvas resize if math fails (or memory issue)
        resolve(base64Image); 
      }
    };
    img.onerror = () => resolve(base64Image);
  });
}

// --- HELPER: ASPECT RATIO CALCULATION ---
const getBestAspectRatio = async (base64Data: string): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const width = img.width;
            const height = img.height;
            const ratio = width / height;
            
            const supported = [
                { str: "1:1", val: 1.0 },
                { str: "3:4", val: 0.75 },
                { str: "4:3", val: 1.333 },
                { str: "9:16", val: 0.5625 },
                { str: "16:9", val: 1.777 }
            ];

            const best = supported.reduce((prev, curr) => 
                Math.abs(curr.val - ratio) < Math.abs(prev.val - ratio) ? curr : prev
            );

            console.log(`📐 Image Ratio: ${ratio.toFixed(2)} (${width}x${height}) -> Selected: ${best.str}`);
            resolve(best.str);
        };
        img.onerror = () => resolve("1:1"); 
        img.src = base64Data; 
    });
};

// --- HELPER: FILE PROCESSING ---
export const processImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// --- HELPER: RECIPE SANITIZER ---
function sanitizeRecipe(description: string, intensity: string = ""): string {
  if (!description) return "Natural makeup look";
  let cleanText = description;
  
  // 1. Alert State
  cleanText = cleanText.replace(/serene|dreamy|sleeping|closed|fechado|suave|relax/gi, "alert");
  
  // 2. Eye Shape Logic
  if (description.match(/siren|foxy|gatinho|graphic|gráfico|winged|cat eye|fox/i)) {
      cleanText = cleanText.replace(/eyeshadow|sombra|shading|esfumado|smokey|blend/gi, "clean skin");
      cleanText += ", sharp graphic lines, sharp inner corner point, eyelid skin visible, negative space makeup.";
  }

  // 3. CRITICAL: Sunkissed Logic Update
  // Remove words that trigger "tanning" or global color change. 
  // Map "sunkissed" to specific blush placement only.
  cleanText = cleanText.replace(/sunkissed skin|pele bronzeada|sunkissed/gi, "warm peach blush on cheeks and nose");
  cleanText = cleanText.replace(/bronze skin|tanned skin|bronzeado/gi, "warm contour");
  cleanText = cleanText.replace(/tan|tanning|bronze/gi, "warm pigment"); // Replace 'tan' with 'pigment' to avoid skin darkening
  cleanText = cleanText.replace(/darker skin|more melanin/gi, "warm tint");

  return cleanText;
}

// --- HELPER: TOOL PROMPT BUILDER ---
function buildToolPrompt(structure: StructuralAnalysis | undefined): { positive: string, negative: string } {
    let positive = "";
    let negative = "";

    if (!structure) return { positive, negative };

    // 1. LASH LINE TOOLS - MODIFIED TO PREVENT LASH FUSION
    if (structure.lash_line === 'WINGED_GEL') {
        positive += `(use fine-point calligraphy pen:1.7), (liquid jet black ink:1.6), (hard-edge definition:1.6), (sharp inner corner point:1.6), (liner drawn ON TOP of eyelid skin:1.5), `;
        negative += `(smudged liner:1.5), (blurred edges:1.5), (soft pencil:1.5), `;
    } else if (structure.lash_line === 'SHARP_INK_LIQUID' || structure.lash_line === 'SHARP_LIQUID_INK') {
        positive += `(ultra-thin gel-liquid eyeliner:1.7), (distinct ink layer:1.6), (seamlessly tapered wing:1.6), (matte-satin finish:1.5), (sharp internal corner flick:1.6), (crisp separation from lashes:1.5), `;
        negative += `(thick marker lines:1.7), (floating eyeliner:1.7), (plastic texture:1.6), (jagged edges:1.5), (liner mixed with lashes:1.8), `;
    } else if (structure.lash_line === 'SOFT_PENCIL_SMUDGED' || structure.lash_line === 'SOFT_SMUDGED_PENCIL') {
        positive += `(soft charcoal pencil:1.4), (diffused edges:1.3), (liner stops at outer corner:1.5), `;
        negative += `(hard lines:1.5), (liquid liner:1.5), ${NO_WING_NEGATIVES}`;
    } else if (structure.lash_line === 'INVISIBLE') {
        positive += `(tightlining only:1.5), (no visible liner on lid:1.6), `;
        negative += `(visible eyeliner:2.0), ${NO_WING_NEGATIVES}`;
    }

    // 2. LID ZONE MATERIALS
    if (structure.lid_zone === 'CLEAN_SKIN' || structure.lid_zone === 'CLEAN_SKIN_OR_SHIMMER') {
        positive += `(negative space on center lid:1.7), (bare skin visible on eyelid:1.6), (subtle skin shimmer:1.2), (soft sculpting powder:1.3), (softly sculpted cheekbones:1.5), (natural dimensional skin:1.4), (delicate warm shading:1.3), `;
        negative += `(eyeshadow covering lid:2.0), (smokey eye:2.0), (dark lid:2.0), (panda eyes:2.0), (harsh contour lines:1.5), (flat face:1.5), `;
    } else if (structure.lid_zone === 'HEAVY_SMOKEY') {
        positive += `(dense matte pigment pack:1.4), (full coverage eyeshadow:1.4), `;
    } else if (structure.lid_zone === 'LIGHT_SHIMMER') {
        positive += `(sheer satin wash:1.4), (translucent shimmer:1.3), `;
    } else if (structure.lid_zone === 'GLITTER_PACKED') {
        positive += `(pressed glitter particles:1.6), (metallic foil:1.5), `;
    }

    // 3. GEOMETRY
    if (structure.geometry === 'HORIZONTAL_ELONGATED' || structure.geometry === 'LIFTED_CAT') {
        positive += `(horizontal stretching:1.6), (lifted outer corner:1.5), `;
        negative += `(rounded eyes:1.5), (droopy eyes:1.5), `;
    } else if (structure.geometry === 'ROUNDED_VERTICAL' || structure.geometry === 'ROUNDED_VERTICAL_NATURAL') {
        positive += `(rounded doll eye:1.5), (vertical aperture:1.4), `;
        negative += `(elongated eyes:1.5), (cat eye shape:1.5), `;
    }

    return { positive, negative };
}

// --- HELPER: EYE STATE ---
async function getEyeStatePrompt(base64Img: string, mimeType: string) {
  return { 
      isClosed: false,
      prompt: `
        **⚠️ CRITICAL ANATOMY LOCK: EYES MUST REMAIN OPEN ⚠️**
        - THE SUBJECT'S EYES ARE WIDE OPEN IN THE SOURCE IMAGE.
        - **YOU MUST RENDER VISIBLE IRISES AND PUPILS.**
        - **DO NOT CLOSE THE EYELIDS.**
        - **GAZE LOCK:** Maintain exact pupil position looking at the camera.
        - **LASHES:** Lashes must curl UPWARDS, not downwards.
      `, 
      negative: `
        (closed eyes:3.0), (shut eyes:3.0), (sleeping:3.0), (looking down:2.5), 
        (blinking:3.0), (squinting:2.5), (droopy eyelids:2.5), (eyelashes on cheek:2.5), 
        (no eyes:3.0), (blindfold:3.0), (meditating:2.0)
      ` 
  };
}

// --- FACE SHAPE IDENTIFICATION ---
export const identifyFaceShape = async (base64Data: string, mimeType: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: "Analyze the face shape of the person in the image. Return ONLY one of the following strings: 'Oval', 'Round', 'Square', 'Heart', 'Long', 'Diamond'. If unsure, return 'Oval'." }
        ]
      },
      config: {
        temperature: 0,
      }
    });

    return response.text?.trim() || "Oval";
  } catch (error) {
    console.error("Face shape detection failed:", error);
    return "Oval"; 
  }
};

// --- ANALYZE LOOK (PERSONAL) ---
export const analyzeLook = async (
  base64Data: string,
  mimeType: string,
  profile: UserProfile,
  context: string,
  lang: string = 'pt',
  referenceFace?: string | null
): Promise<GeminiResponse> => {
  
  const styleList = profile.styles || [profile.style || 'Elegant'];
  
  // Map lang code to full name for the prompt to ensure correct output language
  const langMap: Record<string, string> = {
      'pt': 'Portuguese (Brazil)',
      'en': 'English',
      'es': 'Spanish'
  };
  const langName = langMap[lang] || 'Portuguese (Brazil)';

  // Helper to translate keys for AI Context using English if possible
  const t_ai = (key: string): string => {
      // @ts-ignore
      const en = translations['en'][key as TranslationKey];
      if (en) return en;
      // @ts-ignore
      const localized = translations[lang as 'pt'|'en'|'es']?.[key as TranslationKey];
      return localized || key;
  };

  // --- LOGIC FOR AI DIRECTOR ---
  // If 'Style_AI_Director' is selected, we inject ALL available styles into the prompt context
  // so the AI has the full "repertoire" to choose from.
  let idsToProcess = styleList;
  if (styleList.includes('Style_AI_Director')) {
      // Flatten all style IDs from the menu to give AI full access
      idsToProcess = STYLE_MENU.flatMap(cat => cat.options.map(opt => opt.id));
  }

  const styleMenu = idsToProcess.map(id => {
      const details = getStyleDetails(id);
      const labelText = t_ai(details.label);
      const descText = t_ai(details.description);
      const fullContext = `${descText}. TECHNICAL INSTRUCTION: ${details.ai_context}`;
      return `- Style Option: "${labelText}" (Internal ID: ${id}) | Rules: ${fullContext}`;
  }).join('\n');

  const userContext = `
    User Profile:
    - Skin Type: ${profile.skinType || 'Unknown'}
    - Skill Level: ${profile.skillLevel || 'Beginner'}
    - Face Shape: ${profile.faceShape || 'Oval'}
    - Occasion/Context: ${context}
  `;

  const systemInstruction = `
    You are the user's best friend who happens to be a world-class Celebrity Makeup Artist.
    
    **YOUR PERSONA:**
    - **Tone:** Warm, enthusiastic, but EFFICIENT. You give professional advice quickly. Use emojis (✨, 💄) moderately.
    - **Relationship:** Best friend vibe, but you value their time. "Short and sweet".
    - **Goal:** Make the user feel confident and beautiful without overwhelming them with text.

    **STRICT OUTPUT RULES (ZERO TOLERANCE):**
    1. **LANGUAGE:** You MUST write the entire response in **${langName}**.
    2. **NO ROBOT TALK:** Never mention Internal IDs like 'Skin_Glass'. Describe the effect naturally.
    3. **NO HEX CODES IN TEXT:** Do NOT write hex codes (e.g., #FF0000) in the 'reasoning' or 'step_by_step' text. Use descriptive names.
    4. **HUMAN REASONING:**
       - Keep it personal but brief (max 2 sentences). Explain *why* the look fits the occasion.
    5. **CONCISENESS (CRITICAL):**
       - **Tutorial Steps:** Must be BITE-SIZED. 
       - **Format:** Use bullet points or emojis to separate actions. 
       - **Limit:** Max 3-4 short sentences per section. 
       - **Focus:** Action verbs (Apply, Blend, Define). Cut the fluff.
       - *Bad:* "First, you should take a primer and apply it all over your face to ensure..."
       - *Good:* "✨ Apply hydrating primer. Blend foundation from the center out. Conceal only where needed."

    **TASK:**
    1. Analyze the input image (face or outfit) and the 'Occasion'.
    2. Choose 1-3 styles from the Repertoire below to blend.
    3. Generate a cohesive, beautiful look.
    
    USER STYLE REPERTOIRE (Blend these concepts, but don't say their IDs):
    ${styleMenu}
    
    Return the response in JSON format matching the schema provided.
  `;

  const prompt = `
    Act as my makeup artist best friend.
    Analyze this image and my context: '${context}'.
    Create a look for me speaking in ${langName}.
    Keep the tutorial steps short and actionable.
    
    ${userContext}
  `;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      look_name: { type: Type.STRING, description: "A creative, magazine-style name for the look. In target language." },
      selected_style_ids: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "Internal use only."
      },
      reasoning: { type: Type.STRING, description: "A warm, personal note (max 2 sentences). Friendly tone." },
      dynamic_makeup_description_from_analysis: { type: Type.STRING, description: "Detailed visual description for image generation." },
      creative_image_prompt: { type: Type.STRING },
      products_to_avoid: { type: Type.STRING, description: "Friendly advice on what to skip (short)." },
      avoid_list: { type: Type.ARRAY, items: { type: Type.STRING } },
      youtube_search_term: { type: Type.STRING },
      ui_color_swatches: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING, description: "Short description of the palette." },
          eyes_hex: { type: Type.STRING },
          lips_hex: { type: Type.STRING },
          cheeks_hex: { type: Type.STRING },
        },
        required: ["description", "eyes_hex", "lips_hex", "cheeks_hex"]
      },
      tutorial: {
        type: Type.OBJECT,
        properties: {
          face: {
            type: Type.OBJECT,
            properties: {
              technique_name: { type: Type.STRING },
              step_by_step: { type: Type.STRING, description: "Short, punchy instructions (max 3-4 sentences). Use emojis as bullets." },
              products: { type: Type.ARRAY, items: { type: Type.STRING } },
              color_palette: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { hex: {type: Type.STRING}, name: {type: Type.STRING} } } },
            },
            required: ["technique_name", "step_by_step"]
          },
          brows: {
             type: Type.OBJECT,
             properties: {
               technique_name: { type: Type.STRING },
               step_by_step: { type: Type.STRING, description: "Short instructions." },
               color_palette: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { hex: {type: Type.STRING}, name: {type: Type.STRING} } } },
             },
             required: ["technique_name", "step_by_step"]
          },
          eyes: {
             type: Type.OBJECT,
             properties: {
               technique_name: { type: Type.STRING },
               step_by_step: { type: Type.STRING, description: "Short instructions." },
               color_palette: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { hex: {type: Type.STRING}, name: {type: Type.STRING} } } },
             },
             required: ["technique_name", "step_by_step"]
          },
          lips: {
             type: Type.OBJECT,
             properties: {
               technique_name: { type: Type.STRING },
               step_by_step: { type: Type.STRING, description: "Short instructions." },
               color_palette: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { hex: {type: Type.STRING}, name: {type: Type.STRING} } } },
             },
             required: ["technique_name", "step_by_step"]
          },
          hair_suggestion: { type: Type.STRING },
        },
        required: ["face", "brows", "eyes", "lips", "hair_suggestion"]
      },
      shopping_keywords: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            query: { type: Type.STRING },
          }
        }
      },
      editing_guide: {
        type: Type.OBJECT,
        properties: {
          face_bounding_box: { type: Type.ARRAY, items: { type: Type.NUMBER } },
          zoom_point: { type: Type.ARRAY, items: { type: Type.NUMBER } },
        }
      },
      structural_analysis: {
        type: Type.OBJECT,
        properties: {
            lid_zone: { type: Type.STRING, enum: ['CLEAN_SKIN', 'LIGHT_SHIMMER', 'HEAVY_SMOKEY', 'GLITTER_PACKED', 'CLEAN_SKIN_OR_SHIMMER'] },
            lash_line: { type: Type.STRING, enum: ['SHARP_INK_LIQUID', 'SOFT_PENCIL_SMUDGED', 'INVISIBLE', 'WINGED_GEL', 'SHARP_LIQUID_INK', 'SOFT_SMUDGED_PENCIL'] },
            geometry: { type: Type.STRING, enum: ['HORIZONTAL_ELONGATED', 'ROUNDED_VERTICAL', 'NATURAL', 'LIFTED_CAT', 'ROUNDED_VERTICAL_NATURAL'] }
        },
        required: ["lid_zone", "lash_line", "geometry"]
      }
    },
    required: ["look_name", "selected_style_ids", "reasoning", "tutorial", "ui_color_swatches", "structural_analysis"]
  };

  try {
    const parts: any[] = [{ inlineData: { mimeType, data: base64Data } }];
    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: { parts },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });
    
    const text = response.text;
    if (!text) throw new Error("Empty response from AI");

    // FIX: Clean markdown blocks if present (JSON protection)
    const cleanedText = text.replace(/```json|```/g, "").trim();
    const resultJson = JSON.parse(cleanedText);
    
    const sanitizeHex = (color: string) => {
        if (!color) return "#D4AF37"; 
        if (color.startsWith('#')) return color;
        return color; 
    };

    const fixPalette = (palette: any[]) => {
        if (!palette) return [];
        return palette.map(p => {
            if (typeof p === 'string') return { hex: sanitizeHex(p), name: p };
            return { hex: sanitizeHex(p.hex), name: p.name || 'Cor Sugerida' };
        });
    };

    resultJson.ui_color_swatches.eyes_hex = sanitizeHex(resultJson.ui_color_swatches.eyes_hex);
    resultJson.ui_color_swatches.lips_hex = sanitizeHex(resultJson.ui_color_swatches.lips_hex);
    resultJson.ui_color_swatches.cheeks_hex = sanitizeHex(resultJson.ui_color_swatches.cheeks_hex);
    
    resultJson.tutorial.face.color_palette = fixPalette(resultJson.tutorial.face.color_palette);
    resultJson.tutorial.eyes.color_palette = fixPalette(resultJson.tutorial.eyes.color_palette);
    resultJson.tutorial.lips.color_palette = fixPalette(resultJson.tutorial.lips.color_palette);
    resultJson.tutorial.brows.color_palette = fixPalette(resultJson.tutorial.brows.color_palette);

    return resultJson as GeminiResponse;
  } catch (error) {
    console.error("Analyze Look Error:", error);
    throw new Error('errorApiResponse');
  }
};

// --- ANALYZE REFERENCE LOOK (GET THE LOOK) ---
export const analyzeReferenceLook = async (
  base64Data: string,
  mimeType: string,
  lang: string = 'pt'
): Promise<GeminiResponse> => {
  return analyzeLook(base64Data, mimeType, {}, "Reference Analysis - Forensic Mode", lang);
};

// --- GENERATE CREATIVE LOOK (EDIT IMAGE) ---
export const generateCreativeLook = async (
  base64Data: string,
  mimeType: string,
  analysisData: GeminiResponse,
  userId: string = 'anonymous'
): Promise<string> => {
  
  const eyeState = await getEyeStatePrompt(base64Data, mimeType);
  const structuralPrompt = buildToolPrompt(analysisData.structural_analysis);
  const recipe = sanitizeRecipe(analysisData.dynamic_makeup_description_from_analysis);
  const aspectRatio = await getBestAspectRatio(`data:${mimeType};base64,${base64Data}`);

  const recipeLower = recipe.toLowerCase();
  
  // 1. DETECT INTENSITY LEVEL
  // If words like 'natural', 'clean', 'fresh', 'no-makeup' appear, use SUBTLE mode.
  const isSubtle = recipeLower.match(/natural|clean girl|no-makeup|fresh|soft|light|minimal|subtle|suave|leve|sutil/);
  // UPDATED: Expanded matte detection vocabulary including "aveludada", "mat", "pó"
  const isMatte = recipeLower.match(/matte|mat|aveludada|velvet|cloud|powder|pó|old money|sunkissed|clean/);
  
  // DYNAMIC PIGMENT BOOSTER
  const pigmentBooster = isSubtle ? SUBTLE_REALISM_BOOSTERS : HIGH_PIGMENT_BOOSTERS;

  // DYNAMIC NEGATIVE PROMPT LOGIC
  const isMessyStyle = recipeLower.match(/smokey|grunge|mob wife|messy|blur|lived-in/);
  const effectiveCleanupNegatives = isMessyStyle ? "" : MAKEUP_MESS_NEGATIVES;

  // Extra negatives for subtle looks to prevent "clown" effect
  const subtleProtectionNegatives = isSubtle ? 
    "(heavy makeup:2.0), (thick eyeliner:2.0), (opaque lipstick:2.0), (sharp contour:2.0), (drag makeup:2.0), (cakey foundation:2.0)" : 
    "";

  // DYNAMIC SUNKISSED LOGIC (Fixing the W-Shape block AND Skin Darkening issue)
  const isSunkissed = recipeLower.match(/sunkissed|sunburn|terracotta|warm flush/);
  let sunkissedNegatives = "";
  if (isSunkissed) {
      sunkissedNegatives = `(skin darkening:3.0), (tanned skin:3.0), (bronzer over entire face:3.0), (orange skin:3.0), (changing ethnicity:3.0), (foundation darker than neck:3.0), (geometric blush:3.0), (solid stripe on nose:3.0), (clown paint:3.0), (hard edges on cheek:3.0), (W shape symbol:3.0), (opaque paint:3.0)`;
  }

  let skinFinishBoosters = "";
  let skinFinishNegatives = "";
  let textureBoosters = "";
  let skinPrepInstruction = "";
  // Choose which Identity Protocol to use based on the need to remove shine
  let identityProtocol = IDENTITY_PROTECTION_PROTOCOL;

  if (isMatte) {
      // AGGRESSIVE MATTE PROTOCOL
      skinFinishBoosters = MATTE_SKIN_BOOSTERS;
      skinFinishNegatives = ANTI_SHINE_NEGATIVES;
      // Switch to specific protocol that ALLOWS texture replacement for matte
      identityProtocol = MATTE_STRUCTURE_LOCK;
      
      // Instruction to actively remove source shine
      skinPrepInstruction = `
      **SKIN PREP (CRITICAL):**
      - **MATTIFY:** Detect and REMOVE any existing white specular highlights, oiliness, or shine from the source image's forehead, nose, and cheeks.
      - **TEXTURE:** Replace shiny skin areas with a soft, powdery, velvet texture.
      - **FINISH:** The final result must look like the skin was set with translucent powder. No light bounce.
      `;
      // Do NOT add 'healthy glow' or 'specular highlights' to textureBoosters if matte
  } else {
      skinFinishBoosters = `(healthy glow:1.4), (natural highlights:1.3)`;
      skinFinishNegatives = `(dull skin:1.5), (flat lighting:1.5)`;
      
      if (recipeLower.match(/glow|glass|ilumin|dewy|radiant/)) {
          textureBoosters += `(soft specular highlights:1.4), (healthy glow:1.3), `;
      }
  }

  // Glitter/Shimmer is independent of skin finish (e.g. matte skin + glitter eyes)
  if (recipeLower.match(/glitter|brilho|metallic|cintilante/)) {
      textureBoosters += `(shimmering texture:1.4), `;
  }

  // INTENSITY BASELINE - Modified to respect subtlety
  let intensityPrompt = ""; 
  if (isSubtle) {
      intensityPrompt = `(soft focus application:1.3), (sheer layers:1.3)`;
  } else if (analysisData.structural_analysis?.lash_line === 'SHARP_INK_LIQUID' || analysisData.structural_analysis?.lash_line === 'SHARP_LIQUID_INK') {
      intensityPrompt = `(high contrast graphic definition:1.6), (opaque ink:1.5)`;
  } else if (recipe.match(/heavy|intense|glam/i)) {
      intensityPrompt = `(rich opaque coverage:1.6), (heavy makeup:1.3)`;
  } else {
      intensityPrompt = "(visible professional application:1.5)";
  }

  const palette = { 
      lips_hex: analysisData.ui_color_swatches?.lips_hex || "natural", 
      eyes_hex: analysisData.ui_color_swatches?.eyes_hex || "natural",
      cheeks_hex: analysisData.ui_color_swatches?.cheeks_hex || "natural"
  };

  const cheekOpacity = isSunkissed || isSubtle ? "(Sheer Glaze)" : "(Visible Wash)";

  const prompt = `
    ACTION: Apply makeup to the person in the image. preserve exact facial identity.
    
    **INPUT IMAGE HANDLING:**
    - Treat this image as potentially low quality, blurry, or from a bad angle (selfie distortion).
    - **TASK 1: RESTORE.** Prioritize restoring facial clarity, sharpening eyes, and correcting lens distortion before applying makeup.
    - **TASK 2: MAKEUP.** Apply the makeup style onto the *restored* geometry of the face.
    
    **EYELINER SPECIFICATION (MANDATORY):**
    - The eyeliner must be rendered as a **sharp, ink-like drawing on the skin** of the eyelid.
    - It must NOT look like thick eyelashes.
    - **PHYSICS:** It is a distinct black line separate from the eyelash hairs. It sits ON the skin.

    TARGET LOOK: ${analysisData.look_name}.
    RECIPE: ${recipe}
    
    ${skinPrepInstruction}

    PALETTE INSTRUCTIONS:
    - Lips: ${palette.lips_hex} ${isSubtle ? '(Sheer Tint)' : '(High Opacity)'}
    - Eyes: ${palette.eyes_hex} ${isSubtle ? '(Wash)' : '(High Opacity)'}
    - Cheeks: ${palette.cheeks_hex} ${cheekOpacity}

    TECHNICAL APPLICATION:
    ${structuralPrompt.positive}
    ${intensityPrompt}
    ${textureBoosters}
    ${skinFinishBoosters}
    ${FACE_STRUCTURE}
    ${SELFIE_RESCUE_KIT}
    
    ${identityProtocol}

    QUALITY RULES:
    ${EYE_QUALITY}
    ${BROW_REALISM}
    ${BASE_QUALITY_BOOSTERS}
    ${pigmentBooster}
    ${COLOR_FIDELITY_BOOSTERS}
    ${SKIN_LAYER_PROTOCOL}
    (makeup stands out against skin:1.4)
    (photorealistic:1.4), 8k resolution.
    
    CONSTRAINT: Maintain identity, pose, and lighting. Do NOT crop.
  `;
  
  const negativePrompt = `
    (change hair color:3.0), (change hairstyle:3.0), (dye hair:3.0), (different hair:3.0), (wig:3.0),
    (change skin tone:3.0), (different race:3.0), (whitewashing:3.0), (darkened skin:3.0), (tanning bed effect:3.0),
    (change face shape:3.0), (different person:3.0), (plastic surgery:2.5),
    ${eyeState.negative}, ${effectiveCleanupNegatives}, ${subtleProtectionNegatives}, ${ANTI_CLUMP}, ${ANTI_BLOCK_BROWS},
    ${structuralPrompt.negative}, ${skinFinishNegatives}, ${sunkissedNegatives}, ${BAD_QUALITY_NEGATIVES},
    (bad makeup blending:1.5), (mask effect:1.6), (mismatched foundation:1.6), 
    (harsh contour lines:1.6), (visible contour stripe:1.6),
    (straight blush lines:2.5), (sharp diagonal cheek line:2.5), 
    (rectangular blush:2.5), (unblended contour:2.5), (geometric cheek makeup:2.0),
    (blush on lower cheeks:2.0), (dragged down face:2.0), (low contour:2.0),
    (change pose:3.0), (different angle:3.0), (head rotation:3.0),
    (extreme close up:2.0), (macro photography:2.0), (crop:2.0),
    (plastic skin:1.6), (airbrushed:1.6), (doll-like:1.5),
    (drastic skin tone change:2.0), (orange skin:2.0), (excessive tan:2.5),
    (body tan:2.5), (tanned chest:2.5), (makeup on body:2.5), (skin color shift:2.5),
    (bronze skin:2.5), (orange face:2.5),
    cartoon, painting, blur, bad anatomy, messy application
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', 
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: prompt + " \n\nNEGATIVE PROMPTS: " + negativePrompt },
        ],
      },
      config: {
          imageConfig: { aspectRatio: aspectRatio }, 
          temperature: 0.2, 
          safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH }
        ]
      }
    });

    let generatedImageBase64 = null;
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                generatedImageBase64 = part.inlineData.data;
                break;
            }
        }
    }
    
    if (!generatedImageBase64) {
        console.error("Generation failed. Response:", JSON.stringify(response, null, 2));
        throw new Error("No image generated");
    }

    // REMOVED: await applyLanczos3(generatedImage); 
    // This heavy calculation is now moved to the "Download" button to prevent UI freezes/timeouts.
    return `data:image/png;base64,${generatedImageBase64}`;

  } catch (error) {
    console.error("Image Generation Error:", error);
    throw error;
  }
};

// --- GENERATE REFERENCE CLONE (EDIT IMAGE WITH REF) ---
export const generateReferenceClone = async (
  userBase64: string,
  userMime: string,
  refBase64: string,
  refMime: string,
  analysisData: GeminiResponse,
  userId: string = 'anonymous'
): Promise<string> => {
    
    const eyeState = await getEyeStatePrompt(userBase64, userMime);
    const structuralPrompt = buildToolPrompt(analysisData.structural_analysis);
    const aspectRatio = await getBestAspectRatio(`data:${userMime};base64,${userBase64}`);

    const prompt = `
        ACTION: Transfer the makeup style from Image B (Reference) to Image A (User). preserve exact facial identity of Image A.
        
        **INPUT IMAGE HANDLING:**
        - User Image A might be low quality or have selfie distortion.
        - **RESTORE & CORRECT:** Enhance clarity, fix lighting, and correct lens distortion on Image A before applying the makeup style.
        
        LOOK DETAILS:
        Name: ${analysisData.look_name}
        Structural Guide: ${analysisData.structural_analysis ? JSON.stringify(analysisData.structural_analysis) : "Standard Application"}
        
        INSTRUCTIONS:
        1. Copy the exact eyeshadow shape, eyeliner style, and lip finish from Image B.
        2. Apply these to Image A while maintaining User A's identity, HAIR, and skin texture.
        3. Use high pigment payoff to ensure the look is CLEARLY VISIBLE.
        
        ${IDENTITY_PROTECTION_PROTOCOL}

        QUALITY:
        ${EYE_QUALITY}
        ${BROW_REALISM}
        ${BASE_QUALITY_BOOSTERS}
        ${HIGH_PIGMENT_BOOSTERS}
        ${SKIN_LAYER_PROTOCOL}
        ${SELFIE_RESCUE_KIT}
        (intricate iris detail:1.4), (8k resolution:1.5), (photorealistic:1.4), (sharp focus:1.3)
    `;

    const negativePrompt = `
        (change hair color:3.0), (change hairstyle:3.0), (dye hair:3.0), (wig:3.0),
        (change skin tone:3.0), (whitewashing:3.0), (darkened skin:3.0),
        ${eyeState.negative}, ${MAKEUP_MESS_NEGATIVES}, ${ANTI_BLOCK_BROWS}, ${BAD_QUALITY_NEGATIVES},
        (cakey foundation:1.6), (thick makeup base:1.6), (mask effect:1.6),
        (body tan:2.5), (tanned chest:2.5),
        (bronze skin:2.5),
        (change pose:3.0), (morph face:3.0), (cartoon:2.0)
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { mimeType: userMime, data: userBase64 } }, 
                    { inlineData: { mimeType: refMime, data: refBase64 } },   
                    { text: "Image A is User. Image B is Reference. " + prompt + " \nNEGATIVE: " + negativePrompt }
                ]
            },
            config: {
                imageConfig: { aspectRatio: aspectRatio }, 
                temperature: 0.2,
                safetySettings: [
                    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
                    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH }
                ]
            }
        });

        let generatedImageBase64 = null;
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    generatedImageBase64 = part.inlineData.data;
                    break;
                }
            }
        }

        if (!generatedImageBase64) {
            throw new Error("No image generated");
        }

        // REMOVED: await applyLanczos3(generatedImage); 
        // This heavy calculation is now moved to the "Download" button to prevent UI freezes/timeouts.
        return `data:image/png;base64,${generatedImageBase64}`;

    } catch (error) {
        console.error("Reference Clone Error:", error);
        throw error;
    }
}

// --- CHECK IDENTITY MATCH ---
export const checkIdentityMatch = async (
  targetBase64: string,
  targetMime: string,
  refBase64: string,
  refMime: string
): Promise<{ isSamePerson: boolean; isHeadless: boolean }> => {
  try {
    const prompt = `
      Compare Image A (Target) and Image B (Reference).
      1. Analyze Image A. Is there a clear, visible face?
         - If it's a headless outfit shot, or face is heavily obscured/too far, set isHeadless = true.
         - Otherwise, set isHeadless = false.
      2. If Image A has a face, compare identity with Image B.
         - isSamePerson = true if they likely represent the same individual.
         - isSamePerson = false if they are clearly different people.
         - If isHeadless is true, set isSamePerson = false.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: targetMime, data: targetBase64 } },
          { inlineData: { mimeType: refMime, data: refBase64 } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isHeadless: { type: Type.BOOLEAN },
            isSamePerson: { type: Type.BOOLEAN }
          },
          required: ["isHeadless", "isSamePerson"]
        }
      }
    });

    const text = response.text;
    if (!text) return { isSamePerson: true, isHeadless: false };
    
    return JSON.parse(text);
  } catch (error) {
    console.warn("Identity Check Failed:", error);
    // Fail-safe: assume valid image to avoid blocking flow
    return { isSamePerson: true, isHeadless: false };
  }
};