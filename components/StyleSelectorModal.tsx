
import React, { useRef, useEffect, useState } from 'react';
import { STYLE_MENU } from '../data/styles_menu';
import { useLanguage } from '../hooks/useLanguage';
import { TranslationKey } from '../i18n/translations';

interface StyleSelectorModalProps {
    isOpen: boolean;
    onClose: () => void;
    selectedStyle: string;
    onSelect: (style: string) => void;
    userStylesLabel: string;
}

export const StyleSelectorModal: React.FC<StyleSelectorModalProps> = ({
    isOpen,
    onClose,
    selectedStyle,
    onSelect,
    userStylesLabel
}) => {
    const { t } = useLanguage();
    const modalRef = useRef<HTMLDivElement>(null);
    const [isAnimating, setIsAnimating] = useState(false);
    
    // Drag Logic Refs
    const dragStartY = useRef(0);
    const currentTranslateY = useRef(0);
    const isDragging = useRef(false);

    useEffect(() => {
        if (isOpen) {
            setIsAnimating(true);
            // Reset transform when opening
            if (modalRef.current) {
                modalRef.current.style.transform = 'translateY(0)';
            }
        }
    }, [isOpen]);

    // POINTER EVENTS FOR DRAGGING
    const handlePointerDown = (e: React.PointerEvent) => {
        // Prevent default to stop potential text selection or unwanted scrolling behaviors
        e.preventDefault();
        e.stopPropagation();
        
        const element = e.currentTarget as HTMLElement;
        element.setPointerCapture(e.pointerId);
        
        isDragging.current = true;
        dragStartY.current = e.clientY;
        
        if (modalRef.current) {
            modalRef.current.style.transition = 'none'; // Instant follow
        }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging.current) return;
        e.preventDefault();
        e.stopPropagation();

        const deltaY = e.clientY - dragStartY.current;
        
        // Only allow dragging down (positive deltaY)
        if (deltaY > 0) {
            currentTranslateY.current = deltaY;
            if (modalRef.current) {
                modalRef.current.style.transform = `translateY(${deltaY}px)`;
            }
        }
    };

    const handlePointerUp = (e: React.PointerEvent) => {
        if (!isDragging.current) return;
        
        isDragging.current = false;
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        
        const threshold = 100; // Pixels to drag down to trigger close

        if (currentTranslateY.current > threshold) {
            // Commit to Close
             if (modalRef.current) {
                modalRef.current.style.transition = 'transform 0.2s ease-out';
                modalRef.current.style.transform = 'translateY(100%)';
            }
            // Wait for animation then close
            setTimeout(() => {
                onClose();
                currentTranslateY.current = 0;
            }, 200);
        } else {
            // Snap Back to Top
            if (modalRef.current) {
                modalRef.current.style.transition = 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)';
                modalRef.current.style.transform = 'translateY(0px)';
            }
            currentTranslateY.current = 0;
        }
    };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in" 
            onClick={onClose}
        >
            <div 
                ref={modalRef}
                className={`bg-white dark:bg-[#1E1E1E] w-full max-w-[430px] rounded-t-[32px] p-6 pb-10 flex flex-col max-h-[85vh] shadow-2xl ${isAnimating ? 'animate-slide-up' : ''}`}
                onClick={(e) => e.stopPropagation()}
                onAnimationEnd={() => setIsAnimating(false)}
            >
                {/* Drag Handle & Header Area - Combined for larger hit target */}
                <div 
                    className="w-full flex flex-col items-center pt-2 pb-6 -mt-2 cursor-grab active:cursor-grabbing touch-none select-none"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                >
                    <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full mb-6 pointer-events-none"></div>
                    <h3 className="font-serif text-2xl text-center text-charcoal dark:text-white pointer-events-none">
                        Estilo do Look
                    </h3>
                </div>

                <div className="space-y-6 overflow-y-auto scrollbar-hide flex-1 overscroll-contain">
                    {/* Default Option */}
                    <button 
                        onClick={() => { onSelect(""); onClose(); }}
                        className={`w-full text-left p-4 rounded-xl border transition-all active:scale-[0.98] ${
                            selectedStyle === "" 
                            ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' 
                            : 'bg-white dark:bg-[#121212] border-gray-200 dark:border-gray-800'
                        }`}
                    >
                        <span className="block font-bold text-sm text-charcoal dark:text-white">Usar meu Padrão</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{userStylesLabel}</span>
                    </button>

                    {STYLE_MENU.map((category, catIdx) => (
                        <div key={catIdx}>
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3 px-1">{t(category.title as TranslationKey)}</h4>
                            <div className="space-y-3">
                                {category.options.map(opt => (
                                    <button 
                                        key={opt.id} 
                                        onClick={() => { onSelect(opt.id); onClose(); }}
                                        className={`w-full text-left p-4 rounded-xl border transition-all active:scale-[0.98] ${
                                            selectedStyle === opt.id 
                                            ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' 
                                            : 'bg-white dark:bg-[#121212] border-gray-200 dark:border-gray-800'
                                        }`}
                                    >
                                        <span className="block font-bold text-sm text-charcoal dark:text-white">{t(opt.label as TranslationKey)}</span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">{t(opt.description as TranslationKey)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
