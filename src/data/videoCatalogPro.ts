import type { VideoItem, VideoScene } from './videoTypes';

function sumDur(scenes: VideoScene[]): number {
  return scenes.reduce((acc, s) => acc + s.durationSec, 0);
}

function makeVideo(base: Omit<VideoItem, 'durationSec'>): VideoItem {
  return { ...base, durationSec: sumDur(base.scenes) };
}

export const PRO_VIDEOS: VideoItem[] = [
  // ── 4. Recruiter Feature Videos (8) ────────────────────────────────────────
  makeVideo({
    id: 'rec-register',
    category: 'recruiter',
    level: 'Beginner',
    targetView: 'company',
    accentFrom: '#047857',
    accentTo: '#10B981',
    previewVisual: 'auth-login',
    title: {
      en: 'Recruiter & Company Registration Setup',
      hi: 'रिक्रूटर और कंपनी रजिस्ट्रेशन सेटअप',
      gu: 'રિક્રૂટર અને કંપની રજીસ્ટ્રેશન સેટઅપ',
    },
    summary: {
      en: 'Register an employer workspace, invite HR Managers or Recruiters, and configure secure role-based hiring permissions.',
      hi: 'कंपनी खाता बनाएँ, HR और रिक्रूटर टीम जोड़ें और भूमिका-आधारित अनुमतियाँ समझें।',
      gu: 'કંપની ખાતું બનાવો, HR અને રિક્રૂટર ટીમને જોડો અને પરમિશન્સ સેટ કરો.',
    },
    scenes: [
      {
        id: 'rr-1',
        durationSec: 16,
        visual: 'auth-login',
        badge: 'Employer Onboarding',
        heading: 'Register as Company & Invite Your Team',
        uiCallout: 'Choose Company (Employer) role during registration',
        highlightLabel: 'Scoped Company RBAC',
        narration: {
          en: 'Select Company when registering to spin up your organization workspace. From there, company admins manage HR Managers and Recruiters whose access stays strictly scoped to your own vacancies and applicants.',
          hi: 'पंजीकरण के समय Company भूमिका चुनें ताकि आपकी टीम के लिए सुरक्षित भर्ती वर्कस्पेस तैयार हो सके।',
          gu: 'રજીસ્ટ્રેશન વખતે Company પસંદ કરો જેથી તમારી ટીમ માટે સુરક્ષિત વર્કસ્પેસ બની શકે.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-company',
    category: 'recruiter',
    level: 'Essential',
    targetView: 'company',
    accentFrom: '#0F766E',
    accentTo: '#34D399',
    previewVisual: 'company-profile',
    title: {
      en: 'Creating a Verified Company Profile',
      hi: 'सत्यापित कंपनी प्रोफ़ाइल बनाना',
      gu: 'ચકાસાયેલ કંપની પ્રોફાઇલ બનાવવી',
    },
    summary: {
      en: 'Showcase your brand, culture, and industry details—and submit registration records for the public Verified Employer badge.',
      hi: 'अपनी कंपनी की जानकारी, संस्कृति और सत्यापन दस्तावेज़ जोड़ें।',
      gu: 'તમારી કંપનીની વિગતો, સંસ્કૃતિ અને વેરિફિકેશન દસ્તાવેજો સબમિટ કરો.',
    },
    scenes: [
      {
        id: 'rc-1',
        durationSec: 16,
        visual: 'company-profile',
        badge: 'Employer Branding',
        heading: 'Build Candidate Trust with Verification',
        uiCallout: 'Submit registration details → Super Admin reviews → Verified badge',
        highlightLabel: 'Higher Apply Rates',
        narration: {
          en: 'Open Company and Team to update your description, location, industry, and culture highlights. Submit registration information for Super Admin approval so candidates see your Verified Employer badge.',
          hi: 'Company & Team से प्रोफ़ाइल अपडेट करें और सत्यापन दस्तावेज़ भेजकर Verified बैज प्राप्त करें।',
          gu: 'Company & Team માં માહિતી અપડેટ કરી Verified Employer બેજ માટે અરજી કરો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-post-job',
    category: 'recruiter',
    level: 'Essential',
    targetView: 'manage-jobs',
    accentFrom: '#059669',
    accentTo: '#22D3EE',
    previewVisual: 'job-post',
    title: {
      en: 'Posting, Editing & Deleting Job Vacancies',
      hi: 'जॉब वेकेंसी पोस्ट, एडिट और मैनेज करना',
      gu: 'જોબ વેકેન્સી પોસ્ટ, એડિટ અને મેનેજ કરવી',
    },
    summary: {
      en: 'Publish vacancies with salary ranges, skills, deadlines, and AI-assisted job description drafting—plus easy edits and moderation tracking.',
      hi: 'AI ड्राफ्ट सहायता के साथ नई नौकरियाँ प्रकाशित करें और मौजूदा लिस्टिंग प्रबंधित करें।',
      gu: 'AI ડ્રાફ્ટની મદદથી નોકરીઓ પોસ્ટ કરો અને સરળતાથી એડિટ કે ડિલીટ કરો.',
    },
    scenes: [
      {
        id: 'rpj-1',
        durationSec: 17,
        visual: 'job-post',
        badge: 'Vacancy Management',
        heading: 'Draft Faster with AI & Publish Clearly',
        uiCallout: 'Add salary min/max, skills, deadline & click Draft with AI',
        highlightLabel: 'Moderation-Ready',
        narration: {
          en: 'In Manage Jobs, click Create Vacancy. Fill in role title, experience, salary range, and required skills—or click Draft with AI to pre-populate responsibilities and qualifications before reviewing and publishing.',
          hi: 'Manage Jobs में नई वेकेंसी बनाएँ, वेतन व स्किल्स भरें और आवश्यकतानुसार AI से विवरण ड्राफ्ट करें।',
          gu: 'Manage Jobs માં નવી વેકેન્સી બનાવો, પગાર અને સ્કિલ્સ ઉમેરો અને AI થી વર્ણન તૈયાર કરો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-manage-apps',
    category: 'recruiter',
    level: 'Essential',
    targetView: 'pipeline',
    accentFrom: '#1D4ED8',
    accentTo: '#10B981',
    previewVisual: 'ats-pipeline',
    title: {
      en: 'Managing Applications in the 7-Stage ATS',
      hi: '7-स्टेज ATS में आवेदन प्रबंधित करना',
      gu: '7-સ્ટેજ ATS માં અરજીઓ મેનેજ કરવી',
    },
    summary: {
      en: 'Filter incoming applicants, inspect resumes and cover letters side-by-side, and record structured review notes.',
      hi: 'प्राप्त आवेदनों को फ़िल्टर करें, रिज़्यूमे देखें और टीम के साथ समीक्षा नोट्स साझा करें।',
      gu: 'આવેલી અરજીઓને ફિલ્ટર કરો, રિઝ્યુમે જુઓ અને રિવ્યૂ નોટ્સ નોંધો.',
    },
    scenes: [
      {
        id: 'rma-1',
        durationSec: 16,
        visual: 'ats-pipeline',
        badge: 'ATS Workbench',
        heading: 'Centralize Every Candidate Review',
        uiCallout: 'Compare candidates side-by-side & move stages cleanly',
        highlightLabel: 'Shared Audit History',
        narration: {
          en: 'Open ATS Pipeline to see all candidates applying to your company’s roles. Review cover letters, skill overlaps, assessment scores, and update stages with clear notes saved to each candidate’s timeline.',
          hi: 'ATS Pipeline में सभी आवेदकों की समीक्षा करें, तुलना करें और स्पष्ट नोट्स के साथ अगले चरण में भेजें।',
          gu: 'ATS Pipeline માં તમામ અરજદારોની સરખામણી કરો અને સ્પષ્ટ નોટ્સ સાથે આગળના તબક્કામાં ખસેડો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-ai-match',
    category: 'recruiter',
    level: 'Pro',
    targetView: 'ai-studio',
    accentFrom: '#4F46E5',
    accentTo: '#10B981',
    previewVisual: 'ai-match',
    title: {
      en: 'AI Candidate Matching & Explainable Ranking',
      hi: 'AI उम्मीदवार मैचिंग और रैंकिंग',
      gu: 'AI ઉમેદવાર મેચિંગ અને રેન્કિંગ',
    },
    summary: {
      en: 'Rank applicants transparently by matched and missing skills inside AI Studio—supporting human hiring decisions without automated rejections.',
      hi: 'स्पष्ट कौशल विश्लेषण के साथ उम्मीदवारों की रैंकिंग देखें—निर्णय हमेशा मानव टीम के पास रहता है।',
      gu: 'સ્પષ્ટ સ્કિલ વિશ્લેષણ સાથે ઉમેદવાર રેન્કિંગ જુઓ—અંતિમ નિર્ણય હંમેશા HR ટીમનો રહે છે.',
    },
    scenes: [
      {
        id: 'ram-1',
        durationSec: 17,
        visual: 'ai-match',
        badge: 'Explainable Ranking',
        heading: 'Rank Faster Without Blind Automation',
        uiCallout: 'Shows score /100, matched/missing skills & HR decision note',
        highlightLabel: 'Human-First Ethics',
        narration: {
          en: 'Use the Candidate Ranking tab inside AI Studio to compute explainable scores for your open roles. Every score explains matched and missing skills so recruiters make informed, fair decisions—AI never auto-rejects applicants.',
          hi: 'AI Studio में Candidate Ranking से स्पष्ट स्कोर देखें। AI कभी भी किसी उम्मीदवार को स्वतः अस्वीकार नहीं करता।',
          gu: 'AI Studio માં Candidate Ranking થી પારદર્શક સ્કોર જુઓ. AI ક્યારેય આપમેળે અરજી નકારતું નથી.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-shortlist',
    category: 'recruiter',
    level: 'Essential',
    targetView: 'pipeline',
    accentFrom: '#0E7490',
    accentTo: '#10B981',
    previewVisual: 'ats-pipeline',
    title: {
      en: 'Shortlisting, Bulk Stage Actions & Decisions',
      hi: 'शॉर्टलिस्टिंग और बल्क स्टेज अपडेट',
      gu: 'શોર્ટલિસ્ટિંગ અને બલ્ક સ્ટેજ અપડેટ',
    },
    summary: {
      en: 'Move qualified candidates to Shortlisted, Assessment, or Selected efficiently—individually or in bulk—while notifying candidates automatically.',
      hi: 'योग्य उम्मीदवारों को अकेले या समूह में शॉर्टलिस्ट करें और तुरंत सूचना भेजें।',
      gu: 'યોગ્ય ઉમેદવારોને એકસાથે શોર્ટલિસ્ટ કરો અને આપમેળે નોટિફિકેશન મોકલો.',
    },
    scenes: [
      {
        id: 'rs-1',
        durationSec: 15,
        visual: 'ats-pipeline',
        badge: 'Fast Decisions',
        heading: 'Advance Candidates with Automatic Alerts',
        uiCallout: 'Shortlist · Assessment · Interview · Selected · Rejected',
        highlightLabel: 'Candidate Notifications',
        narration: {
          en: 'Select single or multiple applications in the ATS Pipeline to move them to Shortlisted, Assessment, or Rejected with a thoughtful note. Candidates immediately receive an in-app notification.',
          hi: 'ATS पाइपलाइन से एक या अनेक आवेदनों को अगले चरण में भेजें और उम्मीदवारों को तुरंत सूचित करें।',
          gu: 'ATS પાઇપલાઇનમાંથી એક કે વધુ અરજીઓ આગળના તબક્કામાં મોકલી તરત જ જાણ કરો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-interviews',
    category: 'recruiter',
    level: 'Essential',
    targetView: 'interviews',
    accentFrom: '#0284C7',
    accentTo: '#6366F1',
    previewVisual: 'interview-schedule',
    title: {
      en: 'Scheduling Interviews & Recording Feedback',
      hi: 'इंटरव्यू शेड्यूल करना और फीडबैक दर्ज करना',
      gu: 'ઇન્ટરવ્યુ શેડ્યૂલ કરવો અને ફીડબેક નોંધવો',
    },
    summary: {
      en: 'Book technical, HR, and final panel rounds with meeting links, automatically alert candidates, and capture structured interview feedback.',
      hi: 'मीटिंग लिंक के साथ इंटरव्यू राउंड तय करें और पैनल फीडबैक सुरक्षित रूप से सहेजें।',
      gu: 'મીટિંગ લિંક સાથે ઇન્ટરવ્યુ રાઉન્ડ ગોઠવો અને પેનલ ફીડબેક સેવ કરો.',
    },
    scenes: [
      {
        id: 'ri-1',
        durationSec: 16,
        visual: 'interview-schedule',
        badge: 'Panel Coordination',
        heading: 'Schedule Rounds & Capture Rubric Scores',
        uiCallout: 'Meeting link · round label · date/time · structured scorecard',
        highlightLabel: 'Syncs with Candidates',
        narration: {
          en: 'Open Interviews to schedule a new technical or HR round with date, time, and meeting link. After the call, record structured feedback notes and ratings visible solely to authorized hiring staff.',
          hi: 'Interviews टैब में तारीख, समय और मीटिंग लिंक जोड़ें और इंटरव्यू के बाद स्पष्ट फीडबैक दर्ज करें।',
          gu: 'Interviews ટેબમાં તારીખ, સમય અને લિંક ઉમેરી ઇન્ટરવ્યુ પછી સ્પષ્ટ ફીડબેક નોંધો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'rec-analytics',
    category: 'recruiter',
    level: 'Pro',
    targetView: 'reports',
    accentFrom: '#101B3D',
    accentTo: '#10B981',
    previewVisual: 'analytics-chart',
    title: {
      en: 'Recruitment Analytics & CSV Report Exports',
      hi: 'भर्ती एनालिटिक्स और CSV रिपोर्ट डाउनलोड',
      gu: 'ભરતી એનાલિટિક્સ અને CSV રિપોર્ટ એક્સપોર્ટ',
    },
    summary: {
      en: 'Track funnel conversion, active vacancies, monthly application trends, and download real CSV reports for leadership reviews.',
      hi: 'आवेदन रुझान, हायरिंग दर और पाइपलाइन चार्ट देखें और CSV रिपोर्ट डाउनलोड करें।',
      gu: 'હાયરિંગ રેટ, અરજી ટ્રેન્ડ્સ અને પાઇપલાઇન ચાર્ટ જોઈ CSV રિપોર્ટ ડાઉનલોડ કરો.',
    },
    scenes: [
      {
        id: 'ra-1',
        durationSec: 16,
        visual: 'analytics-chart',
        badge: 'Hiring Metrics',
        heading: 'Visualize Funnel Health & Export Data',
        uiCallout: 'Interactive Chart.js dashboards + CSV Export endpoint',
        highlightLabel: 'Live DB Metrics',
        narration: {
          en: 'Open Analytics and Reports to inspect monthly application volume, stage-by-stage distribution, and hiring conversion rates. Export clean CSV files anytime for offline stakeholder reporting.',
          hi: 'Analytics & Reports में मासिक आवेदन रुझान और चयन दर देखें तथा एक क्लिक में CSV डाउनलोड करें।',
          gu: 'Analytics & Reports માં માસિક ટ્રેન્ડ્સ અને કન્વર્ઝન રેટ જોઈ CSV ફાઇલ એક્સપોર્ટ કરો.',
        },
      },
    ],
  }),

  // ── 5. Admin Feature Videos (6) ────────────────────────────────────────────
  makeVideo({
    id: 'adm-dashboard',
    category: 'admin',
    level: 'Pro',
    targetView: 'admin-console',
    accentFrom: '#B45309',
    accentTo: '#F59E0B',
    previewVisual: 'admin-dashboard',
    title: {
      en: 'Super Admin Dashboard & Executive Oversight',
      hi: 'सुपर एडमिन डैशबोर्ड और प्लेटफ़ॉर्म निगरानी',
      gu: 'સુપર એડમિન ડેશબોર્ડ અને મોનિટરિંગ',
    },
    summary: {
      en: 'Monitor total users, registered employers, open vacancies, pending approvals, MRR subscriptions, and platform-wide announcements.',
      hi: 'उपयोगकर्ताओं, कंपनियों, नौकरियों, राजस्व और घोषणाओं की एक जगह निगरानी करें।',
      gu: 'યુઝર્સ, કંપનીઓ, નોકરીઓ, રેવેન્યુ અને જાહેરાતોનું એક જ જગ્યાએ સંચાલન કરો.',
    },
    scenes: [
      {
        id: 'ad-1',
        durationSec: 16,
        visual: 'admin-dashboard',
        badge: 'Executive Control',
        heading: 'Real-Time Health Across All Modules',
        uiCallout: 'Users · Verifications · Moderation · Taxonomy · Revenue · Audit',
        highlightLabel: 'Super Admin Only',
        narration: {
          en: 'The Super Admin workspace provides unified visibility across every user, company verification queue, job moderation decision, taxonomy group, announcement banner, and subscription metric.',
          hi: 'सुपर एडमिन कंसोल सभी उपयोगकर्ताओं, वेरिफिकेशन, मॉडरेशन, रेवेन्यू और ऑडिट लॉग पर पूरा नियंत्रण देता है।',
          gu: 'સુપર એડમિન કન્સોલ તમામ યુઝર્સ, વેરિફિકેશન, મોડરેશન અને ઓડિટ લોગ પર નિયંત્રણ આપે છે.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'adm-users',
    category: 'admin',
    level: 'Essential',
    targetView: 'admin-console',
    accentFrom: '#D97706',
    accentTo: '#FB923C',
    previewVisual: 'admin-users',
    title: {
      en: 'User Management & Account Governance',
      hi: 'यूज़र प्रबंधन और खाता नियंत्रण',
      gu: 'યુઝર મેનેજમેન્ટ અને એકાઉન્ટ કંટ્રોલ',
    },
    summary: {
      en: 'Inspect roles, organizations, and join dates across all accounts, and suspend or reactivate non-admin users with full audit logging.',
      hi: 'सभी खातों की भूमिकाएँ देखें और आवश्यक होने पर खाते सस्पेंड या पुनः सक्रिय करें।',
      gu: 'તમામ એકાઉન્ટ્સની વિગતો તપાસો અને જરૂર મુજબ સસ્પેન્ડ કે રીએક્ટિવેટ કરો.',
    },
    scenes: [
      {
        id: 'au-1',
        durationSec: 15,
        visual: 'admin-users',
        badge: 'Access Control',
        heading: 'Protect Platform Integrity Safely',
        uiCallout: 'Suspend / Reactivate actions logged automatically',
        highlightLabel: 'Audit-Trail Verified',
        narration: {
          en: 'In the Users tab of Admin Console, review every candidate, recruiter, company admin, and consultant. Suspend suspicious accounts or reactivate reviewed users—every action writes to the immutable audit trail.',
          hi: 'Admin Console के Users टैब से किसी भी खाते की जांच कर सस्पेंड या पुनः सक्रिय करें।',
          gu: 'Admin Console ના Users ટેબમાંથી એકાઉન્ટ તપાસી સસ્પેન્ડ કે રીએક્ટિવેટ કરો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'adm-verify',
    category: 'admin',
    level: 'Essential',
    targetView: 'admin-verifications',
    accentFrom: '#047857',
    accentTo: '#F59E0B',
    previewVisual: 'admin-verify',
    title: {
      en: 'Employer Verification Workflow',
      hi: 'कंपनी सत्यापन प्रक्रिया',
      gu: 'કંપની વેરિફિકેશન પ્રક્રિયા',
    },
    summary: {
      en: 'Review company registration numbers and tax records, then approve or reject employer verification requests to keep listings trustworthy.',
      hi: 'कंपनी पंजीकरण संख्या और दस्तावेज़ों की समीक्षा कर Approve या Reject करें।',
      gu: 'કંપની રજીસ્ટ્રેશન નંબર અને દસ્તાવેજો ચકાસી મંજૂર કે નામંજૂર કરો.',
    },
    scenes: [
      {
        id: 'av-1',
        durationSec: 16,
        visual: 'admin-verify',
        badge: 'Trust & Safety',
        heading: 'Verify Real Employers Before Badge Grant',
        uiCallout: 'Inspect registration ID & tax doc → Approve / Reject',
        highlightLabel: 'Verified Badge Control',
        narration: {
          en: 'Open Verifications in Admin Console to inspect pending employer documents. Approving immediately activates the Verified Employer badge publicly across the Job Board and Company Showcase.',
          hi: 'Verifications टैब में दस्तावेज़ जाँचकर Approve करने पर कंपनी को सार्वजनिक रूप से Verified बैज मिल जाता है।',
          gu: 'Verifications ટેબમાં દસ્તાવેજો ચકાસી મંજૂર કરતા જ કંપનીને Verified બેજ મળે છે.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'adm-jobs',
    category: 'admin',
    level: 'Essential',
    targetView: 'admin-jobs',
    accentFrom: '#B45309',
    accentTo: '#EF4444',
    previewVisual: 'job-post',
    title: {
      en: 'Job Listing Moderation & Taxonomy Controls',
      hi: 'जॉब मॉडरेशन और कैटेगरी प्रबंधन',
      gu: 'જોબ મોડરેશન અને કેટેગરી મેનેજમેન્ટ',
    },
    summary: {
      en: 'Approve pending employer vacancies, reject policy-violating posts, and maintain master job categories, industries, and skills.',
      hi: 'लंबित नौकरियों को स्वीकृत या अस्वीकार करें और कैटेगरी, इंडस्ट्री व स्किल्स प्रबंधित करें।',
      gu: 'પેન્ડિંગ નોકરીઓને મંજૂર કે રદ કરો અને કેટેગરી તથા સ્કિલ્સ મેનેજ કરો.',
    },
    scenes: [
      {
        id: 'aj-1',
        durationSec: 15,
        visual: 'job-post',
        badge: 'Listing Governance',
        heading: 'Moderate Listings & Keep Taxonomy Clean',
        uiCallout: 'Approve · Reject · Edit Categories, Industries & Master Skills',
        highlightLabel: 'Quality Standards',
        narration: {
          en: 'Use the Moderation tab to approve clean vacancies or reject incomplete listings. Pair this with the Taxonomy tab to maintain standardized categories, industries, and skills across HireSmart AI.',
          hi: 'Moderation टैब से जॉब लिस्टिंग स्वीकृत या अस्वीकार करें और Taxonomy टैब से श्रेणियाँ अपडेट रखें।',
          gu: 'Moderation ટેબથી જોબ પોસ્ટિંગ્સ તપાસો અને Taxonomy ટેબથી કેટેગરી અપડેટ રાખો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'adm-fake-detect',
    featured: true,
    category: 'admin',
    level: 'Pro',
    targetView: 'admin-jobs',
    accentFrom: '#991B1B',
    accentTo: '#F59E0B',
    previewVisual: 'fake-job-scan',
    title: {
      en: 'Fake Job Detection & Fraud Risk Scanner',
      hi: 'फर्जी जॉब पहचान और रिस्क स्कैनर',
      gu: 'ફેક જોબ ડિટેક્શન અને રિસ્ક સ્કેનર',
    },
    summary: {
      en: 'Inspect automated heuristic risk scores flagging upfront fee scams, off-platform contacts, unverified employers, and inflated salary bands.',
      hi: 'धोखाधड़ी संकेत, अपफ्रंट फीस कीवर्ड और यूज़र रिपोर्ट के आधार पर संदिग्ध नौकरियाँ पहचानें।',
      gu: 'અપફ્રન્ટ ફી, ઓફ-પ્લેટફોર્મ સંપર્ક અને શંકાસ્પદ પગારવાળી ફેક નોકરીઓ ઓળખો.',
    },
    scenes: [
      {
        id: 'afd-1',
        durationSec: 18,
        visual: 'fake-job-scan',
        badge: 'Fraud Protection',
        heading: 'Automated Risk Scoring Out of 100',
        uiCallout: 'Flags wire fees, WhatsApp-only promises, unverified companies & reports',
        highlightLabel: 'High / Medium / Low',
        metrics: [{ label: 'Risk Levels', value: '3 Tiers' }, { label: 'Signals', value: '6 Checks' }, { label: 'Action', value: '1-Click Reject' }],
        narration: {
          en: 'Inside Admin Moderation, the Fake Job and Risk Detection table automatically scores every listing from 0 to 100—flagging upfront payments, off-platform contact demands, unrealistic compensation, and community reports so admins can reject risky jobs quickly.',
          hi: 'Fake Job & Risk Detection तालिका हर नौकरी को 0 से 100 का जोखिम स्कोर देती है ताकि संदिग्ध लिस्टिंग तुरंत हटाई जा सके।',
          gu: 'Fake Job & Risk Detection દરેક જોબને 0–100 રિસ્ક સ્કોર આપે છે જેથી શંકાસ્પદ પોસ્ટિંગ્સ તરત દૂર થઈ શકે.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'adm-reports',
    category: 'admin',
    level: 'Pro',
    targetView: 'admin-console',
    accentFrom: '#101B3D',
    accentTo: '#F59E0B',
    previewVisual: 'analytics-chart',
    title: {
      en: 'Platform Reports, Revenue & Audit Logs',
      hi: 'प्लेटफ़ॉर्म रिपोर्ट्स, रेवेन्यू और ऑडिट लॉग्स',
      gu: 'પ્લેટફોર્મ રિપોર્ટ્સ, રેવેન્યુ અને ઓડિટ લોગ્સ',
    },
    summary: {
      en: 'Review MRR/ARR subscription tiers, inspect immutable security audit logs, and export platform-wide analytics CSV spreadsheets.',
      hi: 'सब्सक्रिप्शन रेवेन्यू चार्ट, सुरक्षा ऑडिट लॉग्स और CSV रिपोर्ट्स देखें।',
      gu: 'સબસ્ક્રિપ્શન રેવેન્યુ ચાર્ટ, સુરક્ષા ઓડિટ લોગ્સ અને CSV રિપોર્ટ્સ તપાસો.',
    },
    scenes: [
      {
        id: 'ar-1',
        durationSec: 16,
        visual: 'analytics-chart',
        badge: 'Reporting Suite',
        heading: 'Track Growth, Revenue & Accountability',
        uiCallout: 'Revenue MRR chart · Audit Logs · CSV Export',
        highlightLabel: 'Compliance Ready',
        narration: {
          en: 'Check the Revenue tab for active Starter, Growth, and Enterprise recurring revenue charts. Pair it with Audit Logs to verify every moderation, login, and settings change recorded on HireSmart AI.',
          hi: 'Revenue टैब में सब्सक्रिप्शन आय देखें और Audit Logs से हर महत्वपूर्ण प्लेटफ़ॉर्म बदलाव की जाँच करें।',
          gu: 'Revenue ટેબમાં રેવેન્યુ ચાર્ટ જુઓ અને Audit Logs માં દરેક સુરક્ષા ફેરફાર ચકાસો.',
        },
      },
    ],
  }),

  // ── 6. Career Guidance Video Library (7) ───────────────────────────────────
  makeVideo({
    id: 'car-resume-tips',
    category: 'career',
    level: 'Essential',
    targetView: 'guidance',
    accentFrom: '#BE185D',
    accentTo: '#6366F1',
    previewVisual: 'career-lesson',
    title: {
      en: 'Resume Writing Tips That Pass ATS Screens',
      hi: 'ATS पास करने वाले रिज़्यूमे लिखने के टिप्स',
      gu: 'ATS પાસ કરે તેવા રિઝ્યુમે લખવાની ટિપ્સ',
    },
    summary: {
      en: 'Learn the Action + Metric + Tool bullet formula, clean layout habits, and how to tailor keywords honestly without stuffing.',
      hi: 'प्रभावशाली बुलेट पॉइंट्स, साफ़ लेआउट और सही कीवर्ड उपयोग की कला सीखें।',
      gu: 'અસરકારક બુલેટ પોઇન્ટ્સ, ક્લીન લેઆઉટ અને યોગ્ય કીવર્ડનો ઉપયોગ શીખો.',
    },
    scenes: [
      {
        id: 'crt-1',
        durationSec: 18,
        visual: 'career-lesson',
        badge: 'Resume Playbook',
        heading: 'Lead Every Bullet with Measurable Impact',
        uiCallout: 'Action Verb + Technical Tool + Quantified Outcome',
        highlightLabel: 'Proven Structure',
        bullets: ['Keep layout single-column & scannable', 'Quantify results (latency, revenue, accuracy)', 'Match target role skills naturally'],
        narration: {
          en: 'Recruiters scan resumes in seconds. Start every bullet with a strong action verb, name the tool or skill used, and finish with a measurable result—like cutting API response time by 40 percent.',
          hi: 'हर बुलेट पॉइंट को एक्शन वर्ब से शुरू करें, उपयोग की गई तकनीक लिखें और स्पष्ट परिणाम दर्शाएँ।',
          gu: 'દરેક બુલેટ પોઇન્ટ એક્શન વર્બથી શરૂ કરો, ટેક્નોલોજી લખો અને માપી શકાય તેવું પરિણામ બતાવો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-interview-prep',
    category: 'career',
    level: 'Essential',
    targetView: 'guidance',
    accentFrom: '#9D174D',
    accentTo: '#EC4899',
    previewVisual: 'career-lesson',
    title: {
      en: 'Complete Interview Preparation Checklist',
      hi: 'संपूर्ण इंटरव्यू तैयारी चेकलिस्ट',
      gu: 'સંપૂર્ણ ઇન્ટરવ્યુ તૈયારી ચેકલિસ્ટ',
    },
    summary: {
      en: 'Research the employer, organize 5 STAR stories, test your tech setup early, and prepare thoughtful questions for your panel.',
      hi: 'कंपनी रिसर्च, 5 STAR कहानियाँ और इंटरव्यू पैनल के लिए स्मार्ट प्रश्न तैयार करें।',
      gu: 'કંપની રિસર્ચ, 5 STAR વાર્તાઓ અને પેનલ માટે સારા પ્રશ્નો તૈયાર રાખો.',
    },
    scenes: [
      {
        id: 'cip-1',
        durationSec: 17,
        visual: 'career-lesson',
        badge: 'Interview Prep',
        heading: 'Confidence Comes from Structured Practice',
        uiCallout: 'Research → STAR Stories → Mock Practice → Follow-Up',
        highlightLabel: 'Ready Before Call',
        bullets: ['Review the company mission & product before the call', 'Practice out loud using AI Mock Interview', 'Ask 2 sharp questions about team goals & growth'],
        narration: {
          en: 'Before any interview, prepare five concise STAR stories covering teamwork, debugging, deadlines, feedback, and ownership. Practice aloud inside HireSmart AI Mock Interview to sharpen pacing and clarity.',
          hi: 'हर इंटरव्यू से पहले टीमवर्क, समस्या समाधान और सीखने से जुड़े 5 STAR अनुभव तैयार रखें।',
          gu: 'ઇન્ટરવ્યુ પહેલાં ટીમવર્ક, સમસ્યા ઉકેલ અને સફળતાના 5 STAR ઉદાહરણો તૈયાર રાખો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-communication',
    category: 'career',
    level: 'Beginner',
    targetView: 'guidance',
    accentFrom: '#7C3AED',
    accentTo: '#EC4899',
    previewVisual: 'career-lesson',
    title: {
      en: 'Communication Skills for Modern Interviews',
      hi: 'इंटरव्यू के लिए प्रभावशाली कम्युनिकेशन स्किल्स',
      gu: 'ઇન્ટરવ્યુ માટે અસરકારક કોમ્યુનિકેશન સ્કિલ્સ',
    },
    summary: {
      en: 'Deliver clear, concise answers, avoid rambling, listen actively to follow-ups, and communicate trade-offs with calm confidence.',
      hi: 'स्पष्ट, संक्षिप्त और आत्मविश्वासपूर्ण ढंग से उत्तर देने के व्यावहारिक तरीके सीखें।',
      gu: 'સ્પષ્ટ, સંક્ષિપ્ત અને આત્મવિશ્વાસ સાથે જવાબ આપવાની રીતો શીખો.',
    },
    scenes: [
      {
        id: 'cc-1',
        durationSec: 16,
        visual: 'career-lesson',
        badge: 'Soft Skills',
        heading: 'Answer First, Then Support with Proof',
        uiCallout: 'Pause 2 seconds → Headline Answer → Supporting Example',
        highlightLabel: 'Clarity Over Speed',
        narration: {
          en: 'Strong communicators answer directly first, pause briefly to organize thoughts, and support points with one specific example. Always pause and clarify if a prompt feels ambiguous.',
          hi: 'पहले सीधा उत्तर दें, फिर एक ठोस उदाहरण साझा करें और शांत गति से बोलें।',
          gu: 'પહેલા સીધો જવાબ આપો, પછી એક યોગ્ય ઉદાહરણ આપો અને શાંતિથી બોલો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-tech-interview',
    category: 'career',
    level: 'Pro',
    targetView: 'assessments',
    accentFrom: '#4F46E5',
    accentTo: '#22D3EE',
    previewVisual: 'career-lesson',
    title: {
      en: 'Technical Interview & System Design Prep',
      hi: 'टेक्निकल इंटरव्यू और सिस्टम डिज़ाइन तैयारी',
      gu: 'ટેકનિકલ ઇન્ટરવ્યુ અને સિસ્ટમ ડિઝાઇન તૈયારી',
    },
    summary: {
      en: 'Think aloud through edge cases, explain database indexing and API trade-offs, and sharpen timed coding skills with platform assessments.',
      hi: 'कोडिंग और सिस्टम डिज़ाइन प्रश्नों को स्टेप-बाय-स्टेप हल करने और ट्रेड-ऑफ़ समझाने की रणनीति।',
      gu: 'કોડિંગ અને સિસ્ટમ ડિઝાઇન પ્રશ્નોને સ્ટેપ-બાય-સ્ટેપ સમજાવવાની સાચી રીત.',
    },
    scenes: [
      {
        id: 'cti-1',
        durationSec: 18,
        visual: 'career-lesson',
        badge: 'Technical Mastery',
        heading: 'Narrate Your Reasoning, Not Just Code',
        uiCallout: 'Clarify constraints → Brute force → Optimize → Test edge cases',
        highlightLabel: 'Pair with Assessments',
        narration: {
          en: 'Technical interviewers care deeply about how you think. State requirements clearly, discuss time and space trade-offs, consider edge cases, and practice timed quizzes inside HireSmart AI Assessments.',
          hi: 'कोड लिखने से पहले आवश्यकताएँ स्पष्ट करें, समय व मेमोरी ट्रेड-ऑफ़ समझाएँ और एज-केस जाँचें।',
          gu: 'કોડ લખતાં પહેલાં જરૂરિયાતો સમજો, ટ્રેડ-ઓફ ચર્ચો અને એજ-કેસ તપાસો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-hr-questions',
    category: 'career',
    level: 'Essential',
    targetView: 'ai-studio',
    accentFrom: '#DB2777',
    accentTo: '#F97316',
    previewVisual: 'ai-mock-interview',
    title: {
      en: 'Top HR Interview Questions & Winning Frameworks',
      hi: 'प्रमुख HR इंटरव्यू प्रश्न और सही उत्तर रणनीति',
      gu: 'મુખ્ય HR ઇન્ટરવ્યુ પ્રશ્નો અને જવાબની રીત',
    },
    summary: {
      en: 'Handle “Tell me about yourself”, strengths/weaknesses, conflict resolution, and salary expectations with poise and authenticity.',
      hi: 'अपने बारे में बताइए, कमजोरियाँ और वेतन अपेक्षाओं जैसे प्रश्नों का आत्मविश्वास से उत्तर दें।',
      gu: 'તમારા વિશે જણાવો, નબળાઈઓ અને પગાર અપેક્ષા જેવા પ્રશ્નોના સુંદર જવાબ આપો.',
    },
    scenes: [
      {
        id: 'chq-1',
        durationSec: 17,
        visual: 'ai-mock-interview',
        badge: 'HR Mastery',
        heading: 'Keep “Tell Me About Yourself” to 90 Seconds',
        uiCallout: 'Present Role → Past Proof → Why This Company Next',
        highlightLabel: 'Authentic Storytelling',
        narration: {
          en: 'Structure your opener as Present, Past, and Future in under ninety seconds. For salary questions, anchor gracefully to market ranges researched with the HireSmart AI Salary Predictor.',
          hi: 'Present, Past और Future फॉर्मूले से 90 सेकंड में परिचय दें और वेतन हेतु बाजार सीमा का उल्लेख करें।',
          gu: 'Present, Past અને Future ફોર્મ્યુલાથી 90 સેકન્ડમાં પરિચય આપો અને પગાર માટે માર્કેટ રેન્જ જણાવો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-development',
    category: 'career',
    level: 'Essential',
    targetView: 'ai-studio',
    accentFrom: '#2563EB',
    accentTo: '#8B5CF6',
    previewVisual: 'ai-roadmap',
    title: {
      en: 'Long-Term Career Development & Growth Habits',
      hi: 'करियर विकास और निरंतर प्रगति की आदतें',
      gu: 'કારકિર્દી વિકાસ અને સતત પ્રગતિની ટેવો',
    },
    summary: {
      en: 'Map quarterly skill goals, build visible portfolio work, seek mentorship from Career Consultants, and track milestones consistently.',
      hi: 'त्रैमासिक स्किल लक्ष्य तय करें, मेंटरशिप लें और करियर प्रगति मापें।',
      gu: 'ત્રિમાસિક સ્કિલ લક્ષ્ય બનાવો, મેન્ટરશિપ લો અને પ્રગતિ ટ્રેક કરો.',
    },
    scenes: [
      {
        id: 'cd-1',
        durationSec: 16,
        visual: 'ai-roadmap',
        badge: 'Career Strategy',
        heading: 'Review Skills & Goals Every 90 Days',
        uiCallout: 'Roadmap · Assessments · 1-on-1 Career Consultation',
        highlightLabel: 'Compounding Growth',
        narration: {
          en: 'Treat your career as an iterative product. Every ninety days, update your skills, complete one focused project or certification, and book a Career Guidance review session when planning your next leap.',
          hi: 'हर 90 दिन में अपने कौशल और लक्ष्यों की समीक्षा करें और Career Guidance से मेंटरशिप लें।',
          gu: 'દર 90 દિવસે તમારા સ્કિલ્સ અને લક્ષ્યોની સમીક્ષા કરી Career Guidance નો લાભ લો.',
        },
      },
    ],
  }),

  makeVideo({
    id: 'car-freshers',
    category: 'career',
    level: 'Beginner',
    targetView: 'jobs',
    accentFrom: '#059669',
    accentTo: '#EC4899',
    previewVisual: 'career-lesson',
    title: {
      en: 'Freshers’ Complete Job Search & First Offer Guide',
      hi: 'फ्रेशर्स के लिए पहली नौकरी पाने की पूरी गाइड',
      gu: 'ફ્રેશર્સ માટે પહેલી નોકરી મેળવવાની સંપૂર્ણ ગાઇડ',
    },
    summary: {
      en: 'Build real portfolio projects, apply smartly with Internships & Fresher filters, prepare cleanly, and avoid upfront-fee job scams.',
      hi: 'पोर्टफोलियो प्रोजेक्ट बनाएँ, फ्रेशर फ़िल्टर से आवेदन करें और फर्जी जॉब ऑफ़र से बचें।',
      gu: 'પોર્ટફોલિયો પ્રોજેક્ટ્સ બનાવો, ફ્રેશર ફિલ્ટર વાપરો અને ફેક જોબ સ્કેમથી બચો.',
    },
    scenes: [
      {
        id: 'cf-1',
        durationSec: 18,
        visual: 'career-lesson',
        badge: 'Fresher Launchpad',
        heading: 'Projects + Proof + Safe Applications',
        uiCallout: 'Never pay upfront fees · target Verified Employers',
        highlightLabel: 'First Offer Blueprint',
        bullets: ['Ship 2 real deployed projects you can explain deeply', 'Use Internships & Fresher (0–1 yrs) quick filters', 'Verify employer badges & report suspicious listings'],
        narration: {
          en: 'As a fresher, two clean deployed projects often speak louder than a long resume. Apply consistently to verified employers, use AI Resume Analyzer to sharpen keywords, and never pay any fee to apply for a job.',
          hi: 'फ्रेशर के रूप में 2 अच्छे प्रोजेक्ट्स, सत्यापित कंपनियों में आवेदन और सुरक्षित खोज सबसे महत्वपूर्ण हैं।',
          gu: 'ફ્રેશર તરીકે 2 સારા પ્રોજેક્ટ્સ અને ચકાસાયેલી કંપનીઓમાં સુરક્ષિત અરજી સૌથી અસરકારક છે.',
        },
      },
    ],
  }),
];
