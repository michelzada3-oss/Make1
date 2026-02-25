
// utils/colorMetrics.ts

// Standard MediaPipe Face Mesh Indices for specific zones (468 points standard)
export const FACE_ZONES = {
  // Precise Lip Contour (Outer + Inner)
  LIPS: [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95, 78], 
  // Left Cheek Central Area (Approximate)
  LEFT_CHEEK: [116, 117, 118, 100, 126, 209, 198, 50],
  // Left Eyelid Area
  LEFT_EYELID: [159, 160, 161, 246, 33, 7, 163, 144, 145, 153, 154, 155, 133]
};

/**
 * Extracts the average color from a specific polygon zone on the face.
 * Uses naturalWidth/Height for pixel-perfect accuracy on the source image.
 */
export function extractZoneColor(
  imageElement: HTMLImageElement,
  landmarks: any[], // NormalizedLandmarks
  zoneIndices: number[]
): string {
  const canvas = document.createElement('canvas');
  // Use natural dimensions to ensure pixel accuracy regardless of display size
  canvas.width = imageElement.naturalWidth;
  canvas.height = imageElement.naturalHeight;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) return "#000000";

  // 1. Draw Original Image
  ctx.drawImage(imageElement, 0, 0);

  // 2. Create Mask Path from Landmarks
  ctx.beginPath();
  if (landmarks && landmarks.length > 0 && zoneIndices.length > 0) {
      const start = landmarks[zoneIndices[0]];
      // Convert normalized coordinates (0-1) to pixel coordinates
      ctx.moveTo(start.x * canvas.width, start.y * canvas.height);
      
      for (let i = 1; i < zoneIndices.length; i++) {
        const p = landmarks[zoneIndices[i]];
        if (p) {
            ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
        }
      }
      ctx.closePath();
  }

  // 3. Scan Pixels inside the Path
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  let r = 0, g = 0, b = 0, count = 0;

  // Optimization: Scan every 2nd pixel to save performance
  for (let y = 0; y < canvas.height; y += 2) { 
    for (let x = 0; x < canvas.width; x += 2) {
      if (ctx.isPointInPath(x, y)) {
        const i = (y * canvas.width + x) * 4;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }
    }
  }

  if (count === 0) return "#000000"; // Fallback if detection fails

  return rgbToHex(Math.round(r/count), Math.round(g/count), Math.round(b/count));
}

function rgbToHex(r: number, g: number, b: number) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
