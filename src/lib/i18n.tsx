import React, { createContext, useContext, useEffect, useState } from 'react';
import { Globe } from 'lucide-react';

export type LanguageCode = 'en' | 'hi' | 'gu';

const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    brand: 'HireSmart AI',
    'nav.home': 'Home',
    'nav.jobs': 'Find Jobs',
    'nav.companies': 'Companies',
    'nav.resources': 'Career Resources',
    'nav.about': 'About',
    'nav.login': 'Login',
    'nav.getStarted': 'Get Started',
    'nav.dashboard': 'Overview',
    'nav.applications': 'My Applications',
    'nav.pipeline': 'ATS Pipeline',
    'nav.manageJobs': 'Manage Jobs',
    'nav.company': 'Company & Team',
    'nav.interviews': 'Interviews',
    'nav.assessments': 'Assessments',
    'nav.resume': 'My Resume',
    'nav.guidance': 'Career Guidance',
    'nav.aiStudio': 'AI Studio',
    'nav.messages': 'Messages',
    'nav.reports': 'Analytics & Reports',
    'nav.admin': 'Admin Console',
    'nav.profile': 'Profile & Settings',
    'nav.architecture': 'API Blueprint',
    'nav.academy': 'Video Academy',
    'nav.signOut': 'Sign Out',
    'hero.badge': 'AI-Powered Smart Career & Recruitment Platform',
    'hero.title1': 'Discover Your Next',
    'hero.titleHighlight': 'Career Opportunity',
    'hero.subtitle': 'Find the right job, connect with top companies, and build your future with AI-powered career guidance.',
    'hero.searchJobs': 'Search Jobs',
    'hero.explore': 'Explore Opportunities',
    'hero.ctaTitle': 'Your Dream Career Starts Here.',
    'dash.welcome': 'Welcome back',
    'dash.badges': 'Career Achievement Badges',
    'dash.profileProgress': 'Profile Completion Progress',
  },
  hi: {
    brand: 'HireSmart AI',
    'nav.home': 'होम',
    'nav.jobs': 'नौकरियाँ खोजें',
    'nav.companies': 'कंपनियाँ',
    'nav.resources': 'करियर संसाधन',
    'nav.about': 'हमारे बारे में',
    'nav.login': 'लॉगिन',
    'nav.getStarted': 'शुरू करें',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.applications': 'मेरे आवेदन',
    'nav.pipeline': 'ATS पाइपलाइन',
    'nav.manageJobs': 'नौकरी प्रबंधन',
    'nav.company': 'कंपनी और टीम',
    'nav.interviews': 'साक्षात्कार',
    'nav.assessments': 'मूल्यांकन',
    'nav.resume': 'मेरा रिज़्यूमे',
    'nav.guidance': 'करियर मार्गदर्शन',
    'nav.aiStudio': 'AI स्टूडियो',
    'nav.messages': 'संदेश',
    'nav.reports': 'विश्लेषण और रिपोर्ट',
    'nav.admin': 'एडमिन कंसोल',
    'nav.profile': 'प्रोफ़ाइल और सेटिंग्स',
    'nav.architecture': 'API ब्लूप्रिंट',
    'nav.academy': 'वीडियो एकेडमी',
    'nav.signOut': 'लॉग आउट',
    'hero.badge': 'AI-संचालित स्मार्ट करियर और भर्ती प्लेटफ़ॉर्म',
    'hero.title1': 'अपना अगला',
    'hero.titleHighlight': 'करियर अवसर खोजें',
    'hero.subtitle': 'सही नौकरी खोजें, शीर्ष कंपनियों से जुड़ें और AI करियर मार्गदर्शन के साथ अपना भविष्य बनाएँ।',
    'hero.searchJobs': 'नौकरियाँ खोजें',
    'hero.explore': 'अवसर देखें',
    'hero.ctaTitle': 'आपके सपनों का करियर यहाँ से शुरू होता है।',
    'dash.welcome': 'वापस स्वागत है',
    'dash.badges': 'करियर उपलब्धि बैज',
    'dash.profileProgress': 'प्रोफ़ाइल पूर्णता प्रगति',
  },
  gu: {
    brand: 'HireSmart AI',
    'nav.home': 'હોમ',
    'nav.jobs': 'નોકરીઓ શોધો',
    'nav.companies': 'કંપનીઓ',
    'nav.resources': 'કારકિર્દી સંસાધનો',
    'nav.about': 'અમારા વિશે',
    'nav.login': 'લોગિન',
    'nav.getStarted': 'શરૂ કરો',
    'nav.dashboard': 'ડેશબોર્ડ',
    'nav.applications': 'મારી અરજીઓ',
    'nav.pipeline': 'ATS પાઇપલાઇન',
    'nav.manageJobs': 'નોકરી સંચાલન',
    'nav.company': 'કંપની અને ટીમ',
    'nav.interviews': 'ઇન્ટરવ્યુ',
    'nav.assessments': 'મૂલ્યાંકન',
    'nav.resume': 'મારો રિઝ્યુમે',
    'nav.guidance': 'કારકિર્દી માર્ગદર્શન',
    'nav.aiStudio': 'AI સ્ટુડિયો',
    'nav.messages': 'સંદેશાઓ',
    'nav.reports': 'એનાલિટિક્સ અને રિપોર્ટ્સ',
    'nav.admin': 'એડમિન કન્સોલ',
    'nav.profile': 'પ્રોફાઇલ અને સેટિંગ્સ',
    'nav.architecture': 'API બ્લુપ્રિન્ટ',
    'nav.academy': 'વિડિયો એકેડેમી',
    'nav.signOut': 'લોગ આઉટ',
    'hero.badge': 'AI-સંચાલિત સ્માર્ટ કારકિર્દી અને ભરતી પ્લેટફોર્મ',
    'hero.title1': 'તમારી આગામી',
    'hero.titleHighlight': 'કારકિર્દી તક શોધો',
    'hero.subtitle': 'યોગ્ય નોકરી શોધો, શ્રેષ્ઠ કંપનીઓ સાથે જોડાઓ અને AI કારકિર્દી માર્ગદર્શન સાથે ભવિષ્ય બનાવો.',
    'hero.searchJobs': 'નોકરીઓ શોધો',
    'hero.explore': 'તકો જુઓ',
    'hero.ctaTitle': 'તમારા સપનાની કારકિર્દી અહીંથી શરૂ થાય છે.',
    'dash.welcome': 'ફરી સ્વાગત છે',
    'dash.badges': 'કારકિર્દી સિદ્ધિ બેજ',
    'dash.profileProgress': 'પ્રોફાઇલ પૂર્ણતા પ્રગતિ',
  },
};

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key, fallback) => fallback || key,
});

const STORAGE_KEY = 'hiresmart_lang';

function getInitialLang(): LanguageCode {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'gu') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(getInitialLang);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = (code: LanguageCode) => setLangState(code);
  const t = (key: string, fallback?: string) =>
    TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || fallback || key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <label
      className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-[#1E2E52] bg-white dark:bg-[#131F3D] text-slate-700 dark:text-slate-200 text-xs font-medium shrink-0 ${className}`}
      title="Select Language"
    >
      <Globe className="w-3.5 h-3.5 text-[#4169E1] dark:text-[#22D3EE] shrink-0" />
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as LanguageCode)}
        aria-label="Language"
        className="bg-transparent focus:outline-none cursor-pointer text-xs font-semibold pr-1"
      >
        <option value="en">EN</option>
        <option value="hi">हिंदी</option>
        <option value="gu">ગુજરાતી</option>
      </select>
    </label>
  );
}
