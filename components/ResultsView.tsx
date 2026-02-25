
import React, { useState, useRef, useEffect } from 'react';
import { GeminiResponse, SavedLook } from '../types';
import { useLanguage } from '../hooks/useLanguage';
import { applyLanczos3 } from '../services/geminiService';

interface ResultsViewProps {
  data: GeminiResponse;
  generatedImage: string | null;
  originalImage: string;
  onReset: () => void;
  onBack: () => void; // NEW: Separate Back Action
  onGenerateImage: () => void;
  isGeneratingImage: boolean;
  onSave: (look: SavedLook) => void;
  onRemove: (lookId: string) => void;
  initialLookId?: string | null;
  isReferenceMode?: boolean; // NEW PROP
}

type SheetMode = 'full' | 'half' | 'mini';

export const ResultsView: React.FC<ResultsViewProps> = ({ 
    data, 
    generatedImage, 
    originalImage, 
    onReset,
    onBack,
    onGenerateImage, 
    isGeneratingImage,
    onSave,
    onRemove,
    initialLookId = null,
    isReferenceMode = false
}) => {
  const { t } = useLanguage();
  const [showOriginal, setShowOriginal] = useState(false);
  const [sheetMode, setSheetMode] = useState<SheetMode>('half');
  const [activeAccordion, setActiveAccordion] = useState<string | null>(null); 
  
  // Stores the ID of the saved look. If null, it's not saved.
  const [savedLookId, setSavedLookId] = useState<string | null>(initialLookId);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  
  // --- ZOOM & PAN STATE ---
  const [zoomState, setZoomState] = useState({ scale: 1, x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Refs for Dragging and Pinching (Image)
  const dragStart = useRef({ x: 0, y: 0, initialX: 0, initialY: 0 });
  const evCache = useRef<React.PointerEvent[]>([]);
  const prevDiff = useRef<number>(-1);

  // --- SHEET DRAG STATE ---
  const [isSheetDragging, setIsSheetDragging] = useState(false);
  const [sheetHeight, setSheetHeight] = useState<number | null>(null);
  const sheetDragStart = useRef({ y: e => e.clientY, initialHeight: 0 });
  const sheetRef = useRef<HTMLDivElement>(null);

  const currentImage = (generatedImage && !showOriginal) ? generatedImage : originalImage;
  const hasGenerated = !!generatedImage;
  
  // Check if comparison is possible (different images)
  const isComparisonAvailable = hasGenerated && generatedImage !== originalImage;

  // Reset zoom when image changes
  useEffect(() => {
    setZoomState({ scale: 1, x: 0, y: 0 });
  }, [currentImage]);

  // Close menus on click outside
  useEffect(() => {
      if (showDownloadMenu) {
          const handleClick = () => setShowDownloadMenu(false);
          document.addEventListener('click', handleClick);
          return () => document.removeEventListener('click', handleClick);
      }
  }, [showDownloadMenu]);

  // --- SHEET DRAG HANDLERS ---
  const handleSheetPointerDown = (e: React.PointerEvent) => {
      if (window.innerWidth >= 768) return; // Disable on desktop
      
      // Only allow drag if not clicking internal buttons (optional refinement, usually handle is safe)
      e.preventDefault();
      e.stopPropagation();
      
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      
      const currentH = sheetRef.current?.offsetHeight || 0;
      setIsSheetDragging(true);
      // @ts-ignore
      sheetDragStart.current = { y: e.clientY, initialHeight: currentH };
      setSheetHeight(currentH);
  };

  const handleSheetPointerMove = (e: React.PointerEvent) => {
      if (!isSheetDragging) return;
      e.preventDefault();
      e.stopPropagation();
      
      // @ts-ignore
      const deltaY = sheetDragStart.current.y - e.clientY; // Drag up = positive delta = increase height
      // @ts-ignore
      let newH = sheetDragStart.current.initialHeight + deltaY;
      
      // Constraints
      const maxH = window.innerHeight * 0.95;
      const minH = 100; // Allow dragging down to essentially just the footer height
      
      newH = Math.max(minH, Math.min(newH, maxH));
      setSheetHeight(newH);
  };

  const handleSheetPointerUp = (e: React.PointerEvent) => {
      if (!isSheetDragging) return;
      
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      setIsSheetDragging(false);
      
      if (sheetHeight) {
          // @ts-ignore
          const movedDistance = Math.abs(sheetHeight - sheetDragStart.current.initialHeight);
          
          // If it was a tap (minimal movement < 5px), toggle logic
          if (movedDistance < 5) {
              // Cycle: Mini -> Half -> Full -> Half
              if (sheetMode === 'mini') setSheetMode('half');
              else if (sheetMode === 'half') setSheetMode('full');
              else setSheetMode('half');
          } else {
              // Snap Logic - 3 Points
              const fullH = window.innerHeight * 0.92;
              const halfH = window.innerHeight * 0.45;
              const miniH = 110; // Height of footer + handle area roughly
              
              // Calculate distances to snap points
              const distToFull = Math.abs(sheetHeight - fullH);
              const distToHalf = Math.abs(sheetHeight - halfH);
              const distToMini = Math.abs(sheetHeight - miniH);
              
              // Determine closest snap point
              if (distToFull < distToHalf && distToFull < distToMini) {
                  setSheetMode('full');
              } else if (distToMini < distToFull && distToMini < distToHalf) {
                  setSheetMode('mini');
              } else {
                  setSheetMode('half');
              }
          }
      }
      setSheetHeight(null); // Release manual height override to let CSS classes take over
  };

  // Helper to get height class based on mode
  const getSheetHeightClass = () => {
      if (sheetMode === 'full') return 'h-[92vh]';
      if (sheetMode === 'half') return 'h-[45vh]';
      return 'h-[110px]'; // Mini mode: just enough for handle + footer buttons
  };

  // --- POINTER EVENTS (PAN & PINCH) ---

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    
    // Add to cache
    evCache.current.push(e);

    // If 1 pointer, setup Drag
    if (evCache.current.length === 1 && zoomState.scale > 1) {
        setIsDragging(true);
        dragStart.current = {
            x: e.clientX,
            y: e.clientY,
            initialX: zoomState.x,
            initialY: zoomState.y
        };
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    // Update event in cache
    const index = evCache.current.findIndex((cachedEv) => cachedEv.pointerId === e.pointerId);
    if (index > -1) {
        evCache.current[index] = e;
    }

    const container = containerRef.current;
    if (!container) return;

    // --- CASE 1: PINCH ZOOM (2 Pointers) ---
    if (evCache.current.length === 2) {
        // Calculate distance between two pointers
        const curDiff = Math.hypot(
            evCache.current[0].clientX - evCache.current[1].clientX,
            evCache.current[0].clientY - evCache.current[1].clientY
        );

        if (prevDiff.current > 0) {
            // Calculate scale change
            const delta = curDiff - prevDiff.current;
            const sensitivity = 0.005; // Adjust zoom speed
            
            setZoomState(prev => {
                const newScale = Math.min(Math.max(1, prev.scale + delta * sensitivity), 5);
                // If zooming out to 1, reset position
                if (newScale <= 1) return { scale: 1, x: 0, y: 0 };
                
                // Calculate limits based on new scale to keep image within bounds
                const limitX = 50 * (newScale - 1);
                const limitY = 50 * (newScale - 1);
                
                return { 
                    ...prev, 
                    scale: newScale,
                    x: Math.max(-limitX, Math.min(limitX, prev.x)),
                    y: Math.max(-limitY, Math.min(limitY, prev.y))
                };
            });
        }
        // Cache current distance for next move
        prevDiff.current = curDiff;
        
        // Disable dragging during pinch
        setIsDragging(false); 
        return;
    }

    // --- CASE 2: PAN (1 Pointer + Zoomed In) ---
    if (evCache.current.length === 1 && isDragging && zoomState.scale > 1) {
        e.preventDefault();
        const deltaXPixels = e.clientX - dragStart.current.x;
        const deltaYPixels = e.clientY - dragStart.current.y;

        // Convert pixels to percentages relative to container size
        const deltaXPercent = (deltaXPixels / container.offsetWidth) * 100;
        const deltaYPercent = (deltaYPixels / container.offsetHeight) * 100;

        setZoomState(prev => {
            const rawX = dragStart.current.initialX + deltaXPercent;
            const rawY = dragStart.current.initialY + deltaYPercent;
            
            // Calculate limits: Max deviation from center (0,0) allowed
            // At scale 1, limit is 0. At scale 2, limit is 50%.
            const limitX = 50 * (prev.scale - 1);
            const limitY = 50 * (prev.scale - 1);

            return {
                ...prev,
                x: Math.max(-limitX, Math.min(limitX, rawX)),
                y: Math.max(-limitY, Math.min(limitY, rawY))
            };
        });
    }
  };

  const removePointer = (e: React.PointerEvent) => {
    const index = evCache.current.findIndex((cachedEv) => cachedEv.pointerId === e.pointerId);
    if (index > -1) {
        evCache.current.splice(index, 1);
    }
    
    // Reset pinch tracking
    if (evCache.current.length < 2) {
        prevDiff.current = -1;
    }
    
    // Reset drag if no pointers left
    if (evCache.current.length === 0) {
        setIsDragging(false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    removePointer(e);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent) => {
      // Allow zooming with wheel if hovered
      if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
        const zoomSensitivity = -0.002;
        
        setZoomState(prev => {
            const newScale = Math.min(Math.max(1, prev.scale + e.deltaY * zoomSensitivity), 5);
            
            if (newScale <= 1) {
                return { scale: 1, x: 0, y: 0 };
            }
            
            // Clamp Position on Wheel Zoom to avoid flying off
            const limitX = 50 * (newScale - 1);
            const limitY = 50 * (newScale - 1);
            
            return { 
                ...prev, 
                scale: newScale,
                x: Math.max(-limitX, Math.min(limitX, prev.x)),
                y: Math.max(-limitY, Math.min(limitY, prev.y))
            };
        });
      }
  };

  const handleMainAction = () => {
      if (!hasGenerated) {
          onGenerateImage();
      } else {
          setShowOriginal(!showOriginal);
      }
  };

  const handleToggleSave = () => {
      if (savedLookId) {
          // ALREADY SAVED -> REMOVE
          onRemove(savedLookId);
          setSavedLookId(null);
      } else {
          // NOT SAVED -> SAVE
          const imageToSave = generatedImage || originalImage;
          const today = new Date();
          const dateString = today.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }); 
          const isAIResult = !!generatedImage; 
          
          const newId = `${Date.now()}`;

          const newLook: SavedLook = {
              id: newId,
              title: data.look_name,
              date: dateString,
              image: imageToSave,
              aspect: 'aspect-[3/4]', 
              isGenerated: isAIResult,
              fullAnalysis: data 
          };

          onSave(newLook);
          setSavedLookId(newId);
      }
  };

  const handleDownloadAction = async (withWatermark: boolean) => {
      if (!currentImage || isDownloading) return;
      
      setIsDownloading(true);
      setShowDownloadMenu(false); // Close menu

      try {
          // Apply Upscale before saving to device, optionally adding watermark
          const highResImage = await applyLanczos3(currentImage, 2, withWatermark);
          
          const link = document.createElement('a');
          link.href = highResImage;
          link.download = `MakeMatch_${data.look_name.replace(/\s+/g, '_')}_${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      } catch (e) {
          console.error("Download failed", e);
      } finally {
          setIsDownloading(false);
      }
  };

  const toggleDownloadMenu = (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowDownloadMenu(!showDownloadMenu);
  };

  const handleShare = async () => {
    // Placeholder function for Sharing Logic
    // Configure Web Share API here later
    console.log("Share button clicked");
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      if (window.innerWidth >= 768) return; 
      const scrollTop = e.currentTarget.scrollTop;
      // If trying to scroll content, allow expanding to full
      if (scrollTop > 20 && sheetMode !== 'full' && !isSheetDragging) setSheetMode('full');
      // If at top, allow collapsing to half (user has to drag handle for mini)
      if (scrollTop === 0 && sheetMode === 'full' && !isSheetDragging) setSheetMode('half');
  };

  const toggleAccordion = (key: string) => {
      setActiveAccordion(activeAccordion === key ? null : key);
  };

  const tutorialSections = [
      { key: 'face', label: t('results.face'), icon: '✨' },
      { key: 'eyes', label: t('results.eyes'), icon: '👁️' },
      { key: 'brows', label: t('results.brows'), icon: '🤨' },
      { key: 'lips', label: t('results.lips'), icon: '💋' },
  ] as const;

  // Determine if we should hide UI elements because of zoom
  const isZoomedIn = zoomState.scale > 1.1;
  const isSaved = !!savedLookId;

  return (
    <div className="fixed inset-0 bg-[#FDFBF7] dark:bg-black flex flex-col md:flex-row z-50 transition-colors h-[100dvh] w-full overflow-hidden">
      
      {/* --- 1. TOP NAVIGATION (SAFE AREA FIX) --- */}
      <div className={`absolute top-0 left-0 right-0 z-30 p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] pointer-events-none md:fixed md:w-1/2 flex justify-between items-start transition-opacity duration-300 ${isZoomedIn ? 'opacity-0' : 'opacity-100'}`}>
        <button 
            onClick={onBack}
            // Removed hover:bg-white
            className="pointer-events-auto flex items-center justify-center w-10 h-10 text-gray-600 bg-white/50 dark:bg-black/50 dark:text-white backdrop-blur-md rounded-full transition-colors shadow-sm"
        >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
        </button>
      </div>

      {/* --- 2. MAIN IMAGE AREA (LEFT ON DESKTOP) --- */}
      <div 
        ref={containerRef}
        className="absolute top-0 left-0 w-full h-[100dvh] md:h-full md:w-1/2 md:relative bg-[#F5F5F5] dark:bg-[#121212] z-0 overflow-hidden transition-colors duration-500 touch-none select-none"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'none' }}
      >
        <img 
            key={currentImage}
            src={currentImage} 
            alt="Look Result" 
            draggable={false} // Prevent browser image drag behavior
            className={`w-full h-full object-center transition-transform duration-100 ease-linear object-contain ${isGeneratingImage ? 'blur-sm scale-95 opacity-80' : ''}`}
            style={{ 
                transform: `translate(${zoomState.x}%, ${zoomState.y}%) scale(${zoomState.scale})`,
                cursor: zoomState.scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                transformOrigin: 'center center'
            }}
        />
        
        {/* Loading Overlay */}
        {isGeneratingImage && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-20 pointer-events-none">
                <div className="w-12 h-12 border-4 border-white/30 border-t-rose-500 rounded-full animate-spin mb-3"></div>
                <span className="text-white text-xs font-bold uppercase tracking-widest animate-pulse">{t('results.processing')}</span>
            </div>
        )}

        {/* CONTROLS OVERLAY */}
        {/* Hidden when sheet is full */}
        <div className={`absolute bottom-36 right-6 md:bottom-10 md:right-10 flex flex-col items-end gap-3 transition-opacity duration-300 ${sheetMode === 'full' || isZoomedIn ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
            
            {/* Toggle Badge - Only show if comparison is available (different images) */}
            {isComparisonAvailable && !isGeneratingImage && (
                <div className="bg-white/80 dark:bg-black/80 backdrop-blur-md px-4 py-1.5 rounded-full border border-white dark:border-gray-700 shadow-sm animate-fade-in pointer-events-none">
                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-charcoal dark:text-white">
                        {showOriginal ? t('results.view_original') : t('results.view_make')}
                    </span>
                </div>
            )}
        </div>
      </div>

      {/* --- 3. BOTTOM SHEET CARD --- */}
      {/* Added `translate-y-[90%]` conditional to hide sheet when zoomed in */}
      <div 
        ref={sheetRef}
        className={`absolute bottom-0 left-0 w-full md:w-1/2 md:right-0 md:left-auto md:top-0 md:h-full bg-white dark:bg-dark-card rounded-t-[32px] md:rounded-none shadow-[0_-10px_40px_rgba(0,0,0,0.1)] md:shadow-none flex flex-col z-20 transition-all ease-in-out ${isSheetDragging ? 'duration-0' : 'duration-300'} ${getSheetHeightClass()} md:h-full ${isZoomedIn ? 'translate-y-[90%] md:translate-y-0 opacity-50 md:opacity-100' : 'translate-y-0 opacity-100'} border-l border-gray-100 dark:border-gray-800`}
        style={{ height: sheetHeight ? `${sheetHeight}px` : undefined }}
      >
        
        {/* Drag Handle Visual - CLICKABLE TOGGLE */}
        <div 
            className="w-full flex justify-center py-6 shrink-0 cursor-grab active:cursor-grabbing bg-white dark:bg-dark-card rounded-t-[32px] md:hidden touch-none active:bg-gray-50 dark:active:bg-white/5 transition-colors z-30"
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            onPointerCancel={handleSheetPointerUp}
        >
            <div className="w-12 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full pointer-events-none"></div>
        </div>

        {/* Scrollable Content */}
        <div 
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto px-8 pt-0 md:pt-16 pb-24 md:pb-32 scrollbar-hide overscroll-contain"
        >
            
            {/* Header */}
            <div className="text-center mb-8">
                {isReferenceMode && (
                     <div className="inline-block mb-3 px-3 py-1 bg-charcoal dark:bg-white/10 rounded-full">
                        <span className="text-[10px] font-bold text-white uppercase tracking-widest">{t('capture.title_ref')}</span>
                     </div>
                )}
                <h1 className="font-serif text-3xl md:text-5xl text-charcoal dark:text-white font-medium mb-3 leading-tight">
                    {data.look_name}
                </h1>
                {!isReferenceMode && (
                    <div className="flex justify-center gap-1.5">
                        {[1,2,3,4,5].map(i => (
                            <svg key={i} width="18" height="18" viewBox="0 0 24 24" fill="#EC4899" stroke="none">
                                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                            </svg>
                        ))}
                    </div>
                )}
            </div>

            {/* Verdict */}
            <div className="mb-10 max-w-lg mx-auto text-center md:text-left">
                <h3 className="font-serif text-xl font-bold text-charcoal dark:text-white mb-3">{t('results.verdict')}</h3>
                <p className="text-base text-gray-600 dark:text-gray-400 leading-relaxed font-light">
                    {data.reasoning}
                </p>
            </div>

            {/* Accordion */}
            <div className="mb-10 max-w-lg mx-auto">
                <h3 className="font-serif text-xl font-bold text-charcoal dark:text-white mb-4">{t('results.tutorial')}</h3>
                <div className="space-y-4">
                    {tutorialSections.map((section) => {
                        // @ts-ignore
                        const stepData = data.tutorial[section.key];
                        if (!stepData) return null;
                        const isOpen = activeAccordion === section.key;

                        // Removed md:hover:border-rose-100 active:border-rose-100
                        return (
                            <div key={section.key} className={`rounded-2xl border transition-all duration-300 overflow-hidden ${isOpen ? 'border-rose-200 bg-rose-50/30 dark:bg-rose-900/10 dark:border-rose-800' : 'border-gray-100 dark:border-dark-border bg-white dark:bg-dark-surface'}`}>
                                <button 
                                    onClick={() => toggleAccordion(section.key)}
                                    className="w-full p-5 flex items-center justify-between text-left"
                                >
                                    <div className="flex items-center gap-4">
                                        <span className="text-2xl">{section.icon}</span>
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">{section.label}</span>
                                            <span className="block text-sm font-bold text-rose-900 dark:text-rose-300 uppercase leading-tight mt-0.5">
                                                {stepData.technique_name}
                                            </span>
                                        </div>
                                    </div>
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isOpen ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rotate-180' : 'bg-gray-50 dark:bg-white/5 text-gray-400'}`}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m6 9 6 6 6-6"/>
                                        </svg>
                                    </div>
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-6 pt-0 animate-fade-in">
                                        <div className="h-px w-full bg-rose-100 dark:bg-rose-900/30 mb-4"></div>
                                        
                                        {/* FIX: whitespace-pre-line ensures newlines from AI are respected */}
                                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-light whitespace-pre-line">
                                            {stepData.step_by_step}
                                        </p>
                                        {stepData.color_palette && stepData.color_palette.length > 0 && (
                                            <div className="mt-4 pt-4 border-t border-dashed border-rose-100 dark:border-rose-900/30">
                                                <span className="text-[10px] text-gray-400 uppercase font-bold block mb-2">{t('results.palette')}</span>
                                                <div className="flex gap-2">
                                                    {stepData.color_palette.map((colorItem: any, idx: number) => {
                                                        const hex = typeof colorItem === 'string' ? colorItem : colorItem.hex;
                                                        const name = typeof colorItem === 'string' ? '' : colorItem.name;
                                                        
                                                        return (
                                                            <div key={idx} className="group relative">
                                                                <div 
                                                                    className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm" 
                                                                    style={{ backgroundColor: hex }}
                                                                ></div>
                                                                {name && (
                                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none transition-opacity z-10">
                                                                        {name}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="mb-4 p-5 bg-gray-50 dark:bg-dark-surface rounded-2xl max-w-lg mx-auto border border-gray-100 dark:border-dark-border">
                <h4 className="font-bold text-xs uppercase text-gray-400 mb-3 flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-rose-500"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    {t('results.avoid')}
                </h4>
                
                {data.avoid_list && data.avoid_list.length > 0 ? (
                    <div className="space-y-3">
                        {data.avoid_list.map((item, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                                <span className="text-rose-500 mt-1">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                                </span>
                                <p className="text-sm text-gray-600 dark:text-gray-300 leading-snug">{item}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-600 dark:text-gray-400">{data.products_to_avoid}</p>
                )}
            </div>
        </div>

        {/* --- 4. FOOTER ACTIONS (SAFE AREA FIX) --- */}
        <div className="absolute bottom-0 left-0 w-full bg-white dark:bg-dark-card border-t border-gray-100 dark:border-dark-border px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6 flex items-center gap-4 z-30 shadow-[0_-5px_10px_rgba(0,0,0,0.02)]">
            
            <div className="flex items-center gap-5 md:gap-8 mr-auto">
                
                {/* 1. SALVAR (Esquerda) */}
                <button 
                    onClick={handleToggleSave}
                    className="flex flex-col items-center justify-center gap-1 group active:scale-95 transition-all"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" className={`${isSaved ? 'text-rose-500' : 'text-charcoal dark:text-gray-200'} transition-colors`}>
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                    <span className={`text-[9px] font-bold uppercase tracking-wide ${isSaved ? 'text-rose-500' : 'text-charcoal dark:text-gray-200'}`}>
                        {isSaved ? t('results.saved') : t('results.save')}
                    </span>
                </button>

                {/* 2. NOVO (Centro) */}
                <button onClick={onReset} className="flex flex-col items-center justify-center gap-1 group active:scale-95 transition-all">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-charcoal dark:text-gray-200 transition-colors">
                        <path d="M23 4v6h-6"></path>
                        <path d="M1 20v-6h6"></path>
                        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
                    </svg>
                    <span className="text-[9px] font-bold text-charcoal dark:text-gray-200 uppercase tracking-wide">{t('results.new')}</span>
                </button>
                
                {/* 3. DOWNLOAD (DEVICE) */}
                <div className="relative">
                    <button 
                        onClick={toggleDownloadMenu}
                        disabled={!currentImage || isDownloading}
                        className="flex flex-col items-center justify-center gap-1 group active:scale-95 transition-all disabled:opacity-50"
                    >
                        {isDownloading ? (
                            <div className="w-5 h-5 border-2 border-charcoal dark:border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-charcoal dark:text-gray-200 transition-colors">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                <polyline points="7 10 12 15 17 10"></polyline>
                                <line x1="12" y1="15" x2="12" y2="3"></line>
                            </svg>
                        )}
                        <span className="text-[9px] font-bold text-charcoal dark:text-gray-200 uppercase tracking-wide">{t('results.download')}</span>
                    </button>

                    {/* Download Options Menu */}
                    {showDownloadMenu && (
                        <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-800 rounded-xl shadow-xl w-48 overflow-hidden animate-fade-in-up z-50">
                            <button 
                                onClick={() => handleDownloadAction(false)}
                                className="w-full text-left px-4 py-3 text-xs font-bold text-charcoal dark:text-white hover:bg-gray-50 dark:hover:bg-white/10 border-b border-gray-100 dark:border-white/5 transition-colors"
                            >
                                {t('results.download_clean')}
                            </button>
                            <button 
                                onClick={() => handleDownloadAction(true)}
                                className="w-full text-left px-4 py-3 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/10 transition-colors"
                            >
                                {t('results.download_watermark')}
                            </button>
                            {/* Little triangle arrow pointing down */}
                            <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white dark:bg-dark-card border-b border-r border-gray-100 dark:border-gray-800 rotate-45"></div>
                        </div>
                    )}
                </div>
            </div>

            {/* 4. VER EM MIM (Botão Grande da Direita) */}
            <div className="flex-1 md:flex-none flex justify-end">
                {/* Only show if we haven't generated yet OR if we have generated and the image is different (comparison possible) */}
                {(!hasGenerated || isComparisonAvailable) && (
                    <button 
                        onClick={handleMainAction}
                        disabled={isGeneratingImage}
                        className={`h-12 px-6 rounded-full flex items-center justify-center font-bold text-xs uppercase tracking-widest shadow-lg active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed max-w-[200px] w-full md:w-auto ${
                            isReferenceMode && !hasGenerated 
                            ? 'bg-charcoal dark:bg-white text-white dark:text-black shadow-gray-400/30' 
                            : 'bg-[#EC4899] text-white shadow-rose-200 dark:shadow-none'
                        }`}
                    >
                        {isGeneratingImage ? (
                            <span className="animate-pulse">{isReferenceMode ? '...' : t('results.processing')}</span>
                        ) : (
                            hasGenerated 
                                ? (showOriginal ? t('results.view_make') : t('results.view_original'))
                                : (isReferenceMode ? t('results.try_on_modal') : t('results.view_me'))
                        )}
                    </button>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}
