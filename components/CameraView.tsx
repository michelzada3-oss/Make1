import React, { useRef, useState, useEffect } from 'react';
import { Button } from './Button';

interface CameraViewProps {
  onCapture: (imageData: string) => void;
  onClose: () => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [flashAnimation, setFlashAnimation] = useState(false);
  const [error, setError] = useState<string>("");
  
  // Lighting State
  const [lightingStatus, setLightingStatus] = useState<'GOOD' | 'TOO_DARK' | 'TOO_BRIGHT'>('GOOD');
  const [lightingMessage, setLightingMessage] = useState("Luz Perfeita");

  // Camera State
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasTorch, setHasTorch] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);

  useEffect(() => {
    const startCamera = async (attempt = 1) => {
      // Stop existing stream if any
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      setIsStreaming(false);
      setHasTorch(false);
      setTorchEnabled(false);
      setError("");

      // Check for browser support
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
         setError("Seu navegador não suporta acesso à câmera ou a conexão não é segura (HTTPS).");
         return;
      }

      try {
        let constraints: MediaStreamConstraints = {};

        if (attempt === 1) {
            // Attempt 1: Ideal HD Quality
            constraints = {
              video: {
                facingMode: facingMode, 
                width: { ideal: 1920 },
                height: { ideal: 1080 }
              },
              audio: false
            };
        } else if (attempt === 2) {
            // Attempt 2: Relaxed Resolution
            constraints = {
              video: {
                facingMode: facingMode
              },
              audio: false
            };
        } else {
             // Attempt 3: Any Camera
             constraints = {
                video: true,
                audio: false
             };
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Wait for video to be ready to play to avoid black screen
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(e => console.error("Play error:", e));
            setIsStreaming(true);
          };
        }

        // Check for Torch Capability
        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities ? track.getCapabilities() : {};
        // @ts-ignore - torch is not in standard TS definitions yet
        if (capabilities.torch) {
            setHasTorch(true);
        }

      } catch (err: any) {
        console.error(`Error accessing camera (Attempt ${attempt}):`, err);
        
        if (attempt < 3) {
            // Retry with simpler constraints
            console.log("Retrying with relaxed constraints...");
            startCamera(attempt + 1);
            return;
        }

        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setError("Acesso à câmera negado. Por favor, permita o acesso nas configurações do seu navegador e recarregue a página.");
        } else if (err.name === 'NotFoundError') {
            setError("Nenhuma câmera encontrada neste dispositivo.");
        } else if (err.name === 'OverconstrainedError') {
            setError("Esta câmera não suporta a resolução solicitada.");
        } else {
            setError("Não foi possível acessar a câmera. Tente fechar outros apps que possam estar usando-a.");
        }
      }
    };

    startCamera();

    return () => {
      // Cleanup: Stop all tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode]);

  // Lighting Check Loop
  useEffect(() => {
      if (!isStreaming || !videoRef.current || !canvasRef.current) return;
      
      const interval = setInterval(() => {
          if (!videoRef.current || !canvasRef.current) return;

          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          const video = videoRef.current;
          
          if (!ctx) return;

          // Downscale for performance
          canvas.width = 100;
          canvas.height = 100;
          ctx.drawImage(video, 0, 0, 100, 100);
          
          const imageData = ctx.getImageData(0, 0, 100, 100);
          const data = imageData.data;
          let colorSum = 0;

          // Simple average brightness
          for (let x = 0, len = data.length; x < len; x += 4) {
              const r = data[x];
              const g = data[x+1];
              const b = data[x+2];
              const avg = Math.floor((r + g + b) / 3);
              colorSum += avg;
          }

          const brightness = Math.floor(colorSum / (100 * 100));
          
          if (brightness < 40) {
              setLightingStatus('TOO_DARK');
              setLightingMessage("⚠️ Muito Escuro");
          } else if (brightness > 220) {
              setLightingStatus('TOO_BRIGHT');
              setLightingMessage("⚠️ Muito Claro");
          } else {
              setLightingStatus('GOOD');
              setLightingMessage("Luz Perfeita ✅");
          }

      }, 500); // Check every 500ms

      return () => clearInterval(interval);
  }, [isStreaming]);

  const toggleCamera = () => {
      setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  const toggleTorch = async () => {
      if (!streamRef.current) return;
      const track = streamRef.current.getVideoTracks()[0];
      const newStatus = !torchEnabled;
      
      try {
          await track.applyConstraints({
              advanced: [{ torch: newStatus } as any]
          });
          setTorchEnabled(newStatus);
      } catch (e) {
          console.error("Error toggling torch", e);
      }
  };

  const takePhoto = () => {
    // Optional: Warn user if lighting is bad, but allow capture if they persist
    if (lightingStatus !== 'GOOD') {
        // Just a subtle vibration or logic could go here, but we'll proceed
    }

    if (videoRef.current && canvasRef.current) {
      // Trigger Flash Animation (Visual)
      setFlashAnimation(true);
      setTimeout(() => setFlashAnimation(false), 150);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (context) {
        // Set canvas size to match video dimensions
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Flip horizontally ONLY if using front camera for mirror effect
        if (facingMode === 'user') {
            context.translate(canvas.width, 0);
            context.scale(-1, 1);
        }

        // Draw video frame to canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Get Data URL
        const imageData = canvas.toDataURL('image/jpeg', 0.9);
        
        // Small delay to allow flash animation to be seen
        setTimeout(() => {
            onCapture(imageData);
        }, 200);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      
      {/* Flash Overlay (Visual Capture Effect) */}
      <div className={`absolute inset-0 bg-white pointer-events-none transition-opacity duration-150 z-50 ${flashAnimation ? 'opacity-80' : 'opacity-0'}`}></div>

      {/* Header - SAFE AREA FIX */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-black/20 backdrop-blur-md flex items-center justify-center text-white border border-white/20"
        >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        <span className="font-serif text-white font-bold tracking-widest uppercase text-sm">
            {facingMode === 'user' ? 'Beauty ID Scan' : 'Câmera'}
        </span>
        <div className="w-10"></div> {/* Spacer */}
      </div>

      {/* Video Feed */}
      <div className="flex-1 relative overflow-hidden bg-gray-900">
        {!isStreaming && !error && (
             <div className="absolute inset-0 flex items-center justify-center text-white">
                <span className="animate-pulse font-serif">Iniciando Câmera...</span>
             </div>
        )}
        
        {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 text-center bg-black/80 z-40">
                <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center text-red-500 mb-4">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
                </div>
                <p className="mb-6 font-medium max-w-xs">{error}</p>
                <Button onClick={onClose} variant="secondary">Voltar</Button>
            </div>
        )}

        <video 
            ref={videoRef}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${facingMode === 'user' ? 'transform -scale-x-100' : ''}`} // Mirror only front camera
            playsInline
            muted
        />

        {/* --- LIGHTING STATUS BADGE --- */}
        {!error && (
            <div className="absolute top-24 left-0 right-0 flex justify-center z-30 pointer-events-none pt-[env(safe-area-inset-top)]">
                <div className={`backdrop-blur-md border rounded-full px-4 py-1.5 flex items-center gap-2 shadow-lg transition-colors duration-300 ${
                    lightingStatus === 'GOOD' 
                    ? 'bg-black/30 border-green-500/50 text-green-400' 
                    : 'bg-black/60 border-red-500/50 text-red-400'
                }`}>
                    <div className={`w-2 h-2 rounded-full ${lightingStatus === 'GOOD' ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></div>
                    <span className="text-[10px] font-bold uppercase tracking-wide">{lightingMessage}</span>
                </div>
            </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Footer Controls - SAFE AREA FIX */}
      <div className="h-[calc(8rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-black flex items-center justify-around px-8 relative z-50">
         
         {/* Flash Button */}
         <button 
            onClick={toggleTorch}
            disabled={!hasTorch}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${torchEnabled ? 'bg-yellow-400 text-black shadow-[0_0_15px_rgba(250,204,21,0.5)]' : 'bg-white/10 text-white hover:bg-white/20'} disabled:opacity-30 disabled:cursor-not-allowed`}
         >
            <svg width="24" height="24" viewBox="0 0 24 24" fill={torchEnabled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
         </button>

         {/* Shutter Button */}
         <button 
            onClick={takePhoto}
            disabled={!isStreaming || lightingStatus !== 'GOOD'} 
            className={`w-20 h-20 rounded-full border-4 flex items-center justify-center group transition-all duration-300 ${
                lightingStatus === 'GOOD' 
                ? 'border-white active:scale-95 cursor-pointer opacity-100' 
                : 'border-white/20 opacity-50 cursor-not-allowed'
            }`}
         >
            <div className={`w-16 h-16 rounded-full transition-colors duration-300 border-2 border-black ${isStreaming ? (lightingStatus === 'GOOD' ? 'bg-white group-hover:bg-rose-500' : 'bg-gray-500') : 'bg-transparent'}`}></div>
         </button>

         {/* Camera Switch Button */}
         <button 
            onClick={toggleCamera}
            disabled={!isStreaming}
            className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors disabled:opacity-50"
         >
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 21H3v-5" />
             </svg>
         </button>

      </div>
    </div>
  );
};