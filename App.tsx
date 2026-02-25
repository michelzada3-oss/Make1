
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Logo } from './components/Logo';
import { Button } from './components/Button';
import { ResultsView } from './components/ResultsView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { Dashboard } from './components/Dashboard';
import { BeautyIDView } from './components/BeautyIDView';
import { CameraView } from './components/CameraView';
import { Toast } from './components/Toast';
import { StyleSelectorModal } from './components/StyleSelectorModal';
import { analyzeLook, generateCreativeLook, generateReferenceClone, analyzeReferenceLook, processImageFile, identifyFaceShape, checkIdentityMatch } from './services/geminiService';
import { faceService } from './services/FaceAnalysisService'; 
import { logAiInteraction, updateTrainingAction } from './services/trainingService';
import { AppState, GeminiResponse, UserProfile, SavedLook } from './types';
import { STYLE_MENU, getStyleDetails } from './data/styles_menu';
import { useLanguage } from './hooks/useLanguage';
import { TranslationKey } from './i18n/translations';

declare global {
  interface Window {
    AppleID: any;
    google: any;
  }
}

const decodeJwt = (token: string) => {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
};

// Helper: Compress Image for Storage (Fixes LocalStorage 5MB limit issue)
const compressImageForStorage = (base64Str: string, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      // Reduce quality to 0.7 to save space
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(base64Str); // Fallback to original if fail
  });
};

// Helper: Safe Data URI Parsing
const parseDataUri = (dataUri: string) => {
    if (!dataUri || !dataUri.includes(',')) return null;
    try {
        const [header, base64] = dataUri.split(',');
        const mimeMatch = header.match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
        return { mime, base64 };
    } catch (e) {
        console.error("Error parsing Data URI", e);
        return null;
    }
};

const SUB_SCREENS: (AppState | 'LOADING')[] = ['CAPTURE', 'ANALYZING', 'RESULTS', 'SETTINGS', 'TERMS', 'BEAUTY_ID_MANAGE', 'ERROR', 'HELP_SUPPORT'];

