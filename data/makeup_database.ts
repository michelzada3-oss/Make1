
export interface MakeupTechnique {
  id: string;
  category: 'Rosto' | 'Olhos' | 'Lábios' | 'Sobrancelha';
  name: string;
  function: string; // Context for the AI to choose correctly
  visual_prompt: string; // The exact instruction for the Image Generator
}

export const MAKEUP_DB: MakeupTechnique[] = [
  // --- ROSTO ---
  { id: "FACE-01", category: "Rosto", name: "Sculpted Contour", function: "Correção (Afinar)", visual_prompt: "Sculpted Contour technique: Cool-toned contour shadow placed precisely below the cheekbone to slim the face." },
  { id: "FACE-02", category: "Rosto", name: "Jawline Contour", function: "Correção (Maxilar)", visual_prompt: "Jawline Contour: Shadow applied along the jawline to define the neck and sharpen the profile." },
  { id: "FACE-03", category: "Rosto", name: "Forehead Contour", function: "Correção (Testa)", visual_prompt: "Forehead Contour: Soft shadow blended into the hairline to reduce forehead prominence." },
  { id: "FACE-04", category: "Rosto", name: "Reverse Contour", function: "Definição (Limpeza)", visual_prompt: "Reverse Contour: Light powder applied below the cheek contour to clean up the line and create sharpness." },
  { id: "FACE-05", category: "Rosto", name: "The '3' Contour", function: "Bronzeamento", visual_prompt: "The '3' Contour: Bronzer applied in a '3' shape along the temples, cheekbones, and jawline." },
  { id: "FACE-06", category: "Rosto", name: "Nose Contour: Slim", function: "Correção (Nariz)", visual_prompt: "Nose Contour Slim: Two parallel shadow lines on the bridge of the nose with highlighter in the center." },
  { id: "FACE-07", category: "Rosto", name: "Nose Contour: Button", function: "Estilo (Nariz)", visual_prompt: "Button Nose Contour: A small circle of shadow above the nose tip to create a lifted effect." },
  { id: "FACE-08", category: "Rosto", name: "Lifted Blush", function: "Visagismo (Lifting)", visual_prompt: "Lifted Blush: Blush applied high on the temples and blended upwards for a facelift effect." },
  { id: "FACE-09", category: "Rosto", name: "Apple/Doll Blush", function: "Visagismo (Volume)", visual_prompt: "Doll Blush: Blush concentrated on the center of the apples of the cheeks for volume." },
  { id: "FACE-10", category: "Rosto", name: "Sunkissed / W-Blush", function: "Vibe (Verão)", visual_prompt: "Sunkissed Blush: A horizontal strip of blush crossing the nose and cheeks, mimicking a sunburn." },
  { id: "FACE-11", category: "Rosto", name: "Boyfriend Blush", function: "Vibe (Editorial)", visual_prompt: "Boyfriend Blush: Blush applied lower on the face, diffused towards the jawline." },
  { id: "FACE-12", category: "Rosto", name: "Blush Draping", function: "Vibe (Retrô)", visual_prompt: "Blush Draping: Blush applied in a 'C' shape wrapping around the eyes and temples." },
  { id: "FACE-13", category: "Rosto", name: "Igari Makeup", function: "Vibe (K-Pop)", visual_prompt: "Igari Makeup: Blush applied high right under the eyes, creating a flushed look." },
  { id: "FACE-14", category: "Rosto", name: "Under-Eye Blush", function: "Vibe (Etéreo)", visual_prompt: "Under-Eye Blush: Blush blended seamlessly into the under-eye concealer." },
  { id: "FACE-15", category: "Rosto", name: "Cold Girl Makeup", function: "Vibe (Inverno)", visual_prompt: "Cold Girl Makeup: Pink blush on the nose tip and cheeks, paired with icy highlighter." },
  { id: "FACE-16", category: "Rosto", name: "Color Correcting", function: "Correção (Cor)", visual_prompt: "Color Correcting base layer to neutralize skin discoloration." },
  { id: "FACE-17", category: "Rosto", name: "Spot Concealing", function: "Correção (Leve)", visual_prompt: "Spot Concealing: Pinpoint coverage only on blemishes, leaving the rest of the skin bare." },
  { id: "FACE-18", category: "Rosto", name: "Underpainting", function: "Acabamento (Natural)", visual_prompt: "Underpainting technique: Contour and blush applied underneath the foundation for a natural effect." },
  { id: "FACE-19", category: "Rosto", name: "Glass Skin", function: "Acabamento (Brilho)", visual_prompt: "Glass Skin finish: Extreme wet-look highlighter on high points, translucent and reflective skin." },
  { id: "FACE-20", category: "Rosto", name: "Matte Velvet", function: "Acabamento (Opaco)", visual_prompt: "Matte Velvet finish: Opaque, velvety skin texture with no light reflection." },
  { id: "FACE-21", category: "Rosto", name: "Cloud Skin", function: "Acabamento (Difuso)", visual_prompt: "Cloud Skin finish: Soft-focus, diffused matte texture, halfway between matte and glow." },
  { id: "FACE-22", category: "Rosto", name: "Strobing", function: "Acabamento (Luz)", visual_prompt: "Strobing: Definition created solely with highlighter, no contour shadow." },
  { id: "FACE-23", category: "Rosto", name: "Baking", function: "Fixação (Selagem)", visual_prompt: "Baking technique: Heavy powder application under the eyes for a bright, crease-free look." },
  { id: "FACE-24", category: "Rosto", name: "Faux Freckles", function: "Detalhe (Sardas)", visual_prompt: "Faux Freckles: Artificial freckles scattered across the nose and cheeks." },
  { id: "FACE-25", category: "Rosto", name: "Ombré Blush", function: "Detalhe (Cor)", visual_prompt: "Ombré Blush: A gradient of two blush colors blended on the cheek." },
  { id: "FACE-26", category: "Rosto", name: "Blontour", function: "Praticidade", visual_prompt: "Blontour: A mix of blush and contour shades applied in one step." },
  { id: "FACE-27", category: "Rosto", name: "High Glam / Buchona", function: "Impacto (Social)", visual_prompt: "High Glam: Full coverage foundation, sharp contour, and blinding highlighter." },
  { id: "FACE-28", category: "Rosto", name: "Mature Fresh", function: "Rejuvenescimento", visual_prompt: "Mature Fresh: Cream-only products, dewy finish, no powder in fine lines." },
  { id: "FACE-29", category: "Rosto", name: "Pale/Goth Skin", function: "Estilo (Subcultura)", visual_prompt: "Pale Skin Base: Foundation 1-2 shades lighter than skin tone, grey-toned contour." },
  { id: "FACE-30", category: "Rosto", name: "Tribal/Festival", function: "Adorno (Cultural)", visual_prompt: "Festival Makeup: Geometric face paint or dots above the eyebrows." },
  
  // --- NEW ADDITIONS: FUNCTIONAL & TRENDS ---
  { id: "FACE-32", category: "Rosto", name: "Underpainting", function: "Acabamento (Natural)", visual_prompt: "Seamless contour and blush applied UNDERNEATH the foundation layer, creating extremely natural shadows that look like they come from within the skin." },
  { id: "FACE-33", category: "Rosto", name: "Draping", function: "Estilo (Editorial)", visual_prompt: "Blush applied in a C-shape, starting from the cheekbones and draping up towards the temples and brow bone, creating a lifting effect." },
  { id: "FACE-34", category: "Rosto", name: "Latte Makeup", function: "Vibe (Trend)", visual_prompt: "Monochromatic warm brown makeup look. Bronzed skin, caramel tones on eyes and lips, soft matte finish with coffee tones." },
  { id: "FACE-35", category: "Rosto", name: "Strawberry Girl", function: "Vibe (Trend)", visual_prompt: "Fresh dewy skin with visible faux freckles on nose and cheeks. Generous application of strawberry-pink blush on apples of cheeks." },
  { id: "FACE-36", category: "Rosto", name: "Mob Wife Aesthetic", function: "Vibe (Trend)", visual_prompt: "High glamour, heavy matte foundation, strong contour, messy smokey eye makeup, and dark brownish-red defined lips." },

  // --- OLHOS ---
  { id: "EYES-01", category: "Olhos", name: "Bat Wing Liner", function: "Correção (Pálpebra)", visual_prompt: "Bat Wing Liner: A stepped eyeliner shape that appears straight when the eye is open." },
  { id: "EYES-02", category: "Olhos", name: "Halo Eye", function: "Correção (Abertura)", visual_prompt: "Halo Eye: Spotlight effect with light shadow in the center of the lid and dark corners." },
  { id: "EYES-03", category: "Olhos", name: "Outer V / 7 Shape", function: "Correção (Levantar)", visual_prompt: "Outer V Shadow: Dark shadow concentrated in the outer corner in a 'V' shape." },
  { id: "EYES-04", category: "Olhos", name: "Inner Corner Pop", function: "Correção (Afastar)", visual_prompt: "Inner Corner Pop: Intense highlighter placed in the tear duct area." },
  { id: "EYES-05", category: "Olhos", name: "Cut Crease", function: "Correção (Espaço)", visual_prompt: "Cut Crease: A sharp line of concealer defining a false eyelid crease." },
  { id: "EYES-06", category: "Olhos", name: "Foxy Eyes", function: "Estilo (Lifting)", visual_prompt: "Foxy Eyes: Straight, elongated shading towards the temples for a lifting effect." },
  { id: "EYES-07", category: "Olhos", name: "Siren Eyes", function: "Estilo (Sensual)", visual_prompt: "Siren Eyes: Horizontal, elongated smoked-out liner giving a sensual gaze." },
  { id: "EYES-08", category: "Olhos", name: "Doe Eyes", function: "Estilo (Inocente)", visual_prompt: "Doe Eyes: Rounded eye shape, focus on center lashes, short and thick liner." },
  { id: "EYES-09", category: "Olhos", name: "Puppy Eyeliner", function: "Estilo (K-Pop)", visual_prompt: "Puppy Eyeliner: Eyeliner following the natural downward curve of the eye." },
  { id: "EYES-10", category: "Olhos", name: "Reverse Cat Eye", function: "Estilo (Moderno)", visual_prompt: "Reverse Cat Eye: Black smoked shadow focused heavily on the lower lash line." },
  { id: "EYES-11", category: "Olhos", name: "Monochromatic", function: "Intensidade (Baixa)", visual_prompt: "Monochromatic Eyes: A single wash of color blended over the entire lid." },
  { id: "EYES-12", category: "Olhos", name: "Soft Glam", function: "Intensidade (Média)", visual_prompt: "Soft Glam Eyes: Neutral tones, seamless transitions, soft shimmer." },
  { id: "EYES-13", category: "Olhos", name: "Classic Smokey", function: "Intensidade (Alta)", visual_prompt: "Classic Smokey Eye: Traditional black to brown gradient fade." },
  { id: "EYES-14", category: "Olhos", name: "Grunge Smokey", function: "Intensidade (Rock)", visual_prompt: "Grunge Smokey: Messy black pencil smudged at the lash line and roots." },
  { id: "EYES-15", category: "Olhos", name: "Graphic Liner", function: "Intensidade (Arte)", visual_prompt: "Graphic Liner: Floating geometric lines or shapes on the eyelid." },
  { id: "EYES-16", category: "Olhos", name: "Manga Lashes", function: "Cílios (Trend)", visual_prompt: "Manga Lashes: Spiky lashes grouped into triangular points." },
  { id: "EYES-17", category: "Olhos", name: "Half-Lash Accent", function: "Cílios (Lifting)", visual_prompt: "Half-Lash Accent: False lashes applied only to the outer corners." },
  { id: "EYES-18", category: "Olhos", name: "Tightlining", function: "Detalhe (Volume)", visual_prompt: "Tightlining: Black pencil applied to the upper inner waterline to define lashes." },
  { id: "EYES-19", category: "Olhos", name: "Aegyo Sal", function: "Detalhe (K-Pop)", visual_prompt: "Aegyo Sal: Highlighted under-eye fatty deposit with a subtle shadow beneath." },
  { id: "EYES-20", category: "Olhos", name: "Glossy Eye", function: "Textura (Molhada)", visual_prompt: "Glossy Eye: Transparent gloss applied over the eyelid for a wet look." },
  { id: "EYES-21", category: "Olhos", name: "Glitter Packer", function: "Textura (Brilho)", visual_prompt: "Glitter Packer: Dense pressed glitter covering the entire eyelid." },
  { id: "EYES-23", category: "Olhos", name: "Double Wing", function: "Detalhe (Gráfico)", visual_prompt: "Double Wing: Two parallel eyeliner wings at the outer corner." },
  { id: "EYES-24", category: "Olhos", name: "Waterline Focus", function: "Detalhe (Drama)", visual_prompt: "Waterline Focus: Intense black or white pencil in the lower waterline." },
  { id: "EYES-25", category: "Olhos", name: "Arabic Kohl", function: "Intensidade (Drama)", visual_prompt: "Arabic Kohl: Intense black liner rimming the entire eye with double wings." },
  { id: "EYES-26", category: "Olhos", name: "Negative Space", function: "Arte (Gráfico)", visual_prompt: "Negative Space Liner: Outline of a shape where the fill is bare skin." },
  { id: "EYES-27", category: "Olhos", name: "Gyaru Eyes", function: "Aumento (Anime)", visual_prompt: "Gyaru Eyes: Lower lashes drawn on skin, white liner extended beyond corners." },
  { id: "EYES-28", category: "Olhos", name: "Smudged Kajal", function: "Tradição (Índia)", visual_prompt: "Smudged Kajal: Soft black pencil worn in the waterline and smudged downwards." },
  { id: "EYES-29", category: "Olhos", name: "Editorial Bleached", function: "Foco (High Fashion)", visual_prompt: "Bleached Brows & Lids: No mascara, focus on skin texture or single bold color." },
  
  // --- NEW ADDITIONS: EYES ---
  { id: "EYES-30", category: "Olhos", name: "Straight Brow Correction", function: "Correção (Pálpebra)", visual_prompt: "Eyeshadow applied in a straight horizontal line above the crease to minimize the appearance of hooded eyelids or brow heaviness." },
  { id: "EYES-31", category: "Olhos", name: "Half-Cut Crease", function: "Estilo (Definição)", visual_prompt: "Sharp cut crease definition using concealer only on the inner half of the eyelid, blending softly into the outer corner shadow." },

  // --- LÁBIOS ---
  { id: "LIPS-01", category: "Lábios", name: "Corner Lift", function: "Correção (Triste)", visual_prompt: "Corner Lift Lips: Concealer on lower corners, liner drawn upwards." },
  { id: "LIPS-02", category: "Lábios", name: "Asymmetry Corr.", function: "Correção (Torto)", visual_prompt: "Lip Asymmetry Correction: Overlining applied only to the smaller side of the lip." },
  { id: "LIPS-03", category: "Lábios", name: "Philtrum Shorten", function: "Correção (Idade)", visual_prompt: "Philtrum Shortening: Overlining the cupid's bow to reduce space to the nose." },
  { id: "LIPS-04", category: "Lábios", name: "Lip Widening", function: "Correção (Largura)", visual_prompt: "Lip Widening: Extending the lip liner slightly beyond the natural outer corners." },
  { id: "LIPS-05", category: "Lábios", name: "Lip Reduction", function: "Correção (Tamanho)", visual_prompt: "Lip Reduction: Blurring the lip edges with concealer, focusing color in the center." },
  { id: "LIPS-06", category: "Lábios", name: "Heart Shape", function: "Estilo (Clássico)", visual_prompt: "Heart Shaped Lips: Sharply defined and pointed cupid's bow." },
  { id: "LIPS-07", category: "Lábios", name: "Rosebud Lips", function: "Estilo (Boneca)", visual_prompt: "Rosebud Lips: Small, rounded pout focused in the center." },
  { id: "LIPS-08", category: "Lábios", name: "90s Supermodel", function: "Estilo (Contraste)", visual_prompt: "90s Supermodel Lips: Dark brown lip liner with a lighter nude center." },
  { id: "LIPS-09", category: "Lábios", name: "Gym Lips", function: "Estilo (Clean)", visual_prompt: "Gym Lips: Nude lip liner matching skin tone plus clear gloss." },
  { id: "LIPS-10", category: "Lábios", name: "Blurred Lips", function: "Estilo (Francês)", visual_prompt: "Blurred Lips: Soft, diffused lip edges with no hard lines, pigment in center." },
  { id: "LIPS-11", category: "Lábios", name: "Gradient Lips", function: "K-Trend (Degradê)", visual_prompt: "Gradient Lips: Darker color in the center fading to pale edges." },
  { id: "LIPS-12", category: "Lábios", name: "Tanghulu Lips", function: "K-Trend (Vidro)", visual_prompt: "Tanghulu Lips: Thick layer of hard-candy-like gloss." },
  { id: "LIPS-14", category: "Lábios", name: "Matte Velvet", function: "Textura (Opaca)", visual_prompt: "Matte Velvet Lips: Dry, velvety lipstick finish with no shine." },
  { id: "LIPS-15", category: "Lábios", name: "Vinyl / Lacquer", function: "Textura (Verniz)", visual_prompt: "Vinyl Lips: Highly pigmented liquid lipstick with mirror-like shine." },
  { id: "LIPS-16", category: "Lábios", name: "Satin / Creamy", function: "Textura (Clássica)", visual_prompt: "Satin Lips: Classic creamy lipstick with a natural sheen." },
  { id: "LIPS-17", category: "Lábios", name: "Glossy / Glass", function: "Textura (Molhada)", visual_prompt: "Glass Lips: High-shine transparent gloss." },
  { id: "LIPS-18", category: "Lábios", name: "Glitter / Metallic", function: "Textura (Festa)", visual_prompt: "Metallic Lips: Lipstick with visible glitter particles." },
  { id: "LIPS-19", category: "Lábios", name: "Cherry Cola", function: "Trend (Cor)", visual_prompt: "Cherry Cola Lips: Brown lip liner blended into a dark red gloss." },
  { id: "LIPS-20", category: "Lábios", name: "Diamond Lips", function: "Trend (Luz)", visual_prompt: "Diamond Lips: Silver highlighter on the cupid's bow and center of bottom lip." },
  { id: "LIPS-21", category: "Lábios", name: "Black/Dark Liner", function: "Estilo (Chola/Y2K)", visual_prompt: "Dark Liner Lips: Black or very dark liner with a pale nude center." },
  { id: "LIPS-22", category: "Lábios", name: "Geisha/Pout", function: "Tradição (Japão)", visual_prompt: "Geisha Lips: Lipstick painted smaller than the natural lip line, rosebud shape." },
  { id: "LIPS-23", category: "Lábios", name: "Bitten Lips", function: "Efeito (Natural)", visual_prompt: "Bitten Lips: Reddish stain in the center, faded edges, no gloss." },
  
  // --- NEW ADDITIONS: LIPS ---
  { id: "LIPS-24", category: "Lábios", name: "Oval-Lining", function: "Correção (Volume)", visual_prompt: "Lip liner drawn in a rounded oval shape over the cupid's bow (connecting the peaks) to create a fuller, vertically plump pout." },
  { id: "LIPS-25", category: "Lábios", name: "High-Def Contour", function: "Definição (Foco)", visual_prompt: "High-Def Lip Contour: A razor-sharp, darker lip liner precisely tracing the vermilion border. No feathering, absolute 3D volume separation from skin." },

  // --- SOBRANCELHAS ---
  { id: "BROWS-01", category: "Sobrancelha", name: "High Arch", function: "Correção (Redondo)", visual_prompt: "High Arch Brows: Eyebrows styled with a high, sharp peak." },
  { id: "BROWS-02", category: "Sobrancelha", name: "Straight / Flat", function: "Correção (Longo)", visual_prompt: "Straight Brows: Horizontal eyebrows with little to no arch." },
  { id: "BROWS-03", category: "Sobrancelha", name: "Soft Angled", function: "Correção (Universal)", visual_prompt: "Soft Angled Brows: Natural eyebrows with a gentle, rounded arch." },
  { id: "BROWS-04", category: "Sobrancelha", name: "S-Shape", function: "Correção (Quadrado)", visual_prompt: "S-Shape Brows: Eyebrows with a slight curve, softening angular faces." },
  { id: "BROWS-05", category: "Sobrancelha", name: "Soap Brows", function: "Estilo (Trend)", visual_prompt: "Soap Brows: Eyebrow hairs brushed straight up and laminated flat against the skin." },
  { id: "BROWS-06", category: "Sobrancelha", name: "Feathered", function: "Estilo (Natural)", visual_prompt: "Feathered Brows: Individual hairs drawn to look fluffy and natural." },
  { id: "BROWS-07", category: "Sobrancelha", name: "Insta-Brow", function: "Estilo (Marcado)", visual_prompt: "Insta-Brow: Gradient fade at the front, sharp and dark tail." },
  { id: "BROWS-08", category: "Sobrancelha", name: "Bleached Brows", function: "Estilo (Edgy)", visual_prompt: "Bleached Brows: Eyebrows lightened to match skin tone, barely visible." },
  { id: "BROWS-09", category: "Sobrancelha", name: "Fox Eye Brow", function: "Estilo (Lifting)", visual_prompt: "Fox Eye Brow: The tail of the eyebrow is shaved or drawn straight towards the temple." },
  { id: "BROWS-10", category: "Sobrancelha", name: "Skinny Brow", function: "Estilo (Y2K)", visual_prompt: "Skinny Brows: Very thin, pencil-drawn eyebrows." },
  { id: "BROWS-11", category: "Sobrancelha", name: "Extended Tail", function: "Correção (Largura)", visual_prompt: "Extended Tail Brows: The tail of the brow is drawn longer outwards." },
  { id: "BROWS-12", category: "Sobrancelha", name: "Colored Brows", function: "Estilo (Artístico)", visual_prompt: "Colored Brows: Eyebrows painted in a vivid color like pink or blue." },
  { id: "BROWS-13", category: "Sobrancelha", name: "Shaved/Half", function: "Estilo (Subcultura)", visual_prompt: "Half Shaved Brows: The tail of the eyebrow is shaved off." }
];

export function getPromptById(id: string): string {
  const item = MAKEUP_DB.find(t => t.id === id);
  return item ? item.visual_prompt : "";
}

export function getTechniqueName(id: string): string {
  const item = MAKEUP_DB.find(t => t.id === id);
  return item ? item.name : "Técnica Personalizada";
}