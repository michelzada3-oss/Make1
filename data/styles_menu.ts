

export interface StyleOption {
  id: string;
  label: string; // Now acts as Translation Key
  description: string; // Now acts as Translation Key
  ai_context?: string; // Optional context for the generator
}

export interface StyleCategory {
  title: string; // Now acts as Translation Key
  options: StyleOption[];
}

export const STYLE_MENU: StyleCategory[] = [
  {
    title: "style.cat_special",
    options: [
      {
        id: "Style_AI_Director",
        label: "style.ai_director.label",
        description: "style.ai_director.desc",
        ai_context: "STYLE FOCUS: CREATIVE DIRECTOR MODE. You have ABSOLUTE FREEDOM to choose ANY style or combination of styles from the entire database based on the user's face shape and occasion. Do not limit yourself to a specific focus. Analyze the user's features and pick the absolute best match from the full repertoire."
      }
    ]
  },
  {
    title: "style.cat_skin",
    options: [
      { 
        id: "Skin_CleanGirl", 
        label: "style.skin_clean.label", 
        description: "style.skin_clean.desc",
        ai_context: "STYLE FOCUS: ENHANCED NATURAL. Lightweight tinted moisturizer effect. Clearly defined brushed-up brows with clear gel. Visible mascara on curled lashes. Subtle highlighter on high points. Finish: Healthy Satin. Focus on 'groomed' perfection rather than bareness."
      },
      { 
        id: "Skin_Glass", 
        label: "style.skin_glass.label", 
        description: "style.skin_glass.desc",
        ai_context: "STYLE FOCUS: HIGHLIGHT. High-shine dewy finish on cheekbones and bridge of nose. Liquid texture visuals. Translucent base. Avoid matte powder. Wet-look skin. Reflective highlights."
      },
      { 
        id: "Skin_Cloud", 
        label: "style.skin_cloud.label", 
        description: "style.skin_cloud.desc",
        ai_context: "STYLE FOCUS: SOFT MATTE. Velvety texture, blurred pores (soft focus effect). No harsh highlights. Diffused blush application. Smooth porcelain finish. Airbrushed look."
      },
      { 
        id: "Skin_Sunkissed", 
        label: "style.skin_warm.label", 
        description: "style.skin_warm.desc",
        ai_context: "STYLE FOCUS: LOCALIZED WARMTH. Apply warm terracotta/peach blush ON TOP of the original skin tone. CRITICAL: DO NOT DARKEN THE USER'S SKIN. DO NOT MAKE THE SKIN LOOK TANNED OR ORANGE. Keep the exact original melanin level. The warmth comes from the makeup product only, not the skin base."
      }
    ]
  },
  {
    title: "style.cat_eyes",
    options: [
      { 
        id: "Eye_Siren", 
        label: "style.eye_siren.label", 
        description: "style.eye_siren.desc",
        ai_context: "STYLE FOCUS: EYE ELONGATION. Horizontal eyeliner wing extended outwards. Sharp elongated inner corner (fox eye). Tightlining. Lifted outer corners. Sultry, narrow eye shape illusion. Sharp definition."
      },
      { 
        id: "Eye_Fox", 
        label: "style.eye_fox.label", 
        description: "style.eye_fox.desc",
        ai_context: "STYLE FOCUS: LIFTING. Straight eyeliner wing directed towards temples. Eyebrows visually straightened at the tail. Sharp inner corner eyeliner. Upward angle shading to pull the face up."
      },
      { 
        id: "Eye_Doe", 
        label: "style.eye_doe.label", 
        description: "style.eye_doe.desc",
        ai_context: "STYLE FOCUS: ROUNDING. Focus on center eyelid light. Heavy mascara focused on the center iris. Open, innocent gaze. No long wings. Rounded eyeliner shape."
      },
      { 
        id: "Eye_Smokey", 
        label: "style.eye_smokey.label", 
        description: "style.eye_smokey.desc",
        ai_context: "STYLE FOCUS: DIFFUSION. Seamless gradient shading. Darkest at lash line, fading upwards. No hard cut-crease lines. Intense framing of the iris. Soft charcoal or brown matte tones."
      },
      {
        id: "Eye_Graphic",
        label: "style.eye_graphic.label",
        description: "style.eye_graphic.desc",
        ai_context: "STYLE FOCUS: PRECISION. Sharp geometric lines. Cut crease or floating liner. High contrast edges. Minimal shading, maximum structure. Artistic application."
      }
    ]
  },
  {
    title: "style.cat_lips",
    options: [
      { 
        id: "Lip_Bold", 
        label: "style.lip_bold.label", 
        description: "style.lip_bold.desc",
        ai_context: "STYLE FOCUS: LIP DEFINITION. Razor-sharp vermilion border. High opacity pigment. Satin or Matte finish. The focus is entirely on the mouth structure. Deep saturated color."
      },
      { 
        id: "Lip_Ombre", 
        label: "style.lip_ombre.label", 
        description: "style.lip_ombre.desc",
        ai_context: "STYLE FOCUS: LIP DIMENSION. Darker visible lip liner blended into a lighter center shade. 3D volume effect. 90s supermodel inspiration. Visible contrast."
      },
      { 
        id: "Lip_Glossy", 
        label: "style.lip_glossy.label", 
        description: "style.lip_glossy.desc",
        ai_context: "STYLE FOCUS: LIP SHINE. Overlined cupid's bow. High-shine clear or tinted gloss overlay. Wet look finish. Fuller pout illusion. Light reflection on lips."
      },
      { 
        id: "Lip_Blotted", 
        label: "style.lip_blotted.label", 
        description: "style.lip_blotted.desc",
        ai_context: "STYLE FOCUS: LIP DIFFUSION. Soft gradient lip. Saturated color in the center fading to blurred edges. Matte, soft-focus finish. Natural flush effect."
      }
    ]
  },
  {
    title: "style.cat_aesthetic",
    options: [
      { 
        id: "Aes_OldMoney", 
        label: "style.aes_oldmoney.label", 
        description: "style.aes_oldmoney.desc",
        ai_context: "AESTHETIC: QUIET LUXURY. Soft matte skin, neutral sculpting. Matte brown definition on eyes. Satin lips. Groomed brows. Polished, expensive, restrained application."
      },
      { 
        id: "Aes_MobWife", 
        label: "style.aes_mobwife.label", 
        description: "style.aes_mobwife.desc",
        ai_context: "AESTHETIC: MAXIMALISM. Intense black eyeshadow (messy application allowed). Strong cheek contour. Defined dark lip liner. Matte full coverage base. High contrast. Defined arched brows."
      },
      { 
        id: "Aes_Coquette", 
        label: "style.aes_coquette.label", 
        description: "style.aes_coquette.desc",
        ai_context: "AESTHETIC: HYPER-FEMININE. Heavy pink blush on apples of cheeks. Spiky 'doll' lashes. Pearlescent highlight. Glossy pink lips. Soft, romantic focus."
      },
      { 
        id: "Aes_Editorial", 
        label: "style.aes_editorial.label", 
        description: "style.aes_editorial.desc",
        ai_context: "AESTHETIC: HIGH FASHION. Real skin texture (pores visible). Unconventional eyeliner shapes or bold placement. Raw textured brows. Imperfect perfection. Unique color placement."
      }
    ]
  }
];

// Returns structure with Translation Keys in 'label' and 'description'
// Service must resolve them or use 'ai_context'
export function getStyleDetails(styleId: string): { label: string, description: string, ai_context: string } {
    for (const cat of STYLE_MENU) {
        const option = cat.options.find(o => o.id === styleId);
        if (option) {
            return { 
                label: option.label, 
                description: option.description,
                ai_context: option.ai_context || ''
            };
        }
    }
    return { label: styleId, description: '', ai_context: '' };
}
