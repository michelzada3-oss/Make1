
export interface VisagismData {
  detected_shape: string;
  is_hooded_eyes: boolean;
  raw_ratio: string;
  eyeState: 'OPEN' | 'CLOSED';
}

const dist = (p1: any, p2: any) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

/**
 * Calculates face metrics based on MediaPipe Normalized Landmarks
 */
export function analyzeFaceGeometry(landmarks: any[]): VisagismData {
  // MediaPipe Face Mesh Index Mapping
  // Note: These indices are standard for the MediaPipe Face Mesh (468 landmarks)
  const UPPER_LID_Y = landmarks[159].y; // Upper Eyelid
  const BROW_Y = landmarks[65].y;       // Eyebrow Arch
  const JAW_LEFT_X = landmarks[234].x;  // Left Ear Tragus
  const JAW_RIGHT_X = landmarks[454].x; // Right Ear Tragus
  const CHIN_Y = landmarks[152].y;      // Chin Bottom
  const FOREHEAD_Y = landmarks[10].y;   // Top Forehead

  // 1. Logic: Hooded Eyes Detection
  // We measure the vertical distance between the eyebrow and the mobile eyelid.
  // Smaller distance (< 0.025 normalized) implies skin folding over the lid.
  const lidDistance = Math.abs(UPPER_LID_Y - BROW_Y);
  // Threshold may need tuning based on testing, 0.025 is a starting point for "normalized" coords
  const isHooded = lidDistance < 0.025; 

  // 2. Logic: Face Shape (Golden Ratio)
  const faceWidth = Math.abs(JAW_RIGHT_X - JAW_LEFT_X);
  const faceHeight = Math.abs(CHIN_Y - FOREHEAD_Y);
  
  // Protect against division by zero
  const ratio = faceWidth > 0 ? faceHeight / faceWidth : 1.5;
  
  let shape = "Oval"; // Default
  if (ratio < 1.35) shape = "Square/Round"; // Wider faces
  if (ratio > 1.55) shape = "Oblong/Rectangular"; // Longer faces

  // 3. Logic: Eye State
  // Left Eye: 159(top)-145(bottom). Right Eye: 386(top)-374(bottom).
  const leftOpen = dist(landmarks[159], landmarks[145]);
  const rightOpen = dist(landmarks[386], landmarks[374]);
  // Threshold < 0.012 indicates closed in normalized coords
  const isClosed = (leftOpen < 0.012 && rightOpen < 0.012);

  return {
    detected_shape: shape,
    is_hooded_eyes: isHooded,
    raw_ratio: ratio.toFixed(2),
    eyeState: isClosed ? 'CLOSED' : 'OPEN'
  };
}