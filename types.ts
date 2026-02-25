export type AppState = 'WELCOME' | 'TERMS_AGREEMENT' | 'ONBOARDING' | 'DASHBOARD' | 'CAPTURE' | 'ANALYZING' | 'RESULTS' | 'SETTINGS' | 'TERMS' | 'BEAUTY_ID_MANAGE' | 'ERROR' | 'HELP_SUPPORT';

export interface UserProfile {
  name?: string; // Google Name
  email?: string; // Google Email
  avatarUrl?: string; // NEW: Social Login Profile Picture (Display only)
  skinType?: 'Dry' | 'Oily' | 'Combination' | 'Normal' | 'Sensitive';
  skillLevel?: 'Beginner' | 'Intermediate' | 'Pro';
  skinUndertone?: 'Warm' | 'Cool' | 'Neutral' | 'Unknown';
  faceShape?: 'Oval' | 'Round' | 'Square' | 'Heart' | 'Long' | 'Diamond' | 'Unknown';
  style?: string; // Legacy/Primary single style
  styles?: string[]; // NEW: Multi-style repertoire
  referenceFace?: string; // Base64 string of the user's reference face (Beauty ID - Analytic)
  useAutoDetection?: boolean; // If true, ignore manual preferences and let AI decide
}

// Forward declaration or move interfaces to allow usage in SavedLook
// Interfaces in TS are hoisted, so using GeminiResponse here is valid even if defined below
export interface SavedLook {
  id: string;
  title: string;
  date: string;
  image: string;
  aspect: string;
  tags?: string[];
  isGenerated?: boolean; // Identifies if the image is an AI generation result
  fullAnalysis?: GeminiResponse; // Stores the complete AI analysis (tutorial, reasoning, etc.)
}

export interface ColorSwatches {
  description: string;
  eyes_hex: string;
  lips_hex: string;
  cheeks_hex: string;
}

export interface PaletteItem {
  hex: string;
  name: string;
}

export interface TutorialStep {
  technique_name: string;
  step_by_step: string;
  products?: string[];
  color_palette?: PaletteItem[];
}

export interface MakeupTutorial {
  face: TutorialStep;
  brows: TutorialStep;
  eyes: TutorialStep;
  lips: TutorialStep;
  hair_suggestion: string;
}

export interface ShoppingItem {
  category: string;
  query: string;
}

export interface EditingGuide {
  face_bounding_box: number[];
  zoom_point?: number[]; // [y, x] in 0-100 scale for precise centering
  mask_prompt?: string;
  protected_features?: string[];
}

export interface MatchedIDs {
    face_id?: string;
    eyes_id?: string;
    lips_id?: string;
    brows_id?: string;
}

// NEW: Helper for structured steps in PT
export interface TutorialSectionPT {
    title: string;
    step: string;
    hex_codes?: string[];
}

// NEW: Interface for the Portuguese Tutorial Structure
export interface TutorialPT {
  intro: string;
  skin: TutorialSectionPT;
  eyes: TutorialSectionPT;
  brows: TutorialSectionPT;
  lips: TutorialSectionPT;
  pro_tip: string;
}

// NEW: Structured Data from V2 Forensic Analysis
export interface ForensicData {
  look_name: string;
  vibe: string;
  intensity: 'Natural' | 'Soft Glam' | 'Heavy Glam' | 'Artistic';
  skin_finish: 'Matte' | 'Dewy/Glass' | 'Satin' | 'Natural';
  visual_recipe: string;
  technique_tags: string[];
  detected_palette: {
    lips_hex: string;
    eyes_main_hex: string;
    cheeks_hex: string;
  };
  creative_advice: string;
  user_tutorial_pt: TutorialPT; // NEW: Added this field
  structural_analysis?: StructuralAnalysis; // NEW: Added this field for V5
}

// NEW: Technical Structure for Creative Pipeline
// Updated with combined Enums for V5.5 Protocol
export interface StructuralAnalysis {
  lid_zone: 'CLEAN_SKIN' | 'LIGHT_SHIMMER' | 'HEAVY_SMOKEY' | 'GLITTER_PACKED' | 'CLEAN_SKIN_OR_SHIMMER';
  lash_line: 'SHARP_INK_LIQUID' | 'SOFT_PENCIL_SMUDGED' | 'INVISIBLE' | 'WINGED_GEL' | 'SHARP_LIQUID_INK' | 'SOFT_SMUDGED_PENCIL';
  geometry: 'HORIZONTAL_ELONGATED' | 'ROUNDED_VERTICAL' | 'NATURAL' | 'LIFTED_CAT' | 'ROUNDED_VERTICAL_NATURAL';
}

export interface TokenUsage {
  promptTokens: number;
  candidateTokens: number;
  totalTokens: number;
}

export interface GeminiResponse {
  look_name: string;
  reasoning: string;
  dynamic_makeup_description_from_analysis: string;
  creative_image_prompt?: string; // NEW: Artistic prompt from V4.0 analysis
  matched_ids?: MatchedIDs; // NEW: Store IDs for Bridge Logic
  ui_color_swatches: ColorSwatches;
  tutorial: MakeupTutorial;
  products_to_avoid: string;
  avoid_list?: string[]; // NEW: Smart Avoid Engine list
  shopping_keywords: ShoppingItem[];
  youtube_search_term?: string;
  editing_guide: EditingGuide;
  _v5_palette?: any; // Internal palette data for generation
  _forensic_data?: ForensicData; // NEW: Data from V2 Structured Analysis
  structural_analysis?: StructuralAnalysis; // NEW: Zoning data for creative generation
  token_usage?: TokenUsage; // NEW: Track API costs
}

export type UserActionType = 'SAVED' | 'DISCARDED' | 'SHARED';