const App: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  
  // Start with a loading state to avoid flashing "Welcome" if user is already logged in
  const [state, setState] = useState<AppState | 'LOADING'>('LOADING'); 
  // NAVIGATION HISTORY STACK
  const [navHistory, setNavHistory] = useState<(AppState | 'LOADING')[]>([]);

  const [userProfile, setUserProfile] = useState<UserProfile>({});
  const [savedLooks, setSavedLooks] = useState<SavedLook[]>([]);
  
  const [image, setImage] = useState<string | null>(null); // The uploaded context image (Look)
  const [generationCanvas, setGenerationCanvas] = useState<string | null>(null); // The image to be painted on (Face)
  const [isReferenceMode, setIsReferenceMode] = useState(false); // NEW STATE: Track Reference Mode

  const [context, setContext] = useState<string>("");
  const [tempStyle, setTempStyle] = useState<string>(""); // NEW STATE: Temporary Style Override
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false); // NEW STATE: Style Modal UI
  const [isTryOnModalOpen, setIsTryOnModalOpen] = useState(false); // NEW STATE: Try On Source Selection
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false); // NEW STATE: Language Modal

  const [loadingMessage, setLoadingMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>(""); // NEW STATE: Error Message
  const [analysisData, setAnalysisData] = useState<GeminiResponse | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  
  // Track the ID of the current look if it is saved, to allow toggling save/remove
  const [currentLookId, setCurrentLookId] = useState<string | null>(null);
  
  // Track the ID of the Training Log in Supabase (to update Action later)
  const [currentLogId, setCurrentLogId] = useState<string | null>(null);

  // Terms Checkbox State
  const [termsAcceptedCheckbox, setTermsAcceptedCheckbox] = useState(false);

  // Camera State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraPurpose, setCameraPurpose] = useState<'ANALYSIS' | 'TRY_ON'>('ANALYSIS');
  
  // Tips State
  const [showCaptureTip, setShowCaptureTip] = useState(true);
  
  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // Feedback State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  
  // Responsive Google Button Width
  const [googleBtnWidth, setGoogleBtnWidth] = useState("400");
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const refFaceInputRef = useRef<HTMLInputElement>(null);
  const referenceAnalysisInputRef = useRef<HTMLInputElement>(null); 
  const selfieInputRef = useRef<HTMLInputElement>(null); // NEW REF for Selfie in Try-On

  // --- NAVIGATION HELPERS ---
  const navigateTo = (newState: AppState) => {
      setNavHistory(prev => [...prev, state]);
      setState(newState);
  };

  const goBack = () => {
      setNavHistory(prev => {
          const newHistory = [...prev];
          const prevState = newHistory.pop();
          if (prevState) {
              setState(prevState);
          } else {
              // Default fallback if history empty
              setState('DASHBOARD');
          }
          return newHistory;
      });
  };

  // NEW: Hybrid Back Handler (Browser History + Internal State)
  const handleBack = () => {
      if (SUB_SCREENS.includes(state)) {
          // If we are in a sub-screen that pushed a history state, 
          // pop the browser history to trigger handlePopState and keep sync.
          window.history.back();
      } else {
          // Fallback for modals or states that didn't push history
          goBack();
      }
  };

  // --- HELPER: USER STYLES LABEL ---
  const userStylesLabel = (userProfile.styles && userProfile.styles.length > 0) 
      ? userProfile.styles.map(id => t(getStyleDetails(id).label as TranslationKey)).join(", ") 
      : (userProfile.style || t('capture.placeholder_style'));

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message, type });
  };

  // HELPER: Log the correct Origin for Google Cloud Console setup
  useEffect(() => {
      const origin = window.location.origin;
      console.log("%c⚠️ CONFIGURAÇÃO GOOGLE LOGIN:", "font-weight: bold; font-size: 14px; color: #D4AF37;");
      console.log("Copie a URL abaixo e cole em 'Origens JavaScript autorizadas' no Google Cloud Console:");
      console.log(`👉 %c${origin}`, "color: cyan; font-weight: bold;");
  }, []);

  // RESPONSIVE BUTTON CALCULATION
  useEffect(() => {
    const handleResize = () => {
        const width = Math.min(window.innerWidth - 48, 400); 
        const safeWidth = Math.max(width, 200);
        setGoogleBtnWidth(safeWidth.toString());
    };

    handleResize(); // Initial calculation
    window.addEventListener('resize', handleResize);
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Reset checkbox when entering terms screen
  useEffect(() => {
      if (state === 'TERMS_AGREEMENT') {
          setTermsAcceptedCheckbox(false);
      }
  }, [state]);

  // INITIALIZATION CHECK
  useEffect(() => {
    const checkUser = () => {
        // Check Login
        const hasCompletedOnboarding = localStorage.getItem('glowai_onboarding_complete');
        const savedProfile = localStorage.getItem('glowai_profile');
        const storedLooks = localStorage.getItem('glowai_closet');
        const termsAccepted = localStorage.getItem('glowai_terms_accepted');

        // Check Dark Mode (System Preference Support)
        const savedTheme = localStorage.getItem('glowai_theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

        if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
            setIsDarkMode(true);
            document.documentElement.classList.add('dark');
        } else {
            setIsDarkMode(false);
            document.documentElement.classList.remove('dark');
        }

        if (storedLooks) {
            try {
                setSavedLooks(JSON.parse(storedLooks));
            } catch (e) {
                console.error("Failed to parse closet", e);
            }
        }

        if (savedProfile) {
            setUserProfile(JSON.parse(savedProfile));
            
            // IF terms not accepted, force terms screen even if logged in
            if (termsAccepted !== 'true') {
                setState('TERMS_AGREEMENT');
            } else if (hasCompletedOnboarding === 'true') {
                setState('DASHBOARD');
            } else {
                setState('ONBOARDING'); 
            }
        } else {
            setState('WELCOME');
        }
    };
    
    checkUser();
  }, []);

  // HELPER: Proceed after login (Gatekeeper for Terms)
  const proceedPostLogin = (profile: UserProfile) => {
      const termsAccepted = localStorage.getItem('glowai_terms_accepted');
      
      if (termsAccepted === 'true') {
          const hasFullDetails = profile.skinType && (profile.style || (profile.styles && profile.styles.length > 0));
          if (hasFullDetails) {
               localStorage.setItem('glowai_onboarding_complete', 'true');
               setState('DASHBOARD');
          } else {
               setState('ONBOARDING');
          }
      } else {
          setState('TERMS_AGREEMENT');
      }
  };

  const handleAcceptTerms = () => {
      localStorage.setItem('glowai_terms_accepted', 'true');
      const hasFullDetails = userProfile.skinType && (userProfile.style || (userProfile.styles && userProfile.styles.length > 0));
      if (hasFullDetails) {
           localStorage.setItem('glowai_onboarding_complete', 'true');
           setState('DASHBOARD');
      } else {
           setState('ONBOARDING');
      }
  };

  const handleDeclineTerms = () => {
      localStorage.removeItem('glowai_profile');
      localStorage.removeItem('glowai_terms_accepted');
      setUserProfile({});
      setState('WELCOME');
  };

  const handleGoogleCredentialResponse = useCallback((response: any) => {
    const decoded: any = decodeJwt(response.credential);
    if (decoded) {
        // FIX: Import Google Picture as avatarUrl (Display only)
        // Do NOT import it as referenceFace (Beauty ID)
        const googleProfile: UserProfile = {
            name: decoded.name,
            email: decoded.email,
            avatarUrl: decoded.picture, 
            // referenceFace: decoded.picture, // DISABLED - Must be a scan
        };

        const existingProfileStr = localStorage.getItem('glowai_profile');
        let finalProfile = googleProfile;
        
        if (existingProfileStr) {
             const existing = JSON.parse(existingProfileStr);
             finalProfile = { ...existing, ...googleProfile };
        }

        setUserProfile(finalProfile);
        localStorage.setItem('glowai_profile', JSON.stringify(finalProfile));
        proceedPostLogin(finalProfile);
    }
  }, []);

  const handleAppleSignIn = async () => {
      try {
          if (!window.AppleID) {
              alert("Apple Sign-In script failed to load.");
              return;
          }

          window.AppleID.auth.init({
              clientId: 'com.seusite.serviceid',
              scope: 'name email',
              redirectURI: window.location.origin,
              state: 'origin:web',
              usePopup: true
          });

          const data = await window.AppleID.auth.signIn();
          
          const appleUser = data.user ? {
             name: `${data.user.name.firstName} ${data.user.name.lastName}`,
             email: data.user.email
          } : {};

          const userObj: UserProfile = {
              name: appleUser.name || "Usuário Apple",
              email: appleUser.email || "email@apple.hidden",
          };
          
          setUserProfile(userObj);
          localStorage.setItem('glowai_profile', JSON.stringify(userObj));
          proceedPostLogin(userObj);

      } catch (error) {
          console.error("Apple Sign-In Error:", error);
          alert("Erro na configuração Apple (Requer Service ID verificado).");
      }
  };

  useEffect(() => {
      if (state === 'WELCOME' && window.google) {
          const clientId = process.env.GOOGLE_CLIENT_ID || "972206341188-ldplvn7ibj1vp0b3n3kob71obtr3hfig.apps.googleusercontent.com"; 

          window.google.accounts.id.initialize({
              client_id: clientId,
              callback: handleGoogleCredentialResponse,
              auto_select: false,
          });
          
          window.google.accounts.id.renderButton(
              document.getElementById("googleSignInBtn"),
              { 
                  theme: isDarkMode ? "filled_black" : "outline", 
                  size: "large", 
                  shape: "pill",
                  width: googleBtnWidth, 
                  text: "signin_with",
                  logo_alignment: "left"
              }
          );
      }
  }, [state, isDarkMode, handleGoogleCredentialResponse, googleBtnWidth]);


  const toggleDarkMode = () => {
      const newMode = !isDarkMode;
      setIsDarkMode(newMode);
      
      if (newMode) {
          document.documentElement.classList.add('dark');
          localStorage.setItem('glowai_theme', 'dark');
      } else {
          document.documentElement.classList.remove('dark');
          localStorage.setItem('glowai_theme', 'light');
      }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const processedImage = await processImageFile(file);
        setImage(processedImage);
        setIsReferenceMode(false); 
      } catch (e) {
          console.error("Error processing image", e);
          setErrorMessage("Erro ao processar imagem. O arquivo pode estar corrompido ou em formato não suportado.");
          setState('ERROR');
      }
    }
    event.target.value = '';
  };

  const handleReferenceFaceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const processedImage = await processImageFile(file);
        const updated = { ...userProfile, referenceFace: processedImage };
        setUserProfile(updated);
        localStorage.setItem('glowai_profile', JSON.stringify(updated));
      } catch (e) {
          console.error("Error processing reference face", e);
          showToast("Erro ao processar foto.", "error");
      }
    }
    event.target.value = '';
  };

  const handleReferenceAnalysisUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const processedImage = await processImageFile(file);
        setImage(processedImage);
        setIsReferenceMode(true); 
        setContext("Análise de Referência Externa"); 
        setState('CAPTURE');
      } catch (e) {
          console.error("Error processing reference analysis image", e);
          setErrorMessage("Erro ao processar imagem de referência.");
          setState('ERROR');
      }
    }
    event.target.value = '';
  };

  // --- REFACTORED GENERATION LOGIC ---
  
  // Core logic to handle generation from a user's selfie (base64)
  const processTryOnGeneration = async (userBase64: string, userMime: string) => {
      setIsGeneratingImage(true);
      const userId = userProfile.email || userProfile.name || 'anonymous';
      
      try {
          // 1. FACE VALIDATION GATE (NEW)
          // Ensure the target image actually has a face before burning tokens
          const imgElement = new Image();
          await new Promise((resolve, reject) => {
              imgElement.onload = resolve;
              imgElement.onerror = reject;
              imgElement.src = `data:${userMime};base64,${userBase64}`;
          });

          const hasFace = await faceService.detectFace(imgElement);
          if (!hasFace) {
              showToast("Rosto não detectado na imagem. Por favor, use uma selfie clara.", "error");
              setIsGeneratingImage(false);
              return;
          }

          // 2. GENERATION
          let genImage: string;

          if (isReferenceMode && image) {
              // --- REFERENCE MODE PIPELINE (CLONE) ---
              // Must pass the REFERENCE image (stored in `image` state) + USER selfie
              const refBase64 = image.split(',')[1];
              const refMime = image.split(';')[0].split(':')[1];
              genImage = await generateReferenceClone(userBase64, userMime, refBase64, refMime, analysisData!, userId);
          } else {
              // --- CREATIVE MODE PIPELINE (CREATE) ---
              // Just the user selfie + the creative prompt from analysis
              genImage = await generateCreativeLook(userBase64, userMime, analysisData!, userId);
          }
          
          setGeneratedImage(genImage);
          // Set the view to the selfie so user compares "Selfie vs Make" (not "Reference vs Make")
          setImage(`data:${userMime};base64,${userBase64}`); 
      } catch (e) {
          console.error("Generation failed", e);
          showToast("Falha ao gerar a maquiagem.", "error");
      } finally {
          setIsGeneratingImage(false);
      }
  };

  // Handler for File Input
  const handleSelfieUploadForTryOn = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !analysisData) return;
      
      // Close modal if open
      setIsTryOnModalOpen(false);

      try {
          const processedImage = await processImageFile(file);
          const userBase64 = processedImage.split(',')[1];
          const userMime = processedImage.split(';')[0].split(':')[1];
          await processTryOnGeneration(userBase64, userMime);
      } catch (e) {
          console.error("File processing failed", e);
      } finally {
          event.target.value = ''; 
      }
  };

  // Handler for Camera Capture
  const triggerCamera = () => {
      setCameraPurpose('ANALYSIS');
      setIsCameraOpen(true);
  };

  const handleCameraCapture = (imageData: string) => {
      if (cameraPurpose === 'TRY_ON') {
          // If we are in Try-On mode, send data to generation pipeline
          const userBase64 = imageData.split(',')[1];
          const userMime = imageData.split(';')[0].split(':')[1];
          processTryOnGeneration(userBase64, userMime);
      } else {
          // If we are in Analysis mode, set as main image
          setImage(imageData);
          setIsReferenceMode(false); 
      }
      setIsCameraOpen(false);
  };

  const triggerGallery = () => {
      if (fileInputRef.current) {
          fileInputRef.current.removeAttribute('capture');
          fileInputRef.current.click();
      }
  };

  const triggerReferenceAnalysis = () => {
      if (referenceAnalysisInputRef.current) {
          referenceAnalysisInputRef.current.click();
      }
  };

  const handleStartOnboarding = () => {
    // 1. Create a default Guest Profile with just name/email
    // Do NOT pre-fill preferences like style or skinType, so onboarding is triggered
    const guestProfile: UserProfile = {
      name: "Convidada",
      email: "guest@makematch.local"
    };

    setUserProfile(guestProfile);
    localStorage.setItem('glowai_profile', JSON.stringify(guestProfile));
    
    // 2. Pass to standard logic to check Terms and Onboarding status
    // Since terms are not accepted and profile is incomplete, this will route correctly
    proceedPostLogin(guestProfile);
  };

  const handleOnboardingComplete = (profile: UserProfile) => {
    const updated = { ...userProfile, ...profile };
    setUserProfile(updated);
    localStorage.setItem('glowai_profile', JSON.stringify(updated));
    localStorage.setItem('glowai_onboarding_complete', 'true');
    setState('DASHBOARD'); 
    setNavHistory([]); // Clear history after onboarding
  };

  const handleStartNewLook = () => {
    setImage(null);
    setGenerationCanvas(null);
    setContext("");
    setTempStyle(""); 
    setIsReferenceMode(false);
    setCameraPurpose('ANALYSIS'); // Reset to default
    // We could use navigateTo('CAPTURE') here to allow backing to Dashboard
    navigateTo('CAPTURE'); 
  };

  const handleOpenProfile = () => {};

  const handleEditProfile = () => {
      navigateTo('ONBOARDING');
  };

  const handleManageBeautyID = () => {
    navigateTo('BEAUTY_ID_MANAGE');
  };

  const handleBeautyIDUpdate = (updatedProfile: UserProfile) => {
    setUserProfile(updatedProfile);
    localStorage.setItem('glowai_profile', JSON.stringify(updatedProfile));
  };

  const handleOpenSettings = () => {
      navigateTo('SETTINGS');
  };

  const handleResetTutorial = () => {
      localStorage.removeItem('glowai_tutorial_seen_v2');
      showToast(t('help.reset_success'), 'success');
      // Reload to ensure all states are reset properly for the tutorial overlay
      setTimeout(() => window.location.reload(), 1500);
  };

  const handleLogout = () => {
      const isGuest = userProfile.email === 'guest@makematch.local';
      
      const message = isGuest 
        ? "Como você está em uma conta de Convidado, seus looks salvos e preferências serão perdidos permanentemente ao sair. Deseja continuar?"
        : "Tem certeza que deseja sair?";

      if (window.confirm(message)) {
          if (!isGuest) {
              try {
                  if (window.google && window.google.accounts && window.google.accounts.id) {
                      window.google.accounts.id.disableAutoSelect();
                  }
              } catch (e) {
                  // Ignore Google errors during logout, proceed with local cleanup
                  console.warn("Google logout cleanup skipped", e);
              }
          }
          
          localStorage.clear();
          setUserProfile({});
          setSavedLooks([]);
          setNavHistory([]);
          setState('WELCOME');
      }
  };

  // --- OPTIMIZED SAVE LOGIC ---
  const handleSaveLook = async (lookToSave: SavedLook) => {
      try {
          // 1. Compress the image before saving to avoid 5MB quota limits
          const compressedImage = await compressImageForStorage(lookToSave.image);
          
          // 2. Create optimized object
          const optimizedLook: SavedLook = {
              ...lookToSave,
              image: compressedImage
          };

          const updatedCloset = [optimizedLook, ...savedLooks];
          
          try {
              // 3. Try to save to LocalStorage
              localStorage.setItem('glowai_closet', JSON.stringify(updatedCloset));
              setSavedLooks(updatedCloset);
              showToast("Look salvo no Closet!", "success");

              // 4. Update Supabase Training Log (User Action)
              if (currentLogId) {
                  // Fire and forget, don't await blocking UI
                  updateTrainingAction(currentLogId, 'SAVED');
              }

          } catch (e: any) {
              // 4. Handle Storage Quota Error
              if (e.name === 'QuotaExceededError' || e.code === 22) {
                  console.error("Storage Full");
                  showToast("Armazenamento cheio! Apague looks antigos.", "error");
              } else {
                  console.error("Storage Error", e);
                  showToast("Erro ao salvar look.", "error");
              }
          }
      } catch (e) {
          console.error("Compression failed", e);
          showToast("Erro ao processar imagem.", "error");
      }
  };

  const handleRemoveLook = (lookId: string) => {
      const updatedCloset = savedLooks.filter(look => look.id !== lookId);
      setSavedLooks(updatedCloset);
      localStorage.setItem('glowai_closet', JSON.stringify(updatedCloset));
      showToast("Look removido.", "info");
  };

  const handleOpenSavedLook = (look: SavedLook) => {
      setImage(look.image); 
      setGeneratedImage(look.image); 
      setCurrentLookId(look.id); 
      setCurrentLogId(null); // Saved looks have older/no logs attached directly in this session
      setIsReferenceMode(false); 

      let displayData: GeminiResponse;

      if (look.fullAnalysis) {
          displayData = look.fullAnalysis;
      } else {
        displayData = {
            look_name: look.title,
            reasoning: `Look criado e salvo em ${look.date}.`,
            dynamic_makeup_description_from_analysis: "",
            matched_ids: {},
            ui_color_swatches: { description: "Salvo", eyes_hex: "", lips_hex: "", cheeks_hex: "" },
            tutorial: {
                face: { technique_name: "Salvo", step_by_step: "Detalhes do tutorial original não disponíveis offline.", products: [], color_palette: [] },
                brows: { technique_name: "Salvo", step_by_step: "-", products: [], color_palette: [] },
                eyes: { technique_name: "Salvo", step_by_step: "-", products: [], color_palette: [] },
                lips: { technique_name: "Salvo", step_by_step: "-", products: [], color_palette: [] },
                hair_suggestion: ""
            },
            products_to_avoid: "",
            shopping_keywords: [],
            editing_guide: { face_bounding_box: [] }
        };
      }

      setAnalysisData(displayData);
      setState('RESULTS'); // Note: RESULTS usually implies a fresh flow, but here we view. 
      // If we wanted navigation here, we could use navigateTo('RESULTS').
      // But usually opening a modal-like result resets navigation or is top level.
      // Let's use navigateTo to allow "Back" to Dashboard.
      setNavHistory(prev => [...prev, state]);
  };

  /**
   * CORE ANALYSIS HANDLER
   * Includes the new "Face Verification Gate" to choose the correct canvas.
   */
  const handleStartAnalysis = useCallback(async () => {
    if (!image) return;

    // --- CHECK FOR MISSING BEAUTY ID (ERROR MSG) ---
    if (!isReferenceMode && !userProfile.referenceFace) {
        showToast("Por favor, configure seu Beauty ID com uma foto do rosto para prosseguir.", "error");
        return;
    }

    setState('ANALYZING');
    setGeneratedImage(null); 
    setCurrentLookId(null); 
    setCurrentLogId(null); // Reset Log ID
    setGenerationCanvas(null);

    try {
      const base64Data = image.split(',')[1];
      const mimeType = image.split(';')[0].split(':')[1];

      if (isReferenceMode) {
          // --- REFERENCE ANALYSIS MODE (Get The Look) ---
          
          // 1. FACE DETECTION GATE (NEW REQUEST)
          setLoadingMessage(t('loading.step1_ref'));
          
          const imgElement = new Image();
          await new Promise((resolve, reject) => {
              imgElement.onload = resolve;
              imgElement.onerror = reject;
              imgElement.src = image;
          });

          // Check if there is a face in the Reference Image before analyzing
          const hasFace = await faceService.detectFace(imgElement);

          if (!hasFace) {
              setLoadingMessage(""); 
              showToast("Não detectamos um rosto nesta imagem. Para analisar a maquiagem, precisamos de uma foto clara do rosto.", "error");
              setState('CAPTURE'); // Go back to avoid stuck state
              return; 
          }

          setLoadingMessage(t('loading.step2_ref'));
          // FIX: Pass 'language' to analyzeReferenceLook
          const result = await analyzeReferenceLook(base64Data, mimeType, language);
          setAnalysisData(result);
          
          // Log Reference Analysis
          const logId = await logAiInteraction({
              userId: userProfile.email || userProfile.name || 'anonymous',
              base64Image: base64Data,
              userContext: {
                  occasion: context,
                  style: 'REFERENCE_DECONSTRUCTION'
              },
              aiResponse: result
          });
          setCurrentLogId(logId);

      } else {
          // --- PERSONAL ANALYSIS MODE (New Look) ---
          
          setLoadingMessage(t('loading.step1_new'));
          
          let canvasToUse = image; // Default to uploaded image
          
          // Create HTMLImageElement for MediaPipe
          const imgElement = new Image();
          await new Promise((resolve, reject) => {
              imgElement.onload = resolve;
              imgElement.onerror = reject;
              imgElement.src = image;
          });

          // 1. Perform lightweight detection
          const hasFace = await faceService.detectFace(imgElement);

          if (hasFace) {
             console.log("✅ Face Detected. Verifying identity...");
             // 2. IDENTITY VERIFICATION GATE
             // Even if a face is detected, we check if it is the USER.
             // If it's a model (outfit photo) or a headless crop that looked like a face, 
             // Gemini will tell us to use the Beauty ID instead.
             let shouldUseBeautyId = false;

             if (userProfile.referenceFace) {
                 const refData = parseDataUri(userProfile.referenceFace);
                 if (refData) {
                     // Check matching with correct mime types using helper
                     const { isSamePerson, isHeadless } = await checkIdentityMatch(base64Data, mimeType, refData.base64, refData.mime);
                     
                     if (isHeadless || !isSamePerson) {
                         console.log("⚠️ Identity Mismatch or Headless detected by AI. Switching to Beauty ID.");
                         shouldUseBeautyId = true;
                     } else {
                         console.log("✅ Identity Match. Using Uploaded Image.");
                     }
                 }
             }

             if (shouldUseBeautyId && userProfile.referenceFace) {
                 canvasToUse = userProfile.referenceFace;
             } else {
                 canvasToUse = image;
             }
          } else {
             console.log("❌ No face in uploaded look. Switching to Beauty ID.");
             if (userProfile.referenceFace) {
                 canvasToUse = userProfile.referenceFace;
             } else {
                 console.warn("⚠️ No Beauty ID found. Using outfit image as fallback.");
             }
          }

          // Store the canvas for the generation step
          setGenerationCanvas(canvasToUse);

          // 2. CHECK & ANALYZE FACE SHAPE IF MISSING
          // If the user has a reference face but no Face Shape recorded, do it now.
          if (userProfile.referenceFace && !userProfile.faceShape) {
              setLoadingMessage(t('loading.step2_new'));
              try {
                  const refBase64 = userProfile.referenceFace.split(',')[1];
                  const refMime = userProfile.referenceFace.split(';')[0].split(':')[1];
                  const detectedShape = await identifyFaceShape(refBase64, refMime);
                  
                  // Update profile silently
                  const updatedProfile = { ...userProfile, faceShape: detectedShape as any };
                  setUserProfile(updatedProfile);
                  localStorage.setItem('glowai_profile', JSON.stringify(updatedProfile));
              } catch (e) {
                  console.warn("Lazy face shape detection failed, proceeding without it.");
              }
          }

          setLoadingMessage(t('loading.step3_new'));
          
          const finalProfile: UserProfile = {
            ...userProfile,
            style: tempStyle || userProfile.style || 'Elegant',
            // FIX: Ensure tempStyle overrides the profile styles list if selected
            styles: tempStyle ? [tempStyle] : userProfile.styles
          };

          setLoadingMessage(t('loading.step4_new'));
          const result = await analyzeLook(
            base64Data, 
            mimeType, 
            finalProfile, 
            context || "Special Event", 
            language, // <--- CHANGED: Uses current app language instead of 'pt'
            null // Explicitly SKIP passing referenceFace to analyzeLook text model (save tokens/time)
          );
          setAnalysisData(result);

          // --- LOG TRAINING DATA (SUPABASE) ---
          const logId = await logAiInteraction({
              userId: userProfile.email || userProfile.name || 'anonymous',
              base64Image: base64Data,
              userContext: {
                  skinType: finalProfile.skinType,
                  style: finalProfile.style,
                  styles: finalProfile.styles,
                  occasion: context
              },
              aiResponse: result
          });
          setCurrentLogId(logId);
      }
      
      setState('RESULTS');
    } catch (error) {
      console.error(error);
      let msg = "A IA encontrou dificuldade para processar esta imagem.";
      if (error instanceof Error) {
          if (error.message === 'errorApiResponse') {
              msg = "Não conseguimos ler os dados da maquiagem nesta imagem. Tente uma foto com melhor iluminação e qualidade.";
          }
      }
      setErrorMessage(msg);
      setState('ERROR');
    }
  }, [image, context, userProfile, isReferenceMode, tempStyle, language]); // Added 'language' to dependency array

  const handleGenerateTryOn = async () => {
    // Check for canvas availability in Personal Mode
    // In Reference Mode, we might wait for selfie upload
    if (!analysisData) return;
    
    // CASE A: Reference Mode (Get The Look) -> Requires Selfie Choice (Camera or Gallery)
    if (isReferenceMode) {
        setIsTryOnModalOpen(true);
        return;
    }

    // CASE B: Personal Mode -> Use the determined canvas (Selfie vs Beauty ID)
    const targetImage = generationCanvas || image;
    
    if (!targetImage) {
        showToast("Nenhuma imagem base encontrada.", "error");
        return;
    }

    setIsGeneratingImage(true);
    const userId = userProfile.email || userProfile.name || 'anonymous';
    
    try {
      const base64Data = targetImage.split(',')[1];
      const mimeType = targetImage.split(';')[0].split(':')[1];
      
      // Pass userId to generation function for logging
      const genImage = await generateCreativeLook(base64Data, mimeType, analysisData, userId);
      setGeneratedImage(genImage);
    } catch (e) {
      console.error("Image gen failed", e);
      showToast("Não foi possível gerar a simulação.", "error");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const resetApp = useCallback(() => {
    setImage(null);
    setGenerationCanvas(null);
    setContext("");
    setTempStyle(""); 
    setAnalysisData(null);
    setGeneratedImage(null);
    setIsGeneratingImage(false);
    setCurrentLookId(null);
    setCurrentLogId(null);
    setIsReferenceMode(false);
    setErrorMessage("");
    setState('DASHBOARD');
    setNavHistory([]); // Clear history on full reset
  }, []);

  const handleBackFromResults = () => {
    if (currentLookId) {
        // If we are viewing a saved look, we just go back to Dashboard (history logic)
        handleBack();
    } else {
        // If we are in a creation flow (Capture -> Analyzing -> Results)
        // We want to go back to CAPTURE state so user can change photo or context
        // We CLEAR the results but KEEP the input image
        setAnalysisData(null);
        setGeneratedImage(null);
        setState('CAPTURE');
    }
  };

  // --- NATIVE BACK BUTTON HANDLING ---
  useEffect(() => {
    // A. Push State Logic
    if (SUB_SCREENS.includes(state)) {
         // To prevent duplicates if React re-renders, check current history state
         if (window.history.state?.appState !== state) {
             window.history.pushState({ appState: state }, '', '');
         }
    }

    // B. Pop State Logic (Back Button)
    const handlePopState = (event: PopStateEvent) => {
        // Use internal history if available, otherwise reset
        if (navHistory.length > 0) {
            goBack();
        } else if (SUB_SCREENS.includes(state)) {
            resetApp();
        }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [state, resetApp, navHistory]); 

  // ... (Rest of render methods remain same)
  // ...
  const renderTryOnModal = () => {
      if (!isTryOnModalOpen) return null;

      return (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={() => setIsTryOnModalOpen(false)}>
            <div className="bg-white dark:bg-[#1E1E1E] w-full max-w-[430px] rounded-t-[32px] p-6 pb-12 animate-slide-up transition-colors" onClick={(e) => e.stopPropagation()}>
                <div className="w-12 h-1 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6"></div>
                
                <h3 className="font-serif text-2xl mb-2 text-center text-charcoal dark:text-white">
                    {t('results.try_on_modal')}
                </h3>
                <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-8">
                    {t('results.try_on_desc')}
                </p>

                <div className="space-y-3">
                    {/* OPTION 1: BEAUTY ID (IF AVAILABLE) */}
                    {userProfile.referenceFace && (
                        <button 
                            onClick={() => {
                                setIsTryOnModalOpen(false);
                                const refFace = userProfile.referenceFace!;
                                const userBase64 = refFace.split(',')[1];
                                const userMime = refFace.split(';')[0].split(':')[1];
                                processTryOnGeneration(userBase64, userMime);
                            }}
                            className="w-full text-left p-4 rounded-xl border bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 flex items-center gap-4 transition-colors active:scale-[0.98] group"
                        >
                            <div className="w-10 h-10 relative rounded-full overflow-hidden border-2 border-white dark:border-gray-700 shadow-sm">
                                 <img src={userProfile.referenceFace} alt="Beauty ID" className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1">
                                <span className="block font-bold text-sm text-green-800 dark:text-green-300">{t('results.use_id')}</span>
                                <span className="text-xs text-green-700/70 dark:text-green-400/70">{t('capture.id_calibrated_desc')}</span>
                            </div>
                            <div className="w-6 h-6 rounded-full bg-green-200 dark:bg-green-800 flex items-center justify-center text-green-700 dark:text-green-300">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                            </div>
                        </button>
                    )}

                    <button 
                        onClick={() => { 
                            setIsTryOnModalOpen(false); 
                            setCameraPurpose('TRY_ON'); 
                            setIsCameraOpen(true); 
                        }}
                        className="w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface border-gray-200 dark:border-dark-border hover:border-rose-300 dark:hover:border-rose-700 flex items-center gap-4 transition-colors active:scale-[0.98]"
                    >
                        <div className="w-10 h-10 bg-rose-50 dark:bg-rose-900/20 rounded-full flex items-center justify-center text-rose-500">
                             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-sm text-charcoal dark:text-white">{t('beauty_id.btn_camera')}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">Tirar uma selfie agora</span>
                        </div>
                    </button>
                    
                    <button 
                        onClick={() => { 
                            setIsTryOnModalOpen(false);
                            selfieInputRef.current?.click(); 
                        }}
                        className="w-full text-left p-4 rounded-xl border bg-white dark:bg-dark-surface border-gray-200 dark:border-dark-border hover:border-rose-300 dark:hover:border-rose-700 flex items-center gap-4 transition-colors active:scale-[0.98]"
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
            </div>
        </div>
      );
  };

  const renderLanguageModal = () => {
      if (!isLanguageModalOpen) return null;

      const langs = [
          { code: 'pt', label: t('language.pt'), flag: '🇧🇷' },
          { code: 'en', label: t('language.en'), flag: '🇺🇸' },
          { code: 'es', label: t('language.es'), flag: '🇪🇸' },
      ] as const;

      return (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in" onClick={() => setIsLanguageModalOpen(false)}>
            <div className="bg-white dark:bg-[#1E1E1E] w-full max-w-[430px] rounded-t-[32px] p-6 pb-12 animate-slide-up transition-colors" onClick={(e) => e.stopPropagation()}>
                <div className="w-12 h-1 bg-gray-300 dark:bg-gray-600 rounded-full mx-auto mb-6"></div>
                
                <h3 className="font-serif text-2xl mb-6 text-center text-charcoal dark:text-white">
                    {t('settings.select_language')}
                </h3>

                <div className="space-y-3">
                    {langs.map((l) => (
                        <button 
                            key={l.code}
                            onClick={() => {
                                setLanguage(l.code);
                                setIsLanguageModalOpen(false);
                            }}
                            className={`w-full text-left p-4 rounded-xl border flex items-center justify-between transition-colors active:scale-[0.98] ${
                                language === l.code 
                                ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' 
                                : 'bg-white dark:bg-dark-surface border-gray-200 dark:border-dark-border'
                            }`}
                        >
                            <div className="flex items-center gap-4">
                                <span className="text-2xl">{l.flag}</span>
                                <span className={`font-bold text-sm ${language === l.code ? 'text-charcoal dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>
                                    {l.label}
                                </span>
                            </div>
                            {language === l.code && (
                                <div className="w-6 h-6 rounded-full bg-rose-500 flex items-center justify-center text-white">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                </div>
                            )}
                        </button>
                    ))}
                </div>
            </div>
        </div>
      );
  };

  const renderHelpSupport = () => (
    <div className="h-full flex flex-col bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-white transition-colors animate-slide-up absolute inset-0 w-full overflow-hidden">
        <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex items-center gap-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-dark-card sticky top-0 z-10 shrink-0">
            <button onClick={handleBack} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <h1 className="font-serif text-xl font-bold flex-1">{t('help.title')}</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-2xl mx-auto w-full scrollbar-hide pb-24">
            
            {/* Contact Section */}
            <div className="bg-white dark:bg-dark-card rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-dark-border p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center text-blue-500 mb-4">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-charcoal dark:text-white mb-2">{t('help.contact_title')}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-xs">{t('help.contact_desc')}</p>
                <a 
                    href="mailto:suporte@makematch.com" 
                    className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-bold text-sm uppercase tracking-wide transition-colors flex items-center justify-center gap-2"
                >
                    {t('help.btn_email')}
                </a>
            </div>

            {/* Tutorial Reset Section */}
            <div className="bg-white dark:bg-dark-card rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-dark-border p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-rose-50 dark:bg-rose-900/20 rounded-full flex items-center justify-center text-rose-500 mb-4">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-charcoal dark:text-white mb-2">{t('help.tutorial_title')}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-xs">{t('help.tutorial_desc')}</p>
                <button 
                    onClick={handleResetTutorial}
                    className="w-full py-3 border border-rose-500 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/10 rounded-xl font-bold text-sm uppercase tracking-wide transition-colors"
                >
                    {t('help.btn_reset')}
                </button>
            </div>

        </div>
    </div>
  );

  const renderError = () => (
    <div className="h-full w-full flex flex-col items-center justify-center bg-[#FDFBF7] dark:bg-black p-8 text-center animate-fade-in absolute inset-0">
        <div className="w-24 h-24 bg-rose-50 dark:bg-rose-900/10 rounded-full flex items-center justify-center mb-6">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-rose-500 dark:text-rose-400">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
        </div>
        <h2 className="font-serif text-3xl font-bold text-charcoal dark:text-white mb-4">
            Ops, algo deu errado
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-10 max-w-sm mx-auto leading-relaxed font-medium">
            {errorMessage || "Não foi possível completar a análise. Verifique sua conexão ou tente usar uma foto diferente."}
        </p>
        <div className="flex flex-col gap-4 w-full max-w-xs">
            <button 
                onClick={() => setState('CAPTURE')}
                className="w-full py-4 bg-charcoal dark:bg-white text-white dark:text-black rounded-full font-bold text-sm uppercase tracking-widest shadow-lg hover:opacity-90 transition-opacity"
            >
                Tentar Outra Foto
            </button>
            <button 
                onClick={() => setState('DASHBOARD')}
                className="w-full py-4 bg-transparent border border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400 rounded-full font-bold text-sm uppercase tracking-widest hover:border-charcoal dark:hover:border-white hover:text-charcoal dark:hover:text-white transition-all"
            >
                Voltar ao Início
            </button>
        </div>
    </div>
  );

  const TermsContent = () => (
      <div className="prose prose-sm prose-rose dark:prose-invert max-w-none">
          {/* ... (Terms content remains static/legal/pt-only as requested by many apps, unless translation is provided for legal text specifically) ... */}
          <h3 className="font-serif text-xl font-bold mb-4 text-[#D4AF37]">TERMOS DE USO E POLÍTICA DE PRIVACIDADE</h3>
          <p className="text-xs text-gray-500 mb-4"><strong>Aplicativo:</strong> MakeMatch | <strong>Desenvolvido por:</strong> Grupo JMV Tech | <strong>Última Atualização:</strong> 23 de novembro de 2025</p>
          <p>Bem-vinda ao MakeMatch. Ao acessar, fazer login ou utilizar o aplicativo, você concorda com estes Termos de Uso e com a Política de Privacidade. Caso não concorde, por favor, não utilize o aplicativo.</p>
          {/* ... (rest of terms content) ... */}
      </div>
  );

  const renderTerms = () => (
    <div className="h-full flex flex-col bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-gray-100 animate-slide-up transition-colors absolute inset-0 w-full overflow-hidden">
        <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col h-full">
            <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex justify-between items-center border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-dark-card sticky top-0 z-10 md:rounded-b-2xl shrink-0">
                <button onClick={handleBack} className="p-2 -ml-2 hover:bg-gray-50 dark:hover:bg-white/10 rounded-full transition-colors">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                </button>
                <span className="font-serif text-lg font-bold">{t('settings.terms')}</span>
                <div className="w-8"></div>
            </div>
            <div className="p-8 overflow-y-auto scrollbar-hide pb-24 flex-1">
                <TermsContent />
            </div>
        </div>
    </div>
  );

  // NEW: Missing function that caused ReferenceError
  const renderTermsAgreement = () => (
    <div className="h-full flex flex-col bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-white animate-slide-up absolute inset-0 w-full overflow-hidden z-50">
        <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex items-center justify-center border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-dark-card sticky top-0 z-10 shrink-0 shadow-sm">
            <h1 className="font-serif text-lg font-bold uppercase tracking-widest text-[#D4AF37]">{t('terms.title')}</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pb-32 scrollbar-hide">
            <TermsContent />
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 pt-4 bg-white/95 dark:bg-dark-card/95 backdrop-blur-md border-t border-gray-100 dark:border-dark-border z-20 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <div className="flex items-start gap-3 mb-6">
                <div 
                    onClick={() => setTermsAcceptedCheckbox(!termsAcceptedCheckbox)}
                    className={`w-6 h-6 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${termsAcceptedCheckbox ? 'bg-rose-500 border-rose-500' : 'border-gray-300 dark:border-gray-600'}`}
                >
                    {termsAcceptedCheckbox && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug cursor-pointer" onClick={() => setTermsAcceptedCheckbox(!termsAcceptedCheckbox)}>
                    {t('terms.agree')}
                </p>
            </div>
            
            <div className="flex gap-3">
                <button 
                    onClick={handleDeclineTerms}
                    className="flex-1 py-4 border border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-300 rounded-full font-bold text-sm uppercase tracking-widest"
                >
                    {t('terms.decline')}
                </button>
                <button 
                    onClick={handleAcceptTerms}
                    disabled={!termsAcceptedCheckbox}
                    className="flex-[2] py-4 bg-charcoal dark:bg-white text-white dark:text-black rounded-full font-bold text-sm uppercase tracking-widest shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                    {t('terms.accept')}
                </button>
            </div>
        </div>
    </div>
  );

  const renderWelcome = () => (
    <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center relative overflow-hidden bg-[#FDFBF7] dark:bg-black transition-colors absolute inset-0">
        <div className="z-10 space-y-12 animate-fade-in-up w-full max-w-md">
            <Logo size="lg" />
            <div className="pt-8 space-y-4 w-full mx-auto">
                <div id="googleSignInBtn" className="w-full flex justify-center h-[50px]"></div>
                <button onClick={handleAppleSignIn} style={{ width: googleBtnWidth + 'px' }} className="h-[40px] mx-auto bg-black text-white rounded-full flex items-center justify-center gap-2 hover:bg-gray-900 transition-colors relative">
                    <span className="font-medium text-sm">{t('welcome.apple')}</span>
                </button>
                <div className="relative flex items-center justify-center py-2">
                     <div className="h-px bg-gray-200 dark:bg-gray-800 w-full absolute"></div>
                     <span className="bg-[#FDFBF7] dark:bg-black px-4 text-xs text-gray-400 font-bold uppercase relative z-10">{t('welcome.or')}</span>
                </div>
                <Button fullWidth onClick={handleStartOnboarding} variant="primary">{t('welcome.guest')}</Button>
            </div>
        </div>
    </div>
  );

  const renderCapture = () => (
    <div className="h-full flex flex-col bg-white dark:bg-black text-charcoal dark:text-white font-sans transition-colors absolute inset-0 w-full overflow-hidden">
        {/* Header - Minimalist with Close Button */}
        <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex justify-between items-center w-full max-w-5xl mx-auto shrink-0">
            <button 
                onClick={resetApp} 
                className="w-10 h-10 flex items-center justify-center -ml-2 hover:bg-gray-50 dark:hover:bg-white/10 rounded-full transition-colors"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
            <span className="font-serif text-lg font-bold text-gray-400 uppercase tracking-widest">
                {isReferenceMode ? t('capture.title_ref') : t('capture.title')}
            </span>
            <div className="w-8"></div>
        </div>

        <div className="flex-1 w-full max-w-5xl mx-auto flex flex-col md:flex-row md:items-start md:gap-12 px-8 pt-4 pb-8 overflow-y-auto scrollbar-hide">
             {/* ... content identical to original ... */}
             
             {/* Left Column: Headings & Upload */}
             <div className="md:w-1/2">
                <h1 className="font-serif text-[36px] md:text-[48px] text-center md:text-left mb-4 leading-tight text-[#1C1C1C] dark:text-white">
                    {isReferenceMode ? t('capture.heading_ref') : t('capture.heading')}
                </h1>
                
                {/* Helper Text Update */}
                <p className="text-center md:text-left text-gray-400 text-sm md:text-base mb-6 px-2 md:px-0 leading-relaxed font-medium">
                    {isReferenceMode 
                        ? t('capture.sub_ref')
                        : t('capture.sub')}
                </p>

                {/* --- BEAUTY ID STATUS COMPONENT --- */}
                {!isReferenceMode && (
                    userProfile.referenceFace ? (
                        <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-4 flex gap-4 mb-8 items-center animate-fade-in shadow-sm">
                             <div className="relative w-12 h-12 shrink-0">
                                <img src={userProfile.referenceFace} alt="Beauty ID" className="w-full h-full rounded-full object-cover border-2 border-white dark:border-gray-700 shadow-sm" />
                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-white border border-white dark:border-gray-800">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                </div>
                             </div>
                             <div className="flex-1">
                                <h4 className="font-bold text-sm text-green-700 dark:text-green-400 uppercase tracking-wide">{t('capture.id_calibrated')}</h4>
                                <p className="text-xs text-green-600 dark:text-green-500/80 leading-tight mt-0.5">
                                    {t('capture.id_calibrated_desc')}
                                </p>
                             </div>
                        </div>
                    ) : (
                        <div onClick={handleManageBeautyID} className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex gap-4 mb-8 items-center animate-fade-in shadow-sm cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/20 transition-colors group">
                             <div className="w-12 h-12 bg-amber-100 dark:bg-amber-800/30 rounded-full flex items-center justify-center text-amber-500 shrink-0">
                                 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                             </div>
                             <div className="flex-1">
                                <h4 className="font-bold text-sm text-amber-700 dark:text-amber-400 uppercase tracking-wide group-hover:underline">{t('capture.config_id')}</h4>
                                <p className="text-xs text-amber-600 dark:text-amber-500/80 leading-tight mt-0.5">
                                    {t('capture.config_id_desc')}
                                </p>
                             </div>
                             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-400"><path d="m9 18 6-6-6-6"/></svg>
                        </div>
                    )
                )}

                {/* --- IMAGE SELECTION AREA --- */}
                {image ? (
                    <div className="w-full aspect-[3/4] rounded-[32px] overflow-hidden shadow-xl relative mb-8 group border-4 border-white dark:border-dark-border max-w-sm mx-auto md:mx-0">
                        <img src={image} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                            onClick={() => { setImage(null); setIsReferenceMode(false); }}
                            className="absolute top-4 right-4 bg-white/20 backdrop-blur-md p-2 rounded-full text-white hover:bg-white/30 transition-colors"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {/* 1. Main Options (Personal Make) */}
                        <div className="flex gap-4">
                            <button 
                                onClick={triggerCamera}
                                className="flex-1 aspect-square bg-rose-50 dark:bg-dark-card rounded-[24px] border border-rose-100 dark:border-dark-border flex flex-col items-center justify-center gap-3 text-rose-900 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-white/5 transition-colors active:scale-[0.98]"
                            >
                                <div className="w-12 h-12 bg-white dark:bg-dark-surface rounded-full flex items-center justify-center text-gray-400 shadow-sm">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                                </div>
                                <span className="font-bold text-sm text-center">{t('capture.btn_camera')}</span>
                            </button>

                            <button 
                                onClick={triggerGallery}
                                className="flex-1 aspect-square bg-rose-50 dark:bg-dark-card rounded-[24px] border border-rose-100 dark:border-dark-border flex flex-col items-center justify-center gap-3 text-rose-900 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-white/5 transition-colors active:scale-[0.98]"
                            >
                                <div className="w-12 h-12 bg-white dark:bg-dark-surface rounded-full flex items-center justify-center text-gray-400 shadow-sm">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                </div>
                                <span className="font-bold text-sm leading-tight text-center">{t('capture.btn_gallery')}</span>
                            </button>
                        </div>
                    </div>
                )}
             </div>

             {/* Right Column: Context & Action */}
             <div className="md:w-1/2 flex flex-col justify-center h-full">
                {/* Hidden File Inputs */}
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                <input type="file" ref={refFaceInputRef} className="hidden" accept="image/*" onChange={handleReferenceFaceUpload} />
                
                {/* Context Input (Only relevant for Personal Mode) */}
                {!isReferenceMode && (
                    <div className="mb-auto mt-4 md:mt-12 space-y-6">
                        
                        {/* OCCASION INPUT - UPDATED LABEL AND PLACEHOLDER */}
                        <div className="space-y-2">
                            <label className="block font-serif text-lg text-charcoal dark:text-white font-bold pl-1">
                                {t('capture.input_occasion')}
                            </label>
                            <div className="bg-gray-50 dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-2xl p-4 flex items-center gap-3 focus-within:border-rose-400 focus-within:ring-1 focus-within:ring-rose-400 transition-all">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-white/5 flex items-center justify-center text-rose-400 shadow-sm">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                </div>
                                <input
                                    type="text"
                                    value={context}
                                    onChange={(e) => setContext(e.target.value)}
                                    placeholder={t('capture.placeholder_occasion')}
                                    className="w-full bg-transparent text-charcoal dark:text-white font-medium placeholder-gray-400 focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* STYLE SELECTOR (BUTTON TO MODAL) */}
                        <div className="space-y-2">
                            <label className="block font-serif text-lg text-charcoal dark:text-white font-bold pl-1">
                                {t('capture.input_style')}
                            </label>
                            <button 
                                onClick={() => setIsStyleModalOpen(true)}
                                className="w-full bg-gray-50 dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-2xl p-4 flex items-center justify-between hover:border-rose-300 dark:hover:border-rose-600 transition-colors group"
                            >
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="w-8 h-8 rounded-full bg-white dark:bg-white/5 flex items-center justify-center text-purple-400 shadow-sm shrink-0">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
                                    </div>
                                    <span className={`text-sm font-medium truncate ${tempStyle ? 'text-charcoal dark:text-white' : 'text-gray-400'}`}>
                                        {tempStyle || `${t('capture.placeholder_style')} (${userStylesLabel})`}
                                    </span>
                                </div>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 group-hover:text-rose-500 transition-colors shrink-0"><path d="m6 9 6 6 6-6"/></svg>
                            </button>
                        </div>
                    </div>
                )}

                {/* Footer Button */}
                <button 
                    onClick={handleStartAnalysis}
                    disabled={!image}
                    className={`w-full py-5 rounded-full font-bold text-sm uppercase tracking-widest shadow-lg active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-8 md:mt-12 ${
                        isReferenceMode 
                        ? 'bg-charcoal text-white hover:bg-black shadow-gray-400/30'
                        : 'bg-[#FF4D80] text-white shadow-rose-200 dark:shadow-none hover:bg-[#E04373]'
                    }`}
                >
                    {isReferenceMode ? t('capture.btn_decode') : t('capture.btn_analyze')}
                </button>
             </div>
        </div>
        
        {/* Style Selector Modal */}
        <StyleSelectorModal 
            isOpen={isStyleModalOpen} 
            onClose={() => setIsStyleModalOpen(false)} 
            selectedStyle={tempStyle} 
            onSelect={setTempStyle} 
            userStylesLabel={userStylesLabel}
        />
    </div>
  );

  const renderAnalyzing = () => (
    <div className="h-full flex flex-col items-center justify-center bg-rose-50 dark:bg-black p-8 relative overflow-hidden transition-colors absolute inset-0 w-full">
         
         {/* Background Texture */}
         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 dark:opacity-5 mix-blend-overlay"></div>
         
         {/* Central Animation Area */}
         <div className="relative z-10 flex flex-col items-center justify-center mb-8">
            
            {/* 1. Outer Pulse Ring (Slow Aura) */}
            <div className="absolute w-64 h-64 bg-rose-300/20 dark:bg-rose-500/10 rounded-full animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
            
            {/* 2. Middle Ring (Gold) */}
            <div className="absolute w-48 h-48 border border-[#D4AF37]/30 dark:border-[#D4AF37]/10 rounded-full animate-[spin_8s_linear_infinite]"></div>
            
            {/* 3. Inner Circle Container */}
            <div className="relative w-32 h-32 bg-white dark:bg-dark-card rounded-full shadow-2xl flex items-center justify-center z-10 border-4 border-rose-50 dark:border-dark-border">
                
                {/* 4. Magic Makeup Icon (SVG) */}
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="text-rose-500 dark:text-rose-400 animate-pulse">
                    <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="currentColor" stroke="none" opacity="0.2" className="animate-[pulse_2s_infinite]"/>
                    <path d="M18.5 5.5C18.5 5.5 14 5.5 14 10C14 14.5 18.5 14.5 18.5 14.5C18.5 14.5 23 14.5 23 10C23 5.5 18.5 5.5 18.5 5.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M14.2 9.8L5.5 18.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M4 20L5.5 18.5L4 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>

                {/* Orbiting Sparkle */}
                <div className="absolute inset-0 animate-[spin_3s_linear_infinite]">
                    <div className="w-3 h-3 bg-[#D4AF37] rounded-full absolute top-0 left-1/2 -translate-x-1/2 -mt-1.5 shadow-[0_0_10px_rgba(212,175,55,0.8)]"></div>
                </div>
            </div>
         </div>

         <div className="text-center z-10 space-y-3">
            <h3 className="font-serif text-2xl md:text-3xl text-charcoal dark:text-white font-medium tracking-tight">
                {isReferenceMode ? t('loading.title_ref') : t('loading.title_new')}
            </h3>
            <div className="h-6 overflow-hidden relative">
                <p className="font-sans text-rose-500 dark:text-rose-400 font-bold text-xs uppercase tracking-[0.2em] animate-pulse">
                    {loadingMessage}
                </p>
            </div>
         </div>
    </div>
  );

  const renderSettings = () => (
    <div className="h-full flex flex-col bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-white transition-colors animate-slide-up absolute inset-0 w-full overflow-hidden">
        <div className="p-6 pt-[calc(env(safe-area-inset-top)+1.5rem)] flex items-center gap-4 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-dark-card sticky top-0 z-10 shrink-0">
            <button onClick={handleBack} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <h1 className="font-serif text-xl font-bold flex-1">{t('settings.title')}</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-2xl mx-auto w-full scrollbar-hide pb-24">
            
            {/* Appearance */}
            <div className="bg-white dark:bg-dark-card rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-dark-border">
                <h3 className="font-bold text-sm text-gray-400 uppercase tracking-wider p-6 pb-2">{t('settings.appearance')}</h3>
                
                <div className="flex items-center justify-between p-6 py-4 border-b border-gray-50 dark:border-white/5">
                    <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center">
                            {isDarkMode ? (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                            ) : (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                            )}
                         </div>
                         <span className="font-medium">{t('settings.dark_mode')}</span>
                    </div>
                    <button 
                        onClick={toggleDarkMode}
                        className={`w-12 h-6 rounded-full transition-colors relative ${isDarkMode ? 'bg-green-500' : 'bg-gray-300'}`}
                    >
                        <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${isDarkMode ? 'left-7' : 'left-1'}`}></div>
                    </button>
                </div>

                {/* NEW LANGUAGE BUTTON */}
                <button 
                    onClick={() => setIsLanguageModalOpen(true)}
                    className="w-full text-left p-6 py-4 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between transition-colors"
                >
                    <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                         </div>
                         <div>
                             <span className="block font-medium">{t('settings.language')}</span>
                             <span className="text-xs text-gray-400">
                                 {language === 'pt' ? 'Português' : language === 'en' ? 'English' : 'Español'}
                             </span>
                         </div>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="m9 18 6-6-6-6"/></svg>
                </button>
            </div>

            {/* Account & Legal */}
            <div className="bg-white dark:bg-dark-card rounded-2xl overflow-hidden shadow-sm border border-gray-100 dark:border-dark-border">
                <h3 className="font-bold text-sm text-gray-400 uppercase tracking-wider p-6 pb-2">{t('settings.account')}</h3>
                
                <button 
                    onClick={() => navigateTo('TERMS')}
                    className="w-full text-left p-6 py-4 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between transition-colors border-b border-gray-50 dark:border-white/5"
                >
                    <span className="font-medium">{t('settings.terms')}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="m9 18 6-6-6-6"/></svg>
                </button>

                 <button 
                    onClick={handleManageBeautyID}
                    className="w-full text-left p-6 py-4 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between transition-colors border-b border-gray-50 dark:border-white/5"
                >
                    <span className="font-medium">{t('profile.beauty_id')}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><path d="m9 18 6-6-6-6"/></svg>
                </button>
                
                <button 
                    onClick={handleLogout}
                    className="w-full text-left p-6 py-4 hover:bg-red-50 dark:hover:bg-red-900/10 flex items-center justify-between transition-colors text-red-500"
                >
                    <span className="font-medium">{t('settings.logout')}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                </button>
            </div>

            <div className="text-center pt-8">
                <p className="text-xs text-gray-400 font-mono">MakeMatch v1.0.0 (Beta)</p>
                <p className="text-xs text-gray-300 mt-1">Desenvolvido por Grupo JMV Tech</p>
            </div>
        </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#FDFBF7] dark:bg-black text-charcoal dark:text-white transition-colors select-none">
      
      {/* GLOBAL TOAST */}
      {toast && (
        <Toast 
            message={toast.message} 
            type={toast.type} 
            onClose={() => setToast(null)} 
        />
      )}

      {/* RENDER CURRENT VIEW */}
      {state === 'LOADING' && (
          <div className="h-full flex items-center justify-center bg-[#FDFBF7] dark:bg-black">
              {/* Simple Loading Spinner */}
              <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
      )}

      {state === 'WELCOME' && renderWelcome()}
      
      {state === 'TERMS_AGREEMENT' && renderTermsAgreement()}

      {state === 'ONBOARDING' && (
        <OnboardingFlow 
            onComplete={handleOnboardingComplete} 
            onBack={() => {
                 // Check if coming from edit profile
                 if (userProfile.skinType) {
                    setState('DASHBOARD');
                 } else {
                    handleLogout(); // Back from onboarding (new user) -> Logout
                 }
            }}
            initialProfile={userProfile}
        />
      )}

      {state === 'DASHBOARD' && (
        <Dashboard 
            onStartNewLook={handleStartNewLook}
            onAnalyzeReference={triggerReferenceAnalysis}
            onOpenProfile={handleOpenProfile}
            onEditProfile={handleEditProfile}
            onManageBeautyID={handleManageBeautyID}
            onOpenSettings={handleOpenSettings}
            onOpenHelp={() => navigateTo('HELP_SUPPORT')} 
            onLogout={handleLogout}
            onSelectLook={handleOpenSavedLook}
            onRemoveLook={handleRemoveLook}
            savedLooks={savedLooks}
            userProfile={userProfile}
        />
      )}

      {state === 'BEAUTY_ID_MANAGE' && (
          <BeautyIDView 
            currentProfile={userProfile} 
            onSave={handleBeautyIDUpdate}
            onBack={handleBack}
          />
      )}

      {state === 'CAPTURE' && renderCapture()}

      {state === 'ANALYZING' && renderAnalyzing()}

      {state === 'RESULTS' && analysisData && (
        <ResultsView 
            data={analysisData} 
            generatedImage={generatedImage}
            originalImage={generationCanvas || image || ""}
            onReset={resetApp}
            onBack={handleBackFromResults}
            onGenerateImage={handleGenerateTryOn}
            isGeneratingImage={isGeneratingImage}
            onSave={handleSaveLook}
            onRemove={handleRemoveLook}
            initialLookId={currentLookId}
            isReferenceMode={isReferenceMode}
        />
      )}

      {state === 'SETTINGS' && renderSettings()}

      {state === 'TERMS' && renderTerms()}

      {state === 'HELP_SUPPORT' && renderHelpSupport()}

      {state === 'ERROR' && renderError()}

      {/* Hidden File Input for Reference Analysis Upload from Dashboard */}
      <input 
        type="file" 
        ref={referenceAnalysisInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleReferenceAnalysisUpload} 
      />

      {/* Hidden File Input for Try-On Selfie Upload */}
      <input 
        type="file" 
        ref={selfieInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleSelfieUploadForTryOn} 
      />

      {/* Render Modals */}
      {renderTryOnModal()}
      {renderLanguageModal()}
    </div>
  );
};

export default App;
