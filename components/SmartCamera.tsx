import React, { useRef, useState, useEffect } from 'react';
import { faceService } from '../services/FaceAnalysisService';
import { VisagismData } from '../utils/visagismMath';

interface Props {
  onCaptureComplete: (image: string, data: VisagismData) => void;
  onClose?: () => void;
}

export default function SmartCamera({ onCaptureComplete, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>("");

  // 1. Iniciar Stream (Visualização)
  useEffect(() => {
    let stream: MediaStream | null = null;

    async function startStream() {
      try {
        // Pede a melhor resolução possível (Ideal para Visagismo)
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: "user", 
            width: { ideal: 1920 }, 
            height: { ideal: 1080 } 
          },
          audio: false
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Aguarda o vídeo carregar metadados para saber dimensões reais
          videoRef.current.onloadedmetadata = () => {
            setIsStreaming(true);
            videoRef.current?.play();
          };
        }
      } catch (err) {
        console.error("Erro na Câmara:", err);
        setError("Não foi possível acessar a câmera.");
      }
    }

    startStream();
    
    // Cleanup ao desmontar
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // 2. A Estratégia "Snapshot"
  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsProcessing(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // A. Sincronizar tamanho do canvas com a resolução REAL do vídeo
    // Isso garante que não perdemos píxeis na captura (videoWidth é a resolução do sensor)
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // B. Desenhar o frame exato
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Espelhar a imagem se for câmara frontal (UX padrão)
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // Reset da transformação
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // C. Gerar a Imagem para o MediaPipe
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const imgElement = new Image();
    imgElement.src = dataUrl;

    imgElement.onload = async () => {
      try {
        // D. Análise de Alta Precisão (Modo IMAGE)
        console.log("🔹 [SmartCamera] Iniciando análise de Snapshot...");
        const preciseData = await faceService.analyzeStaticImage(imgElement);

        if (preciseData) {
          console.log("✅ [SmartCamera] Dados Detetados:", preciseData);
          // Envia a foto E os dados matemáticos para o pai
          onCaptureComplete(dataUrl, preciseData);
        } else {
          alert("Rosto não detectado. Tente melhorar a iluminação.");
          setIsProcessing(false);
        }
      } catch (e) {
        console.error("Erro na análise:", e);
        setIsProcessing(false);
        alert("Ocorreu um erro ao processar a imagem.");
      }
    };
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center overflow-hidden">
      
      {/* Viewfinder (Vídeo) */}
      <video 
        ref={videoRef} 
        playsInline 
        muted 
        className={`absolute inset-0 w-full h-full object-cover transform -scale-x-100 transition-opacity duration-300 ${isProcessing ? 'opacity-50 blur-sm' : 'opacity-100'}`}
      />
      
      {/* Canvas Oculto (Motor de Captura) */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Header Controls */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-black/20 backdrop-blur-md flex items-center justify-center text-white border border-white/20"
        >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        <span className="font-serif text-white font-bold tracking-widest uppercase text-sm">
            High-Res Scan
        </span>
        <div className="w-10"></div>
      </div>

      {/* Overlay de Processamento */}
      {isProcessing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-30">
            <div className="w-16 h-16 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mb-4" />
            <span className="text-white font-medium text-sm bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
              Mapeando Geometria Facial...
            </span>
          </div>
      )}

      {/* Botão de Captura */}
      {!isProcessing && !error && (
        <div className="absolute bottom-12 z-20 flex flex-col items-center gap-4">
          <button 
            onClick={handleCapture}
            disabled={!isStreaming}
            className="w-20 h-20 bg-white rounded-full border-[6px] border-gray-200/50 shadow-xl active:scale-90 transition-transform flex items-center justify-center ring-2 ring-black/20"
            aria-label="Tirar Foto e Analisar"
          >
            <div className={`w-16 h-16 bg-white rounded-full border border-gray-300 ${isStreaming ? 'opacity-100' : 'opacity-50'}`} />
          </button>
          <p className="text-white/80 text-xs font-medium shadow-black drop-shadow-md">
              Toque para Analisar
          </p>
        </div>
      )}

      {/* Loading State Inicial */}
      {!isStreaming && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black z-10">
          <p className="text-white font-serif animate-pulse">Iniciando câmera...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-40 p-6 text-center">
              <p className="text-red-400 mb-4">{error}</p>
              <button onClick={onClose} className="px-4 py-2 bg-white text-black rounded-full">Voltar</button>
          </div>
      )}
    </div>
  );
}