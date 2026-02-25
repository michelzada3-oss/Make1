
import React, { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { analyzeFaceGeometry, VisagismData } from '../utils/visagismMath';

interface Props {
  onAnalysisComplete: (data: VisagismData) => void;
  onClose?: () => void;
}

export default function FaceScannerWeb({ onAnalysisComplete, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [landmarker, setLandmarker] = useState<FaceLandmarker | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const lastAnalysisTime = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef<number>(0);

  // 1. Initialize AI Model
  useEffect(() => {
    async function loadModel() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm"
        );
        const result = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: "GPU"
          },
          outputFaceBlendshapes: false,
          runningMode: "VIDEO",
          numFaces: 1
        });
        setLandmarker(result);
        setLoading(false);
      } catch (err) {
        console.error("MediaPipe Load Error:", err);
        setLoading(false);
      }
    }
    loadModel();
    
    // Cleanup on unmount
    return () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        if (requestRef.current) {
            cancelAnimationFrame(requestRef.current);
        }
    };
  }, []);

  // 2. Start Camera
  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera API not supported in this browser");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener("loadeddata", predictWebcam);
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera Error:", err);
      alert("Não foi possível acessar a câmera. Verifique as permissões.");
    }
  };

  // 3. Prediction Loop
  const predictWebcam = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !landmarker) return;

    let startTimeMs = performance.now();

    if (video.currentTime > 0 && !video.paused && !video.ended) {
      // Adjust canvas to match video dimensions
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
      }

      const results = landmarker.detectForVideo(video, startTimeMs);

      // Draw Mesh (Visual Feedback)
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Mirror effect for drawing
        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);

        if (results.faceLandmarks.length > 0) {
          const drawingUtils = new DrawingUtils(ctx);
          
          // Draw Tesselation (Skin Mesh)
          drawingUtils.drawConnectors(
            results.faceLandmarks[0], 
            FaceLandmarker.FACE_LANDMARKS_TESSELATION, 
            { color: "rgba(255, 255, 255, 0.1)", lineWidth: 0.5 } 
          );
          
          // Draw Contours (Eyes, Lips, Face Oval)
          drawingUtils.drawConnectors(
            results.faceLandmarks[0], 
            FaceLandmarker.FACE_LANDMARKS_CONTOURS, 
            { color: "#E0E0E0", lineWidth: 1.5 } 
          );
          
          // ANALYZE DATA (Throttle to once every 2 seconds to save battery)
          if (Date.now() - lastAnalysisTime.current > 2000) {
            const metrics = analyzeFaceGeometry(results.faceLandmarks[0]);
            console.log("Deep Scan Result:", metrics);
            onAnalysisComplete(metrics);
            lastAnalysisTime.current = Date.now();
          }
        }
        ctx.restore();
      }
    }

    if (streamRef.current && streamRef.current.active) {
      requestRef.current = requestAnimationFrame(predictWebcam);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-black/20 backdrop-blur-md flex items-center justify-center text-white border border-white/20"
        >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        <span className="font-serif text-white font-bold tracking-widest uppercase text-sm">
            Deep Scan AI
        </span>
        <div className="w-10"></div>
      </div>

      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-gray-900">
        
        {!isCameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-20 text-center p-8">
                {loading ? (
                    <div className="flex flex-col items-center gap-4">
                         <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
                         <p className="text-white font-serif">Carregando Modelos 3D...</p>
                    </div>
                ) : (
                    <>
                        <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center text-rose-500 mb-6 border border-rose-500/50">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
                        </div>
                        <h2 className="text-2xl font-serif text-white mb-2">Análise Geométrica</h2>
                        <p className="text-gray-400 mb-8 max-w-xs">
                            Vamos mapear 468 pontos do seu rosto para identificar formato, proporção e características únicas.
                        </p>
                        <button 
                            onClick={startCamera} 
                            className="px-8 py-4 bg-gradient-to-r from-rose-500 to-rose-600 text-white font-bold rounded-full shadow-lg shadow-rose-500/30 active:scale-95 transition-transform uppercase tracking-widest text-sm"
                        >
                            Iniciar Escaneamento
                        </button>
                    </>
                )}
            </div>
        )}
      
        <video 
            ref={videoRef} 
            autoPlay 
            playsInline // CRITICAL FOR IOS
            muted
            className="absolute inset-0 w-full h-full object-cover transform -scale-x-100"
        />
        <canvas 
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* Overlay Grid */}
        {isCameraActive && (
            <div className="absolute bottom-12 left-0 right-0 flex justify-center pointer-events-none">
                 <div className="bg-black/50 backdrop-blur-md px-6 py-3 rounded-full border border-white/10">
                     <p className="text-white text-xs font-bold uppercase tracking-wider animate-pulse flex items-center gap-2">
                         <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                         Analisando Geometria...
                     </p>
                 </div>
            </div>
        )}
      </div>
    </div>
  );
}
