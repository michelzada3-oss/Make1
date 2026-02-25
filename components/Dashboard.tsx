
import React, { useState, useEffect } from 'react';
import { SavedLook, UserProfile } from '../types';
import { TutorialBox } from './TutorialBox';
import { useLanguage } from '../hooks/useLanguage';

interface DashboardProps {
  onStartNewLook: () => void;
  onAnalyzeReference: () => void;
  onOpenProfile: () => void; 
  onEditProfile: () => void;
  onManageBeautyID: () => void; 
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
  onSelectLook: (look: SavedLook) => void;
  onRemoveLook: (lookId: string) => void; // Added onRemoveLook prop
  savedLooks?: SavedLook[];
  userProfile: UserProfile;
}

type Tab = 'HOME' | 'CLOSET' | 'PROFILE' | 'PREMIUM';

export const Dashboard: React.FC<DashboardProps> = ({ 
    onStartNewLook, 
    onAnalyzeReference,
    onEditProfile, 
    onManageBeautyID,
    onOpenSettings,
    onOpenHelp,
    onLogout,
    onSelectLook,
    onRemoveLook,
    savedLooks = [],
    userProfile
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>('HOME');
  const [heroImageIndex, setHeroImageIndex] = useState(0);
  
  // State for tracking open menu in Closet
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // --- TUTORIAL STATE ---
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('glowai_tutorial_seen_v2'); // Updated version key
    if (!hasSeenTutorial) {
        setTimeout(() => setShowTutorial(true), 1000);
    }
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveMenuId(null);
    if (activeMenuId) {
        document.addEventListener('click', handleClickOutside);
    }
    return () => document.removeEventListener('click', handleClickOutside);
  }, [activeMenuId]);

  const aiLooks = savedLooks.filter(look => look.isGenerated);
  const hasAILooks = aiLooks.length > 0;

  useEffect(() => {
    if (aiLooks.length > 1) {
        const interval = setInterval(() => {
            setHeroImageIndex((prevIndex) => (prevIndex + 1) % aiLooks.length);
        }, 30000); 
        return () => clearInterval(interval);
    } else {
        setHeroImageIndex(0);
    }
  }, [aiLooks.length]);

  const handleNextStep = () => {
    // Aumentamos para 3 porque agora temos passos: 0, 1, 2, 3 (Total 4)
    if (tutorialStep < 3) { 
        setTutorialStep(prev => prev + 1);
    } else {
        finishTutorial();
    }
  };

  const finishTutorial = () => {
    setShowTutorial(false);
    localStorage.setItem('glowai_tutorial_seen_v2', 'true');
  };

  const getNavOpacity = (targetStep: number) => {
      // If tutorial is active, dim non-active steps slightly to focus attention
      if (showTutorial && tutorialStep !== targetStep && tutorialStep > 0) {
           // Except for tutorial step 0 (Home), where nav isn't the focus yet
           return 'opacity-40 grayscale transition-all';
      }
      return ''; 
  };

  const renderHome = () => {
    const heroImage = hasAILooks 
        ? aiLooks[heroImageIndex].image 
        : "https://images.unsplash.com/photo-1515688594390-b649af70d282?q=80&w=2000&auto=format&fit=crop";
    
    const firstName = userProfile.name ? userProfile.name.split(' ')[0] : 'Clara';

    return (
    // Adjust Home Card layout: fixed position with proper margins (px-4 sides, pt-4 top, pb-24 bottom) to fit perfectly between header and nav bar.
    <div className="flex-1 flex flex-col px-4 relative w-full max-w-7xl mx-auto h-full pt-4 pb-24 md:pb-28">
      <div className="flex-1 relative rounded-[32px] md:rounded-[48px] overflow-hidden bg-black group cursor-pointer transition-transform duration-700 shadow-2xl">
        <img 
          key={heroImage} 
          src={heroImage} 
          alt="Modelo"
          className="absolute inset-0 w-full h-full object-cover object-top transition-all duration-1000 animate-fade-in opacity-90"
        />

        <div 
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.6) 70%, rgba(0,0,0,0.95) 100%)' }}
        />

        <div className="absolute bottom-0 left-0 w-full px-5 md:px-8 pb-6 md:pb-8 flex flex-col justify-end items-start md:items-center text-left md:text-center">
          
          {hasAILooks ? (
              <div className="animate-fade-in-up">
                <h2 className="font-serif text-white text-[28px] sm:text-[36px] md:text-[64px] leading-[1.05] mb-2 drop-shadow-lg font-bold tracking-normal">
                    {aiLooks[heroImageIndex].title}
                </h2>
                <p className="font-sans text-gray-300 text-xs md:text-base mb-4 opacity-90 font-medium tracking-wide max-w-lg flex items-center justify-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-pulse"></span>
                    Criada com IA • {aiLooks[heroImageIndex].date}
                </p>
              </div>
          ) : (
              <div className="animate-fade-in-up">
                <h2 className="font-serif text-white text-[32px] sm:text-[42px] md:text-[80px] leading-[1.05] mb-2 drop-shadow-lg font-bold tracking-normal">
                    {t('dash.title')},<br/>{firstName}.
                </h2>
                <p className="font-sans text-gray-300 text-sm md:text-lg mb-4 opacity-90 font-normal tracking-wide max-w-lg">
                    {t('dash.subtitle')}
                </p>
              </div>
          )}

          <div className="w-full md:w-auto flex flex-col gap-2 md:gap-3 md:min-w-[300px] animate-fade-in-up [animation-delay:200ms]">
              
              {/* PRIMARY BUTTON: CRIAR NOVA MAKE (Dica 1) */}
              <TutorialBox
                  isVisible={showTutorial && tutorialStep === 0}
                  step="1/4"
                  text={t('tutorial.create')}
                  onNext={handleNextStep}
                  onClose={finishTutorial}
                  className="w-full flex justify-center" // <--- IMPORTANTE: 'flex' e 'justify-center' garantem a estrutura
                  align="center"          
              >
                  <button 
                    onClick={onStartNewLook}
                    // Mantive o z-[50] para o botão ficar atrás da dica
                    // Removed hover:scale group-hover effects
                    className={`w-full h-12 md:h-16 rounded-full relative overflow-hidden group/btn shadow-[0_8px_20px_rgba(255,42,85,0.4)] active:scale-[0.98] transition-all ${showTutorial && tutorialStep === 0 ? 'z-[50] scale-105 ring-4 ring-white/50' : ''}`}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#FF5E7D] to-[#FF2A55] transition-transform"/>
                    
                    <div className="relative flex items-center justify-center gap-2 h-full text-white px-6">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                            <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"/>
                        </svg>
                        <span className="font-sans font-bold text-sm md:text-base tracking-wide text-white">
                            {t('dash.btn_create')}
                        </span>
                    </div>
                  </button>
              </TutorialBox>

              {/* SECONDARY BUTTON: ANALYSE REFERENCE (Tutorial Step 2) */}
              <TutorialBox
                  isVisible={showTutorial && tutorialStep === 1} // Agora é o passo 1
                  step="2/4"
                  text={t('tutorial.analyze')}
                  onNext={handleNextStep}
                  onClose={finishTutorial}
                  className="w-full flex"
                  align="center"
              >
                  <button 
                    onClick={onAnalyzeReference}
                    // Adicionei z-[50] e ring para destaque, igual ao botão principal
                    // Removed hover:border-white/60 hover:bg-white/20
                    className={`w-full h-12 md:h-14 rounded-full relative overflow-hidden border border-white/30 bg-white/10 backdrop-blur-md active:scale-[0.98] transition-all ${showTutorial && tutorialStep === 1 ? 'z-[50] ring-4 ring-white/50' : ''}`}
                  >
                      <div className="flex items-center justify-center gap-2 h-full text-white px-6">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                            <line x1="11" y1="8" x2="11" y2="14"></line>
                            <line x1="8" y1="11" x2="14" y2="11"></line>
                        </svg>
                        <span className="font-sans font-bold text-xs md:text-sm uppercase tracking-wider text-white">
                            {t('dash.btn_analyze')}
                        </span>
                      </div>
                  </button>
              </TutorialBox>
          </div>
        </div>
      </div>
    </div>
    );
  };

  const renderCloset = () => (
    <div className="flex-1 flex flex-col px-4 md:px-8 pt-4 pb-32 relative z-0 min-h-0 animate-fade-in w-full max-w-7xl mx-auto">
      
      {savedLooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[50vh] text-center px-6 animate-fade-in-up">
              <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
              <h3 className="font-serif text-xl font-bold text-charcoal dark:text-white mb-2">{t('closet.empty_title')}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">
                  {t('closet.empty_desc')}
              </p>
              {/* Removed hover:bg-rose-600 */}
              <button onClick={onStartNewLook} className="px-8 py-3 bg-rose-500 text-white rounded-full font-bold text-sm uppercase tracking-wide shadow-lg shadow-rose-200 dark:shadow-none transition-colors">
                  {t('closet.btn_create')}
              </button>
          </div>
      ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4 pb-20">
            {savedLooks.map((look, idx) => (
                <div 
                    key={look.id} 
                    className="break-inside-avoid mb-4 group cursor-pointer relative animate-fade-in-up"
                    style={{ animationDelay: `${idx * 50}ms` }}
                    onClick={() => onSelectLook(look)}
                >
                    <div className="relative w-full rounded-xl overflow-hidden mb-2 bg-gray-100 dark:bg-white/5">
                        {/* Removed hover:opacity-90 group-hover:scale-105 */}
                        <img 
                            src={look.image} 
                            alt={look.title} 
                            className="w-full h-auto object-cover transition-all duration-300"
                        />
                        {look.isGenerated && (
                            <div className="absolute top-2 right-2 w-4 h-4 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/50">
                                <span className="text-[8px]">✨</span>
                            </div>
                        )}
                        
                        {/* MENU 3 DOTS */}
                        <div className="absolute bottom-2 right-2 flex justify-end">
                             <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(activeMenuId === look.id ? null : look.id);
                                }}
                                className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors z-20"
                             >
                                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
                             </button>

                             {/* DROPDOWN MENU */}
                             {activeMenuId === look.id && (
                                <div className="absolute bottom-10 right-0 bg-white dark:bg-dark-card shadow-lg rounded-xl overflow-hidden z-30 min-w-[120px] animate-fade-in border border-gray-100 dark:border-dark-border">
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemoveLook(look.id);
                                            setActiveMenuId(null);
                                        }}
                                        className="w-full text-left px-4 py-3 text-xs font-bold uppercase text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors flex items-center gap-2"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                        {t('closet.delete')}
                                    </button>
                                </div>
                             )}
                        </div>
                    </div>
                    
                    <div className="flex-1 flex flex-col pr-2">
                        <h3 className="font-sans font-bold text-[#1C1C1C] dark:text-gray-100 text-sm leading-tight mb-0.5 line-clamp-2">
                            {look.title}
                        </h3>
                        <span className="font-sans text-[10px] text-gray-400 font-medium uppercase tracking-wide">
                            {look.date}
                        </span>
                    </div>
                </div>
            ))}
          </div>
      )}
    </div>
  );

  const renderPremium = () => {
    // PLANS CONFIGURATION - Now using t() for translations
    const plans = [
        {
            id: "makematch_basic_monthly", // SKU for Google Play
            name: t('premium.plan.basic'),
            price: "R$ 9,99",
            period: "/mês",
            desc: t('premium.plan.basic_desc'),
            features: [
                `10 ${t('premium.feat.generations')}`, 
                t('premium.feat.consulting'), 
                t('premium.feat.closet'), 
                t('premium.feat.ads'),
                t('premium.feat.gold_ui')
            ],
            highlight: false
        },
        {
            id: "makematch_essential_monthly", // SKU for Google Play
            name: t('premium.plan.essential'),
            price: "R$ 29,99",
            period: "/mês",
            desc: t('premium.plan.essential_desc'),
            features: [
                `35 ${t('premium.feat.generations')}`, 
                t('premium.feat.consulting'), 
                t('premium.feat.closet'), 
                t('premium.feat.ads'),
                t('premium.feat.gold_ui')
            ],
            highlight: true
        },
        {
            id: "makematch_pro_monthly", // SKU for Google Play
            name: t('premium.plan.pro'),
            price: "R$ 59,99",
            period: "/mês",
            desc: t('premium.plan.pro_desc'),
            features: [
                `70 ${t('premium.feat.generations')}`, 
                t('premium.feat.consulting'), 
                t('premium.feat.closet'), 
                t('premium.feat.ads'),
                t('premium.feat.gold_ui')
            ],
            highlight: false
        }
    ];

    const handlePurchase = (planId: string) => {
        console.log(`[PAYMENT] Initiating purchase flow for SKU: ${planId}`);
        alert(`Simulação de Compra: Iniciando assinatura do plano ${planId}.\n\n(Em produção, isso abriria o modal de pagamento da loja)`);
    };

    return (
    <div className="flex-1 flex flex-col relative z-0 min-h-0 animate-fade-in items-center pt-6 pb-32 w-full max-w-7xl mx-auto overflow-x-hidden">
        
        <div className="absolute top-0 left-0 right-0 h-full bg-gradient-to-b from-[#FFF8E7] via-[#FDFBF7] to-[#FDFBF7] dark:bg-none dark:bg-black -z-10 pointer-events-none"></div>
        <div className="absolute top-[10%] left-[50%] -translate-x-1/2 w-[300px] h-[300px] bg-[#D4AF37] rounded-full blur-[120px] opacity-10 dark:opacity-5 -z-10 pointer-events-none animate-pulse-slow"></div>

        <div className="text-center mb-8 px-6 animate-fade-in-up">
            <span className="inline-block py-1 px-3 rounded-full bg-[#D4AF37]/10 text-[#D4AF37] text-[10px] font-bold uppercase tracking-widest mb-4 border border-[#D4AF37]/20">
                {t('premium.tag')}
            </span>
            <h1 className="font-serif text-[42px] md:text-[64px] text-charcoal dark:text-white font-medium leading-[0.9] tracking-tight mb-4">
                {t('premium.title')}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm md:text-base font-medium max-w-sm mx-auto leading-relaxed">
                {t('premium.subtitle')}
            </p>
        </div>

        <div className="w-full flex flex-col md:flex-row gap-6 px-6 max-w-6xl items-end justify-center">
            {plans.map((plan, index) => (
                <div 
                    key={index} 
                    className={`relative w-full rounded-[32px] p-6 md:p-8 transition-all duration-300 flex flex-col bg-gradient-to-b from-white to-[#FFFBF0] dark:bg-none dark:bg-black border-2 border-[#D4AF37]/50 shadow-[0_20px_40px_-10px_rgba(212,175,55,0.2)] animate-fade-in-up`}
                    style={{ animationDelay: `${index * 100}ms` }}
                >
                    {plan.highlight && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-white text-[10px] font-bold uppercase tracking-[0.15em] px-4 py-1.5 rounded-full shadow-lg whitespace-nowrap flex items-center gap-1">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
                            {t('premium.popular')}
                        </div>
                    )}

                    <div className="mb-4">
                        <h3 className="font-serif text-2xl font-bold text-[#B8860B] dark:text-[#D4AF37]">
                            {plan.name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1 leading-snug">{plan.desc}</p>
                    </div>

                    <div className="mb-6 flex items-baseline gap-1">
                        <span className="text-sm font-bold text-gray-400">R$</span>
                        <span className="block font-serif text-5xl font-bold text-charcoal dark:text-white">
                            {plan.price.replace('R$ ', '').split(',')[0]}
                        </span>
                        <span className="text-sm font-bold text-gray-400">,99</span>
                    </div>

                    <div className="space-y-3 mb-8 flex-1">
                        {plan.features.map((feature, idx) => {
                            const isGenerations = feature.includes("Gerações") || feature.includes("Image Generations");
                            const parts = isGenerations ? feature.split(" ") : [feature];
                            
                            return (
                                <div key={idx} className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 bg-[#D4AF37]/10 text-[#D4AF37]">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                    </div>
                                    <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                                        {isGenerations ? (
                                            <>
                                                <strong className="text-[#B8860B] dark:text-[#D4AF37]">{parts[0]}</strong> {parts.slice(1).join(" ")}
                                            </>
                                        ) : (
                                            feature
                                        )}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* Removed hover:shadow-[#D4AF37]/50 hover:scale-105 */}
                    <button 
                        onClick={() => handlePurchase(plan.id)}
                        className="w-full py-4 rounded-full text-xs font-bold uppercase tracking-[0.1em] transition-all shadow-lg active:scale-[0.98] bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-white shadow-[#D4AF37]/30"
                    >
                        {t('premium.subscribe')}
                    </button>
                </div>
            ))}
        </div>
        
        <div className="mt-12 flex flex-col items-center gap-4 px-6 animate-fade-in [animation-delay:500ms]">
            <p className="text-xs text-gray-400 text-center max-w-sm leading-relaxed">
                {t('premium.secure')}
            </p>
            <div className="flex gap-4 opacity-30 grayscale">
                <div className="h-6 w-10 bg-gray-400 rounded"></div>
                <div className="h-6 w-10 bg-gray-400 rounded"></div>
                <div className="h-6 w-10 bg-gray-400 rounded"></div>
            </div>
        </div>
    </div>
    );
  };

  const renderProfile = () => (
    <div className="flex-1 flex flex-col px-6 md:px-8 pb-24 relative z-0 min-h-0 animate-fade-in w-full max-w-4xl mx-auto pt-2 justify-center">
       {/* Compact Header */}
       <div className="flex flex-col items-center gap-4 mt-2 mb-6 bg-white dark:bg-dark-card p-6 rounded-[24px] shadow-sm border border-gray-100 dark:border-dark-border animate-fade-in-up w-full">
          <div className="relative w-20 h-20 shrink-0 group">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#D4AF37] via-[#FCEFA8] to-[#CB9328] p-[2px] shadow-lg shadow-yellow-900/10">
                <div className="w-full h-full rounded-full bg-[#FDFBF7] dark:bg-black p-[3px] overflow-hidden">
                    {userProfile.avatarUrl ? (
                        <img src={userProfile.avatarUrl} alt="Profile" className="w-full h-full rounded-full object-cover" />
                    ) : (
                        <div className="w-full h-full rounded-full bg-gray-200 dark:bg-white/10 flex items-center justify-center rounded-full">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        </div>
                    )}
                </div>
              </div>
          </div>

          <div className="text-center flex-1">
            <h2 className="font-serif text-2xl text-[#1C1C1C] dark:text-white font-bold">{userProfile.name || 'Clara Silva'}</h2>
          </div>
       </div>

       {/* Compact Buttons Grid */}
       <div className="w-full flex flex-col gap-3 animate-fade-in-up [animation-delay:200ms]">
          <button 
            onClick={onManageBeautyID}
            className="w-full bg-white dark:bg-dark-card border border-rose-100 dark:border-dark-border rounded-xl p-4 flex items-center justify-between shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] active:scale-[0.99] transition-all group"
          >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-full bg-[#FDFBF7] dark:bg-dark-surface flex items-center justify-center border border-rose-100 dark:border-dark-border transition-colors">
                       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-rose-500 dark:text-rose-400"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>
                   </div>
                   <div className="text-left">
                       <span className="block font-serif text-base font-bold text-[#1C1C1C] dark:text-white transition-colors">{t('profile.beauty_id')}</span>
                       <span className="block text-[10px] text-gray-400 font-medium mt-0.5">{t('profile.beauty_desc')}</span>
                   </div>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 transition-colors">
                    <path d="m9 18 6-6-6-6"/>
                </svg>
          </button>

          <button 
            onClick={onOpenSettings}
            className="w-full bg-white dark:bg-dark-card border border-rose-100 dark:border-dark-border rounded-xl p-4 flex items-center justify-between shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] active:scale-[0.99] transition-all group"
          >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-full bg-[#FDFBF7] dark:bg-dark-surface flex items-center justify-center border border-rose-100 dark:border-dark-border transition-colors">
                       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500 dark:text-gray-300 transition-colors"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.72l-.15.1a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.72v-.51a2 2 0 0 1 1-1.72l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                   </div>
                   <div className="text-left">
                       <span className="block font-serif text-base font-bold text-[#1C1C1C] dark:text-white transition-colors">{t('profile.settings')}</span>
                   </div>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 transition-colors">
                    <path d="m9 18 6-6-6-6"/>
                </svg>
          </button>

          <button 
            onClick={onOpenHelp}
            className="w-full bg-white dark:bg-dark-card border border-rose-100 dark:border-dark-border rounded-xl p-4 flex items-center justify-between shadow-[0_4px_20px_-10px_rgba(0,0,0,0.05)] active:scale-[0.99] transition-all group"
          >
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-full bg-[#FDFBF7] dark:bg-dark-surface flex items-center justify-center border border-rose-100 dark:border-dark-border transition-colors">
                       <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500 dark:text-gray-300 transition-colors"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
                   </div>
                   <div className="text-left">
                       <span className="block font-serif text-base font-bold text-[#1C1C1C] dark:text-white transition-colors">{t('profile.help')}</span>
                   </div>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 transition-colors">
                    <path d="m9 18 6-6-6-6"/>
                </svg>
          </button>
       </div>
    </div>
  );

  return (
    <div className="h-full w-full bg-[#FDFBF7] dark:bg-black flex flex-col font-sans text-[#1C1C1C] dark:text-white selection:bg-rose-200 dark:selection:bg-rose-900 transition-colors duration-500 relative overflow-hidden">
      
      {/* BRANDING HEADER - FIXED */}
      {activeTab !== 'PREMIUM' && (
        <header className="fixed top-0 left-0 w-full h-[calc(65px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-white/95 dark:bg-[#121212]/95 backdrop-blur-md border-b border-[#C5A059]/15 shadow-[0_4px_20px_rgba(197,160,89,0.1)] flex items-center justify-center z-50 transition-colors" onClick={() => setActiveTab('HOME')}>
            <div className="flex items-center gap-2.5">
                <span className="font-serif text-[20px] font-bold tracking-widest uppercase bg-gradient-to-r from-[#b88a44] via-[#d4af37] to-[#b88a44] bg-clip-text text-transparent whitespace-nowrap">
                    MAKE MATCH
                </span>
            </div>
        </header>
      )}

      {/* Scrollable Container covering Full Height - Handles content scroll */}
      {/* ADDED CONDITIONAL OVERFLOW: Hidden on HOME to make it fixed */}
      <div className={`flex-1 w-full flex flex-col ${activeTab === 'HOME' ? 'overflow-hidden' : 'overflow-y-auto scrollbar-hide overscroll-contain pb-[calc(5rem+env(safe-area-inset-bottom))]'}`}>
          
          {/* Spacer for Fixed Header */}
          {activeTab !== 'PREMIUM' && (
              <div className="h-[calc(65px+env(safe-area-inset-top))] shrink-0 w-full"></div>
          )}

          <main className="flex-1 w-full flex flex-col relative">
            {activeTab === 'HOME' && renderHome()}
            {activeTab === 'CLOSET' && renderCloset()}
            {activeTab === 'PROFILE' && renderProfile()}
            {activeTab === 'PREMIUM' && renderPremium()}
          </main>
      </div>

      {/* Fixed Navigation Bar - Sits ON TOP of the scrollable container */}
      <nav className={`absolute bottom-0 left-0 right-0 px-4 md:px-0 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-6 pointer-events-none flex justify-center transition-all duration-300 ${showTutorial && tutorialStep > 0 ? 'z-[91]' : 'z-50'}`}>
          <div className="pointer-events-auto bg-white/90 dark:bg-[#1C1C1C]/90 backdrop-blur-xl rounded-full px-8 py-3 border border-white/50 dark:border-white/5 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] flex items-end gap-2 md:gap-8 transition-colors duration-300 max-w-lg w-full justify-between md:justify-center">
            
            <button 
                onClick={() => setActiveTab('HOME')}
                className={`flex flex-col items-center gap-1 group w-16 transition-transform active:scale-95 ${getNavOpacity(99)}`} 
            >
               {/* Removed group-hover:text-rose-600 */}
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${activeTab === 'HOME' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-colors duration-300`}>
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
               </svg>
               {/* Removed group-hover:text-rose-600 */}
               <span className={`text-[10px] font-sans font-bold uppercase tracking-wide ${activeTab === 'HOME' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-colors`}>
                  {t('nav.home')}
               </span>
            </button>

            {/* TUTORIAL STEP 3: CLOSET */}
            <TutorialBox
                isVisible={showTutorial && tutorialStep === 2}
                step="3/4"
                text={t('tutorial.closet')}
                onNext={handleNextStep}
                onClose={finishTutorial}
                align="left"
                className="w-16" // Ensures container is exactly button width for accurate arrow alignment
            >
                <button 
                    onClick={() => setActiveTab('CLOSET')}
                    className={`flex flex-col items-center gap-1 group w-16 transition-transform active:scale-95 ${getNavOpacity(2)}`}
                >
                {/* Removed group-hover:text-rose-600 */}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${activeTab === 'CLOSET' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-colors duration-300`}>
                    <path d="M19 8H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Z" />
                    <path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                    <path d="M12 12v2" />
                </svg>
                {/* Removed group-hover:text-rose-600 */}
                <span className={`text-[10px] font-sans font-bold uppercase tracking-wide ${activeTab === 'CLOSET' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-colors`}>
                    {t('nav.closet')}
                </span>
                </button>
            </TutorialBox>

            <button 
                onClick={() => setActiveTab('PREMIUM')}
                className={`flex flex-col items-center gap-1 group w-16 transition-transform active:scale-95 ${getNavOpacity(99)}`}
            >
              <div className="relative">
                  {/* Removed group-hover:text-[#D4AF37] group-hover:drop-shadow */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${activeTab === 'PREMIUM' ? 'text-[#D4AF37]' : 'text-[#D4AF37]/70'} drop-shadow-sm transition-all duration-300`}>
                    <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>
                  </svg>
              </div>
              {/* Removed group-hover:text-[#D4AF37] */}
              <span className={`text-[10px] font-sans font-bold uppercase tracking-wide ${activeTab === 'PREMIUM' ? 'text--[#D4AF37]' : 'text-[#D4AF37]/70'}`}>
                {t('nav.premium')}
              </span>
            </button>

            {/* TUTORIAL STEP 4: PROFILE */}
            <TutorialBox
                isVisible={showTutorial && tutorialStep === 3}
                step="4/4"
                text={t('tutorial.profile')}
                onNext={finishTutorial}
                onClose={finishTutorial}
                align="right"
                className="w-16" // Ensures container is exactly button width for accurate arrow alignment
            >
                <button 
                    onClick={() => setActiveTab('PROFILE')}
                    className={`flex flex-col items-center gap-1 w-16 transition-transform active:scale-95 group ${getNavOpacity(3)}`}
                >
                {/* Removed group-hover:text-rose-600 */}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${activeTab === 'PROFILE' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-transform duration-300`}>
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                </svg>
                {/* Removed group-hover:text-rose-600 */}
                <span className={`text-[10px] font-sans font-bold uppercase tracking-wide ${activeTab === 'PROFILE' ? 'text-rose-500 dark:text-rose-400' : 'text-gray-400 dark:text-gray-500'} transition-colors`}>
                    {t('nav.profile')}
                </span>
                </button>
            </TutorialBox>

          </div>
      </nav>
    </div>
  );
};
