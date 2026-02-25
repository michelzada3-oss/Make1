
import { FaceLandmarker, FilesetResolver, FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import { analyzeFaceGeometry, VisagismData } from '../utils/visagismMath';

class FaceAnalysisService {
  private landmarker: FaceLandmarker | null = null;
  private isInitializing = false;

  async initialize() {
    if (this.landmarker || this.isInitializing) return;
    this.isInitializing = true;
    
    try {
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm");
        this.landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: "CPU" // Fixed: Force CPU to avoid XNNPACK/GPU initialization errors
          },
          runningMode: "IMAGE",
          numFaces: 1
        });
        console.log("✅ FaceAnalysisService V5: Ready");
    } catch (e) {
        console.error("❌ FaceAnalysisService V5: Init Failed", e);
    } finally {
        this.isInitializing = false;
    }
  }

  async getRawLandmarks(image: HTMLImageElement | HTMLCanvasElement): Promise<FaceLandmarkerResult | null> {
    if (!this.landmarker) await this.initialize();
    if (!this.landmarker) return null;
    try {
        return this.landmarker.detect(image);
    } catch (e) {
        return null;
    }
  }

  // Helper for UI verification
  async detectFace(image: HTMLImageElement): Promise<boolean> {
      const results = await this.getRawLandmarks(image);
      return !!(results && results.faceLandmarks.length > 0);
  }
  
  // Legacy Adapter
  async analyzeStaticImage(image: HTMLImageElement | HTMLCanvasElement): Promise<VisagismData | null> {
      const results = await this.getRawLandmarks(image);
      if (results && results.faceLandmarks.length > 0) {
          return analyzeFaceGeometry(results.faceLandmarks[0]);
      }
      return null;
  }
}
export const faceService = new FaceAnalysisService();
