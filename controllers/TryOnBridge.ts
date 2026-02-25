
import { getPromptById } from '../data/makeup_database';
import { generateCreativeLook } from '../services/geminiService';
import { GeminiResponse, MatchedIDs } from '../types';

/**
 * BRIDGE FUNCTION: Orchestrates the transition from Analysis to Generation.
 * Converts strict Database IDs into a rich, quality-controlled visual prompt.
 * 
 * @param userSelfieBase64 - Base64 string of the user's selfie
 * @param userSelfieMimeType - Mime type of the selfie
 * @param matchedIds - The IDs detected during the "Get The Look" analysis
 * @param lookName - (Optional) The name of the look
 */
export async function bridgeAnalysisToTryOn(
  userSelfieBase64: string,
  userSelfieMimeType: string,
  matchedIds: MatchedIDs,
  lookName: string = "Sophisticated Editorial Look"
): Promise<string> {
  console.log("🌉 [BRIDGE] Starting Try-On Bridge for IDs:", matchedIds);

  // 1. Database Lookup (Hydration)
  // Retrieve the specific visual prompts for each detected ID.
  const faceDesc = matchedIds.face_id ? getPromptById(matchedIds.face_id) : "";
  const eyesDesc = matchedIds.eyes_id ? getPromptById(matchedIds.eyes_id) : "";
  const lipsDesc = matchedIds.lips_id ? getPromptById(matchedIds.lips_id) : "";
  const browsDesc = matchedIds.brows_id ? getPromptById(matchedIds.brows_id) : "";

  // 2. Construct the V2.1 Master Prompt with Mandatory Quality Rules
  // We combine the specific database descriptions with our Global Quality Rules.
  // This ensures that even if the technique is simple, the rendering is photorealistic.
  const masterMakeupDescription = `
    COMPLEXION & CONTOUR: ${faceDesc}
    
    EYE MAKEUP: ${eyesDesc}. 
    **EYE PHYSICS PROTOCOL (MANDATORY):** 
    1. **Eyeliner:** Must be rendered as a sharp, high-contrast, opaque line (like liquid/gel). Do NOT smudge unless specified. Edges must be crisp.
    2. **Lashes:** Render individual 3D hair strands. Never render lashes as a solid black block. They must have separation, curvature, and tapered tips (mascara texture).
    
    LIP LOOK: ${lipsDesc}. 
    **LIP PHYSICS PROTOCOL (MANDATORY):**
    1. **Texture:** Preserve natural vertical lip sulci (texture lines). Any gloss or color must sit ON TOP of the skin texture, never smoothing it out like plastic.
    2. **Boundary:** The vermilion border must be RAZOR-SHARP. No bleeding, no blurring into skin. High contrast definition between lip pigment and skin tone.
    
    BROW STYLE: ${browsDesc}

    **LIGHTING & STUDIO PROTOCOL (MANDATORY):**
    - Soft, diffuse studio lighting from 45-degree angles to highlight cheekbone structure.
    - No flat lighting. Ensure shadows exist under the chin and nose for depth.
    - Skin texture must be 8K resolution, visible pores, no smoothing.
  `.trim();

  console.log("🎨 [BRIDGE] Generated Master Prompt payload:", masterMakeupDescription);

  // 3. Construct a temporary GeminiResponse object to interface with the existing service
  // We inject our crafted description directly. The service will use this description.
  const mockResponse: GeminiResponse = {
      look_name: lookName,
      reasoning: "Bridge Generated",
      dynamic_makeup_description_from_analysis: masterMakeupDescription,
      matched_ids: matchedIds,
      ui_color_swatches: { description: "", eyes_hex: "", lips_hex: "", cheeks_hex: "" },
      tutorial: {
          face: { technique_name: "", step_by_step: "", products: [], color_palette: [] },
          brows: { technique_name: "", step_by_step: "", products: [], color_palette: [] },
          eyes: { technique_name: "", step_by_step: "", products: [], color_palette: [] },
          lips: { technique_name: "", step_by_step: "", products: [], color_palette: [] },
          hair_suggestion: ""
      },
      products_to_avoid: "",
      shopping_keywords: [],
      editing_guide: { face_bounding_box: [] }
  };

  // 4. Execute Generation using the existing pipeline
  // This reuses the robust generation logic in geminiService including safety settings and styles
  return await generateCreativeLook(userSelfieBase64, userSelfieMimeType, mockResponse);
}