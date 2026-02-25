import React from 'react';
import { useLanguage } from '../hooks/useLanguage';

interface TutorialBoxProps {
  children: React.ReactNode; 
  text: string;              
  isVisible: boolean;        
  step?: string;             
  onClose?: () => void;      
  onNext?: () => void;       
  align?: 'center' | 'left' | 'right'; // Controla o alinhamento horizontal
  className?: string; // Para ajustes de largura no container
}

export const TutorialBox: React.FC<TutorialBoxProps> = ({ 
    children, 
    text, 
    isVisible, 
    step, 
    onClose, 
    onNext,
    align = 'center',
    className = ''
}) => {
  const { t } = useLanguage();
  
  // Configuração de Posicionamento do Box
  const boxPositionClasses = {
    // MUDANÇA AQUI: 'left-0 right-0 mx-auto' força o centro absoluto usando margens,
    // o que é mais seguro contra overflow em telas pequenas do que translate-x-1/2
    center: "left-0 right-0 mx-auto",
    left: "left-0",
    right: "right-0" // Alinha a borda direita do box com a borda direita do filho
  };

  // Configuração de Posicionamento da Seta (Triângulo)
  // Ajuste Matemático de Pixels:
  // Botão padrão (w-16) = 64px. Centro = 32px.
  // Seta (w-4) = 16px. Centro = 8px.
  // Posição de Início = 32px - 8px = 24px.
  // Tailwind 'left-6' = 24px.
  const arrowPositionClasses = {
    center: "left-1/2 -translate-x-1/2",
    left: "left-6", // 24px from left
    right: "right-6" // 24px from right
  };

  return (
    // Adicionado className para permitir w-full ou w-16 quando necessário
    <div className={`relative inline-flex flex-col items-center justify-center ${className}`}>
      
      {isVisible && (
        <div className={`absolute bottom-full mb-4 w-64 z-[60] animate-fade-in-up cursor-default ${boxPositionClasses[align]}`}>
          
          {/* O Balão */}
          <div className="bg-rose-500 text-white p-4 rounded-2xl shadow-[0_10px_30px_-5px_rgba(244,63,94,0.5)] text-center relative border border-white/20 backdrop-blur-sm">
            
            {/* Cabeçalho */}
            {step && (
                <div className="flex justify-between items-center mb-2">
                     <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-200">{t('tutorial.tip')} {step}</span>
                     {onClose && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onClose(); }} 
                            className="w-5 h-5 flex items-center justify-center rounded-full bg-black/20 hover:bg-black/30 text-white transition-colors"
                        >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                     )}
                </div>
            )}

            <p className="text-sm font-medium leading-relaxed mb-4 text-white/95">
                {text}
            </p>
            
            {/* Botão de Ação */}
            {onNext && (
                <button 
                    onClick={(e) => { e.stopPropagation(); onNext(); }} 
                    className="w-full bg-white text-rose-600 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest shadow-sm hover:bg-rose-50 active:scale-95 transition-all"
                >
                    {step?.includes('4/4') ? t('tutorial.finish') : t('tutorial.next')}
                </button>
            )}

            {/* Seta (Triângulo) Dinâmica */}
            <div className={`absolute -bottom-2 w-4 h-4 bg-rose-500 rotate-45 border-b border-r border-rose-500/50 ${arrowPositionClasses[align]}`}></div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
};