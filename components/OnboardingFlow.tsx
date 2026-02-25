
import React, { useState, useEffect, useRef } from 'react';
import { UserProfile } from '../types';
import { Button } from './Button';
import { Logo } from './Logo';
import { STYLE_MENU } from '../data/styles_menu';
import { processImageFile } from '../services/geminiService';
import { CameraView } from './CameraView';
import { useLanguage } from '../hooks/useLanguage';
import { TranslationKey } from '../i18n/translations';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void;
  onBack: () => void;
  initialProfile?: UserProfile; 
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete, onBack, initialProfile }) => {
  const { t } = useLanguage();
  const [step, setStep] = useState<number>(0);
  const [profile, setProfile] = useState<UserProfile>({});
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Initialize state if editing
  useEffect(() => {
    if (initialProfile) {
        setProfile(initialProfile);
    }
  }, [initialProfile]);

  // Scroll to top whenever step changes
  useEffect(() => {
    if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
    }
  }, [step]);

  const styleOptionsFlat = STYLE_MENU.flatMap(cat => 
    cat.options.map(opt => ({ 
        value: opt.id, 
        label: opt.label, 
        sub: opt.description, 
        category: cat.title 
    }))
  );

  const questions = [
    {
        id: 'STYLE',
        title: t('onboarding.step1_title'), 
        description: t('onboarding.step1_desc'), 
        type: 'multi-select', 
        options: styleOptionsFlat
    },
    {
      id: 'SKIN_TYPE',
      title: t('onboarding.step2_title'),
      type: 'list',
      options: [
        { value: 'Dry', label: t('onboarding.skin.dry'), sub: t('onboarding.skin.dry_desc') },
        { value: 'Oily', label: t('onboarding.skin.oily'), sub: t('onboarding.skin.oily_desc') },
        { value: 'Combination', label: t('onboarding.skin.combo'), sub: t('onboarding.skin.combo_desc') },
        { value: 'Normal', label: t('onboarding.skin.normal'), sub: t('onboarding.skin.normal_desc') },
      ]
    },
    {
      id: 'SKILL_LEVEL',
      title: t('onboarding.step3_title'),
      type: 'list',
      options: [
        { value: 'Beginner', label: t('onboarding.skill.beginner'), sub: t('onboarding.skill.beginner_desc') },
        { value: 'Intermediate', label: t('onboarding.skill.inter'), sub: t('onboarding.skill.inter_desc') },
        { value: 'Pro', label: t('onboarding.skill.pro'), sub: t('onboarding.skill.pro_desc') },
      ]
    },
    {
      id: 'UNDERTONE',
      title: t('onboarding.step4_title'),
      type: 'list',
      options: [
        { value: 'Warm', label: t('onboarding.undertone.warm'), sub: t('onboarding.undertone.warm_desc') },
        { value: 'Cool', label: t('onboarding.undertone.cool'), sub: t('onboarding.undertone.cool_desc') },
        { value: 'Neutral', label: t('onboarding.undertone.neutral'), sub: t('onboarding.undertone.neutral_desc') },
        { value: 'Unknown', label: t('onboarding.undertone.unknown'), sub: t('onboarding.undertone.unknown_desc') },
      ]
    },
    {
        id: 'REFERENCE_PHOTO',
        title: t('onboarding.step5_title'), 
        type: 'photo_upload',
        description: t('onboarding.step5_desc'),
        options: [] 
    }
  ];

  const handleSelect = (key: keyof UserProfile, value: any) => {
    // Legacy single select handling
    const updatedProfile = { ...profile, [key]: value };
    setProfile(updatedProfile);

    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      onComplete(updatedProfile);
    }
  };

  const handleMultiSelectToggle = (value: string) => {
      const currentStyles = profile.styles || [];
      let newStyles: string[];

      if (currentStyles.includes(value)) {
          newStyles = currentStyles.filter(s => s !== value);
      } else {
          // Unlimited selection
          newStyles = [...currentStyles, value];
      }

      setProfile(prev => ({ ...prev, styles: newStyles }));
  };

  const handleNextStep = () => {
      if (step < questions.length - 1) {
          setStep(step + 1);
      } else {
          onComplete(profile);
      }
  };

  const handleCameraCapture = (imageData: string) => {
      setProfile({ ...profile, referenceFace: imageData });
      setIsCameraOpen(false);
  };

  const handleFinish = () => {
      onComplete(profile);
  };

  // IF CAMERA OPEN, RENDER CAMERA VIEW
  if (isCameraOpen) {
      return <CameraView onCapture={handleCameraCapture} onClose={() => setIsCameraOpen(false)} />;
  }

  const currentQuestion = questions[step];
  const progress = ((step + 1) / questions.length) * 100;

  // stepKeyMap needs to handle 'styles' for the first step if it's multi-select
  const stepKeyMap: (keyof UserProfile)[] = ['styles', 'skinType', 'skillLevel', 'skinUndertone', 'referenceFace'];
  const currentKey = stepKeyMap[step];

  const renderContent = () => {
      // --- MULTI SELECT (STYLES) - IMPROVED UI WITH CHECKBOXES ---
      if (currentQuestion.type === 'multi-select') {
          return (
              <div className="flex flex-col h-full animate-fade-in-up">
                  <div className="mb-8 space-y-6">
                    {STYLE_MENU.map((category, catIdx) => (
                        <div key={catIdx}>
                            <h4 className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3 px-1 flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-rose-400"></span>
                                {t(category.title as TranslationKey)}
                            </h4>
                            <div className="space-y-3">
                                {category.options.map((option) => {
                                    const isSelected = (profile.styles || []).includes(option.id);
                                    // Removed hover:border-rose-200
                                    return (
                                        <button
                                            key={option.id}
                                            onClick={() => handleMultiSelectToggle(option.id)}
                                            className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 active:scale-[0.98] group flex items-start gap-4 ${
                                                isSelected 
                                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-900/20 shadow-sm' 
                                                : 'border-transparent bg-white dark:bg-dark-card shadow-sm'
                                            }`}
                                        >
                                            {/* Custom Checkbox */}
                                            {/* Removed group-hover:border-rose-300 */}
                                            <div className={`mt-1 w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                                isSelected 
                                                ? 'bg-rose-500 border-rose-500' 
                                                : 'border-gray-200 dark:border-gray-700 bg-transparent'
                                            }`}>
                                                {isSelected && (
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="animate-scale-in">
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                            </div>

                                            <div className="flex-1">
                                                <span className={`block font-bold text-sm mb-1 ${isSelected ? 'text-rose-900 dark:text-rose-100' : 'text-charcoal dark:text-white'}`}>
                                                    {t(option.label as TranslationKey)}
                                                </span>
                                                <span className={`block text-xs leading-relaxed ${isSelected ? 'text-rose-800/70 dark:text-rose-200/70' : 'text-gray-500 dark:text-gray-400'}`}>
                                                    {t(option.description as TranslationKey)}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                  </div>
                  
                  <div className="sticky bottom-0 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-rose-50 via-rose-50 to-transparent dark:from-black dark:via-black pt-4 mt-auto">
                      <Button 
                        fullWidth 
                        onClick={handleNextStep} 
                        disabled={!profile.styles || profile.styles.length === 0}
                      >
                          {t('onboarding.continue')} ({profile.styles?.length || 0})
                      </Button>
                  </div>
              </div>
          );
      }

      if (currentQuestion.type === 'photo_upload') {
          return (
              <div className="flex flex-col items-center justify-center flex-1 py-4 animate-fade-in-up">
                  {/* Instructions Box - CLINICAL UPDATE */}
                  {!profile.referenceFace && (
                    <div className="w-full space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                             <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-3 flex flex-col items-center text-center">
                                 <div className="w-10 h-10 bg-green-100 dark:bg-green-800 rounded-full flex items-center justify-center mb-2 text-green-600 dark:text-green-300">
                                     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                 </div>
                                 <span className="text-xs font-bold text-green-700 dark:text-green-400 uppercase tracking-wide">{t('onboarding.photo.ideal')}</span>
                                 <span className="text-[10px] text-green-600 dark:text-green-500 leading-tight mt-1">{t('onboarding.photo.ideal_desc')}</span>
                             </div>
                             <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-xl p-3 flex flex-col items-center text-center">
                                 <div className="w-10 h-10 bg-red-100 dark:bg-red-800 rounded-full flex items-center justify-center mb-2 text-red-600 dark:text-red-300">
                                     <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                                 </div>
                                 <span className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wide">{t('onboarding.photo.avoid')}</span>
                                 <span className="text-[10px] text-red-600 dark:text-red-500 leading-tight mt-1">{t('onboarding.photo.avoid_desc')}</span>
                             </div>
                        </div>
                        <div className="bg-white dark:bg-dark-card border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
                            <ul className="space-y-4">
                                <li className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-white/5 flex items-center justify-center text-rose-500 shrink-0 mt-0.5">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>
                                    </div>
                                    <div className="flex-1">
                                        <strong className="block text-xs font-bold text-charcoal dark:text-gray-200 uppercase tracking-wide mb-0.5">{t('onboarding.photo.zero_makeup')}</strong>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">{t('onboarding.photo.zero_makeup_desc')}</p>
                                    </div>
                                </li>
                                <li className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-white/5 flex items-center justify-center text-rose-500 shrink-0 mt-0.5">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5z"/><path d="M9 7h6"/><path d="M9 17h6"/><path d="M7 12h10"/></svg>
                                    </div>
                                    <div className="flex-1">
                                        <strong className="block text-xs font-bold text-charcoal dark:text-gray-200 uppercase tracking-wide mb-0.5">{t('onboarding.photo.clear_face')}</strong>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">{t('onboarding.photo.clear_face_desc')}</p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                  )}

                  {profile.referenceFace && (
                      <div className="relative w-40 h-40 rounded-full bg-gray-100 dark:bg-dark-card border-4 border-dashed border-rose-200 dark:border-rose-900/50 flex items-center justify-center mb-8 overflow-hidden shrink-0 mt-8 animate-scale-in">
                          <img src={profile.referenceFace} alt="Reference" className="w-full h-full object-cover" />
                      </div>
                  )}

                  <div className="w-full mb-8 mt-8">
                      {/* Removed hover:opacity-90 */}
                      <button 
                        onClick={() => setIsCameraOpen(true)}
                        className="w-full py-5 bg-charcoal dark:bg-white text-white dark:text-black rounded-2xl flex items-center justify-center gap-3 shadow-lg transition-all active:scale-95 group"
                      >
                          <div className="w-8 h-8 rounded-full bg-white/20 dark:bg-black/10 flex items-center justify-center">
                             <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                          </div>
                          <span className="text-sm font-bold uppercase tracking-widest">
                              {profile.referenceFace ? t('onboarding.photo.take_new') : t('onboarding.photo.open_cam')}
                          </span>
                      </button>
                  </div>

                  <div className="w-full space-y-3">
                      <Button fullWidth onClick={handleFinish} variant={profile.referenceFace ? 'primary' : 'outline'}>
                          {profile.referenceFace ? t('onboarding.save') : t('onboarding.skip')}
                      </Button>
                  </div>
              </div>
          );
      }

      // Default 'list' type
      return (
        <div className="space-y-4 animate-fade-in-up">
            
            {/* NEW: Skin Undertone Tutorial Box */}
            {currentQuestion.id === 'UNDERTONE' && (
                <div className="bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-5 mb-6 animate-fade-in shadow-sm">
                    <div className="flex items-start gap-4 mb-4">
                        <div className="w-10 h-10 rounded-full bg-white dark:bg-white/10 flex items-center justify-center text-charcoal dark:text-white shrink-0 shadow-sm border border-gray-100 dark:border-transparent">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22h20"/><path d="M12 2v20"/><path d="M2 12h20"/><rect x="5" y="5" width="14" height="14" rx="2"/></svg>
                        </div>
                        <div>
                            <h4 className="font-serif text-base font-bold text-charcoal dark:text-white">{t('onboarding.test.white_paper')}</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                                <span className="font-bold text-charcoal dark:text-gray-200">Execução:</span> {t('onboarding.test.desc')}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3 pl-1 bg-white/50 dark:bg-black/20 rounded-xl p-3 border border-gray-100 dark:border-white/5">
                        <div className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-yellow-400 mt-1.5 shrink-0 shadow-sm"></div>
                            <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                                <strong className="text-charcoal dark:text-white block mb-0.5">{t('onboarding.test.warm')}</strong>
                                {t('onboarding.test.warm_res')}
                            </p>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-rose-400 mt-1.5 shrink-0 shadow-sm"></div>
                            <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                                <strong className="text-charcoal dark:text-white block mb-0.5">{t('onboarding.test.cool')}</strong>
                                {t('onboarding.test.cool_res')}
                            </p>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-gray-400 mt-1.5 shrink-0 shadow-sm"></div>
                            <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug">
                                <strong className="text-charcoal dark:text-white block mb-0.5">{t('onboarding.test.neutral')}</strong>
                                {t('onboarding.test.neutral_res')}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {currentQuestion.options.map((option, idx) => {
                const isSelected = profile[currentKey as keyof UserProfile] === option.value;
                // Removed hover:border-rose-300 hover:shadow-md
                return (
                    <button
                        key={option.value}
                        onClick={() => handleSelect(currentKey as keyof UserProfile, option.value)}
                        className={`w-full text-left p-5 rounded-xl shadow-sm border transition-all duration-300 group ${
                            isSelected 
                            ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-400 ring-1 ring-rose-400 dark:border-rose-500' 
                            : 'bg-white dark:bg-dark-card border-rose-100 dark:border-dark-border'
                        }`}
                        style={{ animationDelay: `${idx * 50}ms` }}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex-1 pr-4">
                                {/* Removed group-hover:text-rose-900 */}
                                <span className={`block font-serif text-lg mb-1 ${isSelected ? 'text-rose-900 dark:text-rose-200' : 'text-charcoal dark:text-gray-200'}`}>
                                    {option.label}
                                </span>
                                <span className="block text-sm text-gray-500 dark:text-gray-400 font-light leading-snug">
                                    {/* @ts-ignore */}
                                    {option.sub}
                                </span>
                            </div>
                            {/* Removed group-hover:border-rose-400 */}
                            <div className={`w-6 h-6 rounded-full border-2 flex-shrink-0 transition-colors ${
                                isSelected 
                                ? 'border-rose-500 bg-rose-500' 
                                : 'border-rose-200 dark:border-gray-600'
                            }`}></div>
                        </div>
                    </button>
                );
            })}
        </div>
      );
  };

  return (
    <div className="h-full flex flex-col bg-rose-50 dark:bg-black text-charcoal dark:text-white transition-colors duration-300 absolute inset-0 w-full overflow-hidden">
      
      {/* Container for centering - SAFE AREA FIX on PADDING TOP */}
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col h-full">
          {/* Header */}
          <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex justify-between items-center shrink-0">
            {/* Removed hover:bg-rose-100 */}
            <button 
                onClick={step === 0 ? onBack : () => setStep(step - 1)} 
                className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
            >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-gray-500 dark:text-gray-300">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
            </button>
            
            <div className="flex flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-rose-500">Beauty ID</span>
                <div className="w-24 h-1 bg-gray-200 dark:bg-gray-800 rounded-full mt-2 overflow-hidden">
                    <div 
                        className="h-full bg-rose-500 transition-all duration-500 ease-out"
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>
            </div>
            
            <div className="w-10"></div> {/* Spacer */}
          </div>

          {/* Content */}
          <div 
            ref={scrollContainerRef}
            className="flex-1 flex flex-col px-6 pt-4 pb-0 w-full animate-fade-in overflow-y-auto scrollbar-hide"
          >
            
            <div key={currentQuestion.title} className="mb-4 text-center space-y-2 shrink-0 animate-fade-in-up">
                <h2 className="font-serif text-3xl md:text-4xl text-charcoal dark:text-white leading-tight">
                    {currentQuestion.title}
                </h2>
                {/* Description below title for non-photo steps */}
                {currentQuestion.description && (
                     <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                        {currentQuestion.description}
                     </p>
                )}
            </div>

            {/* Key ensures re-mount animation on step change */}
            <div key={step} className="flex-1">
                {renderContent()}
            </div>
          </div>
      </div>
    </div>
  );
};
