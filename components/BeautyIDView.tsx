
import React, { useState, useRef } from 'react';
import { UserProfile } from '../types';
import { Button } from './Button';
import { processImageFile } from '../services/geminiService';
import { faceService } from '../services/FaceAnalysisService';
import { CameraView } from './CameraView';
import { STYLE_MENU, getStyleDetails } from '../data/styles_menu';
import { useLanguage } from '../hooks/useLanguage';
import { TranslationKey } from '../i18n/translations';

interface BeautyIDViewProps {
  currentProfile: UserProfile;
  onSave: (updatedProfile: UserProfile) => void;
  onBack: () => void;
}

export const BeautyIDView: React.FC<BeautyIDViewProps> = ({ currentProfile, onSave, onBack }) => {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile>(currentProfile);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isValidating, setIsValidating] = useState(false); // Validating state
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFaceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        // Use utility to convert/resize image
        const processedImage = await processImageFile(file);
        
        await processNewFaceImage(processedImage);
      } catch (e) {
          console.error("Error processing face image", e);
          alert("Erro ao processar imagem.");
      }
    }
    event.target.value = ''; // Reset input
  };

  const handleCameraCapture = async (imageData: string) => {
      setIsCameraOpen(false);
      await processNewFaceImage(imageData);
  };

  const processNewFaceImage = async (imageData: string) => {
    setIsValidating(true);
    
    // 1. Create Image Element for detection
    const imgElement = new Image();
    imgElement.src = imageData;
    
    try {
        await new Promise((resolve, reject) => {
            imgElement.onload = resolve;
            imgElement.onerror = reject;
        });

        // 2. Detect Face
        const hasFace = await faceService.detectFace(imgElement);

        if (!hasFace) {
            alert("Não detectamos um rosto nesta foto. Por favor, certifique-se de que o rosto esteja visível e bem iluminado.");
            setIsValidating(false);
            return;
        }

        // 3. Update the image immediately if valid
        // Reset faceShape to undefined so App.tsx knows to analyze it during the next generation flow
        let updated: UserProfile = { ...profile, referenceFace: imageData, faceShape: undefined };
        setProfile(updated);
        onSave(updated);
        setActiveModal(null); // Close modal if open

    } catch (e) {
        console.error("Validation error", e);
        alert("Erro ao validar o rosto na imagem.");
    } finally {
        setIsValidating(false);
    }
  };

  const handleUpdateAttribute = (key: keyof UserProfile, value: any) => {
    const updated = { ...profile, [key]: value };
    setProfile(updated);
    onSave(updated);
    setActiveModal(null); // Close modal
  };

  const handleStyleToggle = (value: string) => {
      const currentStyles = profile.styles || [];
      let newStyles: string[];

      if (currentStyles.includes(value)) {
          newStyles = currentStyles.filter(s => s !== value);
      } else {
          // Unlimited Selection
          newStyles = [...currentStyles, value];
      }
      setProfile({ ...profile, styles: newStyles });
  };

  const saveStyles = () => {
      onSave(profile); // Profile state is already updated locally via handleStyleToggle
      setActiveModal(null);
  };

  const skinTypeOptions = [
    { value: 'Dry', label: 'Dry / Seca', sub: 'Tight feeling / Repuxamento' },
    { value: 'Oily', label: 'Oily / Oleosa', sub: 'Shiny / Brilho intenso' },
    { value: 'Combination', label: 'Combination / Mista', sub: 'T-Zone Oil / Oleosidade T' },
    { value: 'Normal', label: 'Normal', sub: 'Balanced / Equilibrada' },
  ];

  const skillLevelOptions = [
    { value: 'Beginner', label: 'Beginner / Básica', sub: 'Essentials / Essencial' },
    { value: 'Intermediate', label: 'Intermediate / Curiosa', sub: 'Experimenting / Testando' },
    { value: 'Pro', label: 'Pro / Avançada', sub: 'Complex techniques / Complexo' },
  ];

  const undertoneOptions = [
    { value: 'Warm', label: 'Warm / Quente', sub: 'Golden / Dourado' },
    { value: 'Cool', label: 'Cool / Frio', sub: 'Pink-Blue / Rosado' },
    { value: 'Neutral', label: 'Neutral / Neutro', sub: 'Balanced / Equilibrado' },
    { value: 'Unknown', label: 'Unknown / Não sei', sub: 'Auto-detect / IA decide' },
  ];

  const faceShapeOptions = [
    { value: 'Oval', label: 'Oval', sub: 'Balanced / Equilibrado' },
    { value: 'Round', label: 'Round / Redondo', sub: 'Soft angles / Suave' },
    { value: 'Square', label: 'Square / Quadrado', sub: 'Strong jaw / Maxilar' },
    { value: 'Heart', label: 'Heart / Coração', sub: 'Wide forehead / Testa larga' },
    { value: 'Long', label: 'Long / Longo', sub: 'Elongated / Alongado' },
    { value: 'Diamond', label: 'Diamond / Diamante', sub: 'High cheekbones / Maçãs' },
  ];

  // RENDER MODAL CONTENT
  const renderModalContent = () => {
    if (!activeModal) return null;

    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={() => setActiveModal(null)}>
        <div className="bg-white dark:bg-dark-card w-full max-w-[430px] rounded-t-[32px] p-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] animate-slide-up transition-colors flex flex-col max-h-[85vh]" onClick={(e) => e.stopPropagation()}>
          <div className="w-12 h-1 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6 shrink-0"></div>
          
          <h3 className="font-serif text-2xl mb-6 text-center text-charcoal dark:text-white shrink-0">
            {activeModal === 'photoSource' && t('beauty_id.ref_face')}
            {activeModal === 'style' && t('beauty_id.style')}
            {activeModal === 'skinType' && t('beauty_id.skin')}
            {activeModal === 'skillLevel' && t('beauty_id.skill')}
            {activeModal === 'skinUndertone' && t('beauty_id.undertone')}
            {activeModal === 'faceShape' && t('beauty_id.shape')}
          </h3>

          <div className="space-y-3 overflow-y-auto scrollbar-hide flex-1">
             {activeModal === 'photoSource' && (
                 <div className="space-y-3">
                    {/* Removed hover:border-rose-300 */}
                    <button 
                        onClick={() => { setIsCameraOpen(true); setActiveModal(null); }}
                        className="w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface border-gray-200 dark:border-dark-border flex items-center gap-4 transition-colors animate-scale-in"
                    >
                        <div className="w-10 h-10 bg-rose-50 dark:bg-rose-900/20 rounded-full flex items-center justify-center text-rose-500">
                             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-sm text-charcoal dark:text-white">{t('beauty_id.btn_camera')}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Tirar uma nova foto agora</span>
                        </div>
                    </button>
                    
                    {/* Removed hover:border-rose-300 */}
                    <button 
                        onClick={() => { fileInputRef.current?.click(); setActiveModal(null); }}
                        className="w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface border-gray-200 dark:border-dark-border flex items-center gap-4 transition-colors animate-scale-in [animation-delay:100ms]"
                    >
                        <div className="w-10 h-10 bg-gray-50 dark:bg-white/5 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-300">
                             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-sm text-charcoal dark:text-white">{t('beauty_id.btn_gallery')}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Carregar foto existente</span>
                        </div>
                    </button>
                 </div>
             )}

             {activeModal === 'style' && (
                 <>
                    {STYLE_MENU.map((cat, i) => (
                        <div key={i} className="mb-6 animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-1">{t(cat.title as TranslationKey)}</h4>
                            <div className="space-y-3">
                                {cat.options.map(opt => {
                                    const isSelected = profile.styles?.includes(opt.id);
                                    return (
                                        <button 
                                            key={opt.id} 
                                            onClick={() => handleStyleToggle(opt.id)}
                                            className={`w-full text-left p-4 rounded-xl border transition-all duration-200 active:scale-95 flex items-center justify-between ${
                                                isSelected 
                                                ? 'bg-charcoal text-white border-charcoal shadow-md' 
                                                : 'bg-white dark:bg-dark-surface text-charcoal dark:text-gray-200 border-gray-200 dark:border-dark-border'
                                            }`}
                                        >
                                            <div className="flex-1 pr-4">
                                                <span className={`block font-bold text-sm mb-1 ${isSelected ? 'text-white' : 'text-charcoal dark:text-white'}`}>
                                                    {t(opt.label as TranslationKey)}
                                                </span>
                                                <span className={`block text-xs ${isSelected ? 'text-gray-300' : 'text-gray-500 dark:text-gray-400'}`}>
                                                    {t(opt.description as TranslationKey)}
                                                </span>
                                            </div>
                                            
                                            {/* Visual Checkbox Indicator */}
                                            <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                                isSelected 
                                                ? 'bg-white border-white text-charcoal' 
                                                : 'border-gray-300 dark:border-gray-600'
                                            }`}>
                                                {isSelected && (
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    <div className="sticky bottom-0 pt-4 bg-white dark:bg-dark-card border-t border-transparent">
                        <Button fullWidth onClick={saveStyles}>{t('beauty_id.save_selection')} ({profile.styles?.length || 0})</Button>
                    </div>
                 </>
             )}

             {activeModal === 'skinType' && skinTypeOptions.map((opt, i) => (
                 <button key={opt.value} onClick={() => handleUpdateAttribute('skinType', opt.value)} className={`w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface animate-fade-in-up ${profile.skinType === opt.value ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' : 'border-gray-200 dark:border-dark-border'}`} style={{ animationDelay: `${i * 50}ms` }}>
                    <span className="block font-bold text-sm text-charcoal dark:text-white">{opt.label}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{opt.sub}</span>
                 </button>
             ))}

             {activeModal === 'skillLevel' && skillLevelOptions.map((opt, i) => (
                 <button key={opt.value} onClick={() => handleUpdateAttribute('skillLevel', opt.value)} className={`w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface animate-fade-in-up ${profile.skillLevel === opt.value ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' : 'border-gray-200 dark:border-dark-border'}`} style={{ animationDelay: `${i * 50}ms` }}>
                    <span className="block font-bold text-sm text-charcoal dark:text-white">{opt.label}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{opt.sub}</span>
                 </button>
             ))}

             {/* SKIN UNDERTONE - WITH NEW EDUCATIONAL BOX */}
             {activeModal === 'skinUndertone' && (
                 <>
                    {/* Educational Box - Kept largely visual/pt for now, just header translated */}
                    <div className="mb-4 bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-4 animate-fade-in-up">
                        <div className="flex gap-3 mb-3">
                            <div className="w-10 h-10 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-charcoal dark:text-white shrink-0 shadow-sm">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
                            </div>
                            <div>
                                <h4 className="font-bold text-sm text-charcoal dark:text-white uppercase tracking-wider">Teste do Papel Branco</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                                    <span className="font-bold">Execução:</span> Segure um papel branco (A4) ao lado do rosto sob luz natural.
                                </p>
                            </div>
                        </div>
                        {/* Legend */}
                        <div className="space-y-2 pl-2">
                            <div className="flex items-start gap-2.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0"></div>
                                <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                                    <span className="font-bold text-charcoal dark:text-white">Quente:</span> Amarelada/Dourada.
                                </p>
                            </div>
                            <div className="flex items-start gap-2.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0"></div>
                                <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                                    <span className="font-bold text-charcoal dark:text-white">Fria:</span> Rosada/Azulada.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Options */}
                    {undertoneOptions.map((opt, i) => (
                        <button key={opt.value} onClick={() => handleUpdateAttribute('skinUndertone', opt.value)} className={`w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface animate-fade-in-up ${profile.skinUndertone === opt.value ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' : 'border-gray-200 dark:border-dark-border'}`} style={{ animationDelay: `${i * 50}ms` }}>
                            <span className="block font-bold text-sm text-charcoal dark:text-white">{opt.label}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">{opt.sub}</span>
                        </button>
                    ))}
                 </>
             )}

             {activeModal === 'faceShape' && faceShapeOptions.map((opt, i) => (
                 <button key={opt.value} onClick={() => handleUpdateAttribute('faceShape', opt.value)} className={`w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface animate-fade-in-up ${profile.faceShape === opt.value ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' : 'border-gray-200 dark:border-dark-border'}`} style={{ animationDelay: `${i * 50}ms` }}>
                    <span className="block font-bold text-sm text-charcoal dark:text-white">{opt.label}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{opt.sub}</span>
                 </button>
             ))}
          </div>
        </div>
      </div>
    );
  };

  if (isCameraOpen) {
      return <CameraView onCapture={handleCameraCapture} onClose={() => setIsCameraOpen(false)} />;
  }

  const stylesDisplay = profile.styles && profile.styles.length > 0 
    ? profile.styles.map(id => t(getStyleDetails(id).label as TranslationKey)).join(", ") 
    : (profile.style || 'Definir...');

  return (
    <div className="h-full flex flex-col bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-white transition-colors duration-300 absolute inset-0 w-full overflow-hidden">
      {/* Header - SAFE AREA FIX */}
      <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex items-center gap-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-dark-card shrink-0">
        {/* Removed hover:bg-gray-100 */}
        <button onClick={onBack} className="w-10 h-10 rounded-full flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
        <h1 className="font-serif text-xl font-bold flex-1">{t('beauty_id.title')}</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
        
        {/* NEW: Conditional Reminder */}
        {!profile.referenceFace && (
            <div className="bg-rose-100 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-2xl p-5 flex items-start gap-4 animate-fade-in shadow-sm">
                <div className="shrink-0 w-8 h-8 bg-rose-200 dark:bg-rose-800/50 rounded-full flex items-center justify-center text-rose-600 dark:text-rose-300 mt-0.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
                </div>
                <div>
                    <h3 className="font-bold text-sm text-rose-800 dark:text-rose-200 mb-1">{t('capture.config_id')}</h3>
                    <p className="text-xs text-rose-700 dark:text-rose-300/80 leading-relaxed">
                        {t('capture.config_id_desc')}
                    </p>
                </div>
            </div>
        )}

        {/* SECTION 1: REFERENCE FACE (CRITICAL) */}
        <div className="bg-white dark:bg-dark-card p-6 rounded-3xl shadow-sm border border-rose-100 dark:border-rose-900/30 text-center relative overflow-hidden animate-fade-in-up">
            <div className="mb-4">
                <h2 className="font-serif text-lg font-bold text-charcoal dark:text-white">{t('beauty_id.ref_face')}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {t('beauty_id.ref_face_desc')}
                </p>
            </div>
            
            <div className="relative w-32 h-32 mx-auto mb-4 group cursor-pointer" onClick={() => setActiveModal('photoSource')}>
                <div className={`w-full h-full rounded-full overflow-hidden border-4 border-[#D4AF37] shadow-lg relative ${isValidating ? 'opacity-50' : ''}`}>
                    {profile.referenceFace ? (
                        <img src={profile.referenceFace} alt="Reference" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full rounded-full bg-gray-100 dark:bg-dark-surface flex items-center justify-center">
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        </div>
                    )}
                </div>
                
                {isValidating && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                )}
                
                <div className="absolute bottom-0 right-0 w-10 h-10 bg-charcoal dark:bg-white text-white dark:text-black rounded-full flex items-center justify-center shadow-md border-2 border-white dark:border-dark-card animate-scale-in [animation-delay:200ms]">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                </div>
                <input 
                    type="file" 
                    ref={fileInputRef}
                    className="hidden" 
                    accept="image/*"
                    onChange={handleFaceUpload}
                />
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isValidating ? 'text-amber-500 animate-pulse' : 'text-rose-500'}`}>
                {isValidating ? t('beauty_id.validating') : (profile.referenceFace ? t('beauty_id.saved') : t('beauty_id.tap_add'))}
            </p>
        </div>

        {/* SECTION 2: MANUAL PREFERENCES */}
        <div className="opacity-100 animate-fade-in-up [animation-delay:150ms]">
            <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-bold text-charcoal dark:text-white">{t('beauty_id.manual_prefs')}</h2>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {/* FACE SHAPE BUTTON (NEW) */}
                {/* Removed hover:border-rose-300 */}
                <button onClick={() => setActiveModal('faceShape')} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-teal-50 dark:bg-teal-900/20 rounded-full flex items-center justify-center text-teal-500">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        </div>
                        <div className="text-left">
                            <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold">{t('beauty_id.shape')}</span>
                            <span className="block font-serif text-lg text-charcoal dark:text-white">
                                {profile.faceShape || 'Definir...'}
                            </span>
                        </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="gray" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg>
                </button>

                {/* STYLE BUTTON (Multi-Select) */}
                {/* Removed hover:border-rose-300 */}
                <button onClick={() => setActiveModal('style')} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4 overflow-hidden">
                        <div className="w-10 h-10 bg-rose-50 dark:bg-rose-900/20 rounded-full flex items-center justify-center text-rose-500 shrink-0">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                        </div>
                        <div className="text-left overflow-hidden">
                            <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold">{t('beauty_id.style')}</span>
                            <span className="block font-serif text-lg text-charcoal dark:text-white truncate">
                                {stylesDisplay}
                            </span>
                        </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="gray" strokeWidth="2" className="shrink-0"><path d="m9 18 6-6-6-6"/></svg>
                </button>

                {/* SKIN TYPE BUTTON */}
                {/* Removed hover:border-rose-300 */}
                <button onClick={() => setActiveModal('skinType')} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center text-blue-500">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>
                        </div>
                        <div className="text-left">
                            <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold">{t('beauty_id.skin')}</span>
                            <span className="block font-serif text-lg text-charcoal dark:text-white">{profile.skinType || 'Definir...'}</span>
                        </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="gray" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg>
                </button>

                {/* SKILL LEVEL BUTTON */}
                {/* Removed hover:border-rose-300 */}
                <button onClick={() => setActiveModal('skillLevel')} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/20 rounded-full flex items-center justify-center text-purple-500">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h10"/><path d="M9 4v16"/><path d="m3 9 3 3-3 3"/><path d="M14 8V7c0-1.1.9-2 2-2h6"/><path d="M14 12v4c0 1.1.9 2 2 2h6"/></svg>
                        </div>
                        <div className="text-left">
                            <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold">{t('beauty_id.skill')}</span>
                            <span className="block font-serif text-lg text-charcoal dark:text-white">{profile.skillLevel || 'Definir...'}</span>
                        </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="gray" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg>
                </button>

                {/* UNDERTONE BUTTON */}
                {/* Removed hover:border-rose-300 */}
                <button onClick={() => setActiveModal('skinUndertone')} className="bg-white dark:bg-dark-card p-4 rounded-2xl border border-gray-200 dark:border-dark-border shadow-sm flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/20 rounded-full flex items-center justify-center text-orange-500">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2"/><path d="M12 21v2"/><path d="M4.22 4.22l1.42 1.42"/><path d="M18.36 18.36l1.42 1.42"/><path d="M1 12h2"/><path d="M21 12h2"/><path d="M4.22 19.78l1.42-1.42"/><path d="M18.36 5.64l1.42-1.42"/></svg>
                        </div>
                        <div className="text-left">
                            <span className="block text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-bold">{t('beauty_id.undertone')}</span>
                            <span className="block font-serif text-lg text-charcoal dark:text-white">{profile.skinUndertone || 'Definir...'}</span>
                        </div>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="gray" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg>
                </button>
            </div>
        </div>

        {/* Modals */}
        {renderModalContent()}

      </div>
    </div>
  );
};
