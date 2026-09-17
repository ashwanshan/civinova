import {
  Problem,
  ProblemCategory,
  Priority,
  ImpactBreakdown,
  RootCause,
  SolutionMatch,
  UserProfile,
  Language,
} from '../types';
import { JHARKHAND_DISTRICTS } from '../data/civicData';

export interface MasterAIParsedResult {
  isComplaint: boolean;
  trackingId?: string;
  category: ProblemCategory;
  subcategory: string;
  problem_summary: string;
  severity: Priority;
  domain: string;
  required_expertise: string[];
  keywords: string[];
  district: string;
  village: string;
  title: string;
  summary: string;
  priority: Priority;
  affectedPopulation: number;
  impactScore: number;
  impactBreakdown: ImpactBreakdown;
  rootCauses: RootCause[];
  matchedUniversity?: SolutionMatch | null;
  suggestedSolutionAreas: string[];
  isPhysicalCivicIssue: boolean;
  assignedAuthority: string;
  authorityDepartment: string;
  authorityActionRequired: string;
  authorityExpectedResolution: string;
  isRdSolutionUseful: boolean;
  suggestedTechnologySolutions: string[];
  suggestedUniversity: string;
  requiredLabExpertise: string;
  // Scientist R&D Track Fields
  isScientistRdEligible?: boolean;
  requiredResearchExpertise?: string[];
  scientistRdRecommendation?: string;
  // Geo-Jurisdiction & Multi-Issue Fields
  departmentId?: string;
  departmentName?: string;
  zone?: string;
  area?: string;
  zoneId?: string;
  areaId?: string;
  multiIssue?: boolean;
  secondaryTasks?: {
    category: string;
    subcategory: string;
    departmentId: string;
    departmentName: string;
    priority: Priority;
    title: string;
    description: string;
  }[];
  confidence?: number;
  reason?: string;
  classificationReason?: string;
  // Completeness & Validation Flags
  isValid?: boolean;
  isComplete?: boolean;
  validationReason?: string;
}

export interface ProblemCompletenessResult {
  isValid: boolean;
  isComplete: boolean;
  reason?: string;
}

// Comprehensive Block & Landmark mapping to Jharkhand's 24 Districts
const DISTRICT_LANDMARKS: Record<string, string[]> = {
  Ranchi: [
    'ranchi', 'राँची', 'ormanjhi', 'ओरमांझी', 'kanke', 'कांके', 'ratu', 'रातू', 'doranda', 'डोरंडा',
    'namkum', 'नामकुम', 'hatia', 'हटिया', 'tupudana', 'तुपुदाना', 'morabadi', 'मोराबादी', 'bundu', 'बुंडू',
    'tamar', 'तमाड़', 'angara', 'अनगड़ा', 'silli', 'सिल्ली', 'burmu', 'bero', 'itki', 'mandar', 'nagri',
  ],
  Dhanbad: [
    'dhanbad', 'धनबाद', 'jharia', 'झरिया', 'katras', 'कतरास', 'sindri', 'सिंदरी', 'govindpur', 'गोविंदपुर',
    'nirsa', 'निरसा', 'topchanchi', 'तोपचांची', 'baghmara', 'बाघमारा', 'tundi', 'टुंडी', 'putki', 'baliapur',
  ],
  'East Singhbhum': [
    'east singhbhum', 'पूर्वी सिंहभूम', 'jamshedpur', 'जमशेदपुर', 'tatanagar', 'टाटानगर', 'potka', 'पोटका',
    'ghatshila', 'घाटशिला', 'baharagora', 'बहरागोड़ा', 'golmuri', 'गोलमुरी', 'sakchi', 'साकची', 'mango', 'मानगो',
    'bistupur', 'बिष्टुपुर', 'musabani', 'chakulia', 'dumaria', 'dhalbhumgarh',
  ],
  Bokaro: [
    'bokaro', 'बोकारो', 'chas', 'चास', 'bermo', 'बेरमो', 'chandrapura', 'चंद्रपुरा', 'gomia', 'गोमिया',
    'peterbar', 'पेटरवार', 'chandankiyari', 'चंदनकियारी', 'kasmar', 'nawadih', 'bhandaridah', 'jaridih',
  ],
  Hazaribagh: [
    'hazaribagh', 'हजारीबाग', 'barhi', 'बरही', 'barkagaon', 'बड़कागांव', 'chouparan', 'चौपारण',
    'ichak', 'इचाक', 'katkamsandi', 'कटकमसांडी', 'bishnugarh', 'विष्णुगढ़', 'daru', 'padma', 'katkamdag',
  ],
  Deoghar: [
    'deoghar', 'देवघर', 'madhupur', 'मधुपूर', 'sarath', 'सारठ', 'mohanpur', 'मोहनपुर', 'jasidih', 'जसीडीह',
    'karon', 'devipur', 'sarwan', 'palojori', 'baba dham', 'बाबानगरी',
  ],
  Dumka: [
    'dumka', 'दुमका', 'jama', 'जामा', 'jarmundi', 'जरमुंडी', 'masalia', 'मसलिया', 'ramgarh', 'रामगढ़',
    'shikaripara', 'शिकारीपाड़ा', 'ranishwar', 'kathikund', 'saraiyahat', 'basukinath', 'बासुकीनाथ',
  ],
  Giridih: [
    'giridih', 'गिरिडीह', 'bengabad', 'बेंगाबाद', 'deori', 'देवरी', 'dhanwar', 'धनवार', 'dumri', 'डुमरी',
    'gandey', 'गांडेय', 'jamua', 'जमुआ', 'tisri', 'तीसरी', 'pirtand', 'parasnnath', 'parasnath', 'पारसनाथ',
  ],
  Gumla: [
    'gumla', 'गुमला', 'raidih', 'रायडीह', 'chainpur', 'चैनपुर', 'basia', 'बसिया', 'ghaghra', 'घाघरा',
    'kamdara', 'कामडारा', 'palkot', 'पालकोट', 'sisai', 'सिसई', 'albert ekka', 'dumri gumla',
  ],
  Palamu: [
    'palamu', 'पलामू', 'daltonganj', 'डालटनगंज', 'medininagar', 'मेदिनीनगर', 'chhatarpur', 'छतरपुर',
    'hariharganj', 'हैरहिरगंज', 'hussainabad', 'हुसैनाबाद', 'lesliganj', 'पटन', 'patan', 'pandu',
  ],
  Khunti: [
    'khunti', 'खूँटी', 'murhu', 'मुरहू', 'torpa', 'तोरपा', 'karra', 'कर्रा', 'rania', 'रानिया', 'arki', 'अड़की',
  ],
  Ramgarh: [
    'ramgarh', 'रामगढ़', 'patratu', 'पतरातू', 'gola', 'गोला', 'mandu', 'मांडू', 'chitarpur', 'चितरपुर',
    'dulmi', 'दुलमी', 'rajrappa', 'रजरप्पा',
  ],
  Chatra: [
    'chatra', 'चतरा', 'hunterganj', 'हंटरगंज', 'itkhori', 'इटखोरी', 'tandwa', 'टंडवा', 'simaria', 'सिमरिया',
    'pratappur', 'प्रतापपुर', 'kanha chatti', 'kunda', 'lawalong',
  ],
  Koderma: [
    'koderma', 'कोडरमा', 'jhumri telaiya', 'झुमरी तिलैया', 'telaiya', 'तिलैया', 'chandwara', 'चंदवारा',
    'domchanch', 'डोमचांच', 'jainagar', 'जयनगर', 'markacho', 'मरकच्चो', 'satgawan', 'सतगावां',
  ],
  Jamtara: [
    'jamtara', 'जामताड़ा', 'mihijam', 'मिहिजाम', 'kundhit', 'कुंडहित', 'nala', 'नाला', 'narayanpur', 'नारायणपुर',
    'fatehpur', 'फ़तेहपुर', 'karmatanr', 'करमाटांड़',
  ],
  Godda: [
    'godda', 'गोड्डा', 'mahagama', 'महागामा', 'meharma', 'मेहरमा', 'boarijor', 'बोआरीजोर', 'pathargama', 'पथरगामा',
    'poraiyahat', 'पोड़ैयाहाट', 'sundarpahari', 'सुंदरपहाड़ी',
  ],
  Sahibganj: [
    'sahibganj', 'साहिबगंज', 'rajmahal', 'राजमहल', 'barharwa', 'बरहरवा', 'borio', 'बोरियो', 'mandro', 'मांडरो',
    'taljhari', 'तालझारी', 'udhwa', 'उधवा', 'ganga',
  ],
  Pakur: [
    'pakur', 'पाकुड़', 'hiranpur', 'हिरणपुर', 'littipara', 'लिट्टीपाड़ा', 'maheshpur', 'महेशपुर', 'pakuria', 'पाकुड़िया', 'amrapara', 'अमड़ापाड़ा',
  ],
  Latehar: [
    'latehar', 'लातेहार', 'netarhat', 'नेतरहाट', 'balumath', 'बालूमाथ', 'bariyatu', 'बरियातू', 'chandwa', 'चंदवा',
    'garu', 'गारू', 'mahuadanr', 'महुआडांड़', 'manika', 'मनिका', 'betla', 'बेतला',
  ],
  Lohardaga: [
    'lohardaga', 'लोहरदगा', 'kisko', 'किस्को', 'kuru', 'कुड़ू', 'bhandra', 'भंडरा', 'senha', 'सेंहा', 'peshrar', 'पेशावर',
  ],
  Simdega: [
    'simdega', 'सिमडेगा', 'kolebira', 'कोलेबिरा', 'bano', 'बानो', 'jaldega', 'जलडेगा', 'kurdeg', 'कुरडेग', 'bolba', 'बोलबा',
  ],
  'West Singhbhum': [
    'west singhbhum', 'पश्चिमी सिंहभूम', 'chaibasa', 'चाईबासा', 'chakradharpur', 'चक्रधरपुर', 'jagannathpur', 'जगन्नाथपुर',
    'jhinkpani', 'झिंकपानी', 'manoharpur', 'मनोहरपुर', 'noamundi', 'नोवामुंडी', 'saranda', 'सारंडा',
  ],
  'Saraikela Kharsawan': [
    'saraikela', 'सरायकेला', 'kharsawan', 'खरसावां', 'adityapur', 'आदित्यपुर', 'gamharia', 'गम्हरिया', 'chandil', 'चांडिल',
    'ichagarh', 'ईचागढ़', 'nimdih', 'नीमडीह', 'rajnagar', 'राजनगर',
  ],
  Garhwa: [
    'garhwa', 'गढ़वा', 'ranka', 'रंका', 'nagar untari', 'नगर उंटारी', 'bhawanathpur', 'भवनाथपुर', 'chiniya', 'चिनिया',
    'dhurki', 'धुरकी', 'kharaundhi', 'खिरौंधी', 'majhiaon', 'मझिआंव', 'meral', 'मेराल',
  ],
};

// Societal Challenge Category keyword dictionary
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Roads & Transport': [
    'road', 'roads', 'pothole', 'potholes', 'सड़क', 'गड्ढा', 'गड्ढे', 'पानी भर', 'flood', 'flooded', 'drainage', 'waterlogging',
    'जलभराव', 'जलजमाव', 'school access', 'approach road', 'barish', 'baarish', 'बारिश', 'पानी से भर', 'transport', 'bus', 'traffic', 'bridge', 'puliya', 'पुलिया', 'bypass',
    'school jane wali road', 'connectivity', 'waterlogged', 'school road',
  ],
  'Water & Sanitation': [
    'drinking water', 'peene ka pani', 'पानी', 'जल', 'नल', 'water supply', 'handpump', 'चापाकल', 'boring',
    'drainage', 'sewer', 'nali', 'नाली', 'toilet', 'शौचालय', 'sanitation', 'swachhata', 'contamination', 'gandagi',
    'कचरा', 'kachra', 'कूड़ा', 'kuda', 'safai', 'सफाई',
  ],
  'Healthcare': [
    'hospital', 'aspataal', 'अस्पताल', 'clinic', 'doctor', 'डॉक्टर', 'nurse', 'medicine', 'dawai', 'दवा',
    'swasthya', 'स्वास्थ्य', 'illness', 'bimari', 'ambulance', 'phc', 'chc', 'primary health centre', 'treatment',
  ],
  'Agriculture': [
    'kisan', 'किसान', 'farmer', 'crop', 'fasal', 'फसल', 'irrigation', 'sinchai', 'सिंचाई', 'fertilizer', 'khad', 'खाद',
    'seed', 'beej', 'बीज', 'pest', 'keede', 'krishi', 'कृषि', 'drought', 'sookha', 'सूखा', 'mandi', 'कृषक',
  ],
  'Energy': [
    'electricity', 'bijli', 'बिजली', 'power cut', 'transformer', 'ट्रांसफॉर्मर', 'load shedding', 'solar',
    'सौर ऊर्जा', 'voltage', 'power outage', 'blackout', 'wire', 'तार', 'street light', 'स्ट्रीट लाइट',
  ],
  'Environment': [
    'pollution', 'pradooshan', 'प्रदूषण', 'waste', 'kachra', 'कचरा', 'garbage', 'forest', 'jungle', 'जंगल',
    'deforestation', 'river', 'nadi', 'नदी', 'air quality', 'mining dust', 'plastic', 'पर्यावरण',
    'कूड़ा', 'kuda', 'koora', 'solid waste', 'dumping', 'dump', 'dustbin', 'safai', 'सफाई',
  ],
  'Digital/Public Services': [
    'ration card', 'राशन कार्ड', 'pension', 'पेंशन', 'pragya kendra', 'प्रज्ञा केंद्र', 'csc centre',
    'certificate', 'praman patra', 'portal', 'server down', 'biometric', 'aadhar', 'आधार',
  ],
  'Livelihood': [
    'employment', 'rojgar', 'रोजगार', 'berojgari', 'बेरोजगारी', 'job', 'naukri', 'नौकरी', 'migration',
    'shramik', 'मजदूर', 'labour', 'self help group', 'shg', 'handicraft', 'आजीविका',
  ],
  'Accessibility': [
    'divyang', 'दिव्यांग', 'blind', 'दृष्टिबाधित', 'visually impaired', 'deaf', 'मूक बधिर', 'wheelchair',
    'व्हीलचेयर', 'ramp', 'रैंप', 'braille', 'ब्रेल', 'assistive technology', 'barrier free',
  ],
  'Women & Child Welfare': [
    'anganwadi', 'आंगनवाड़ी', 'poshan', 'पोषण', 'malnutrition', 'kuposhan', 'कुपोषण', 'pregnant', 'गर्भवती',
    'maternal', 'girl safety', 'mahila', 'महिला', 'bal vivah', 'बाल विवाह',
  ],
  'Rural Development': [
    'gram panchayat', 'ग्राम पंचायत', 'gaon vikas', 'गांव विकास', 'street light', 'स्ट्रीट लाइट', 'community hall',
    'haat bazaar', 'haat', 'rural infra', 'ग्रामीण विकास',
  ],
  Education: [
    'school', 'vidyalaya', 'विद्यालय', 'college', 'कॉलेज', 'student', 'chhatra', 'छात्र', 'teacher', 'shikshak', 'शिक्षक',
    'padhai', 'पढ़ाई', 'books', 'kitabein', 'किताबें', 'syllabus', 'library', 'पुस्तकालय', 'classroom',
    'smart board', 'digital board', 'tablet', 'computer lab', 'santali', 'ol chiki', 'stem', 'robotics',
  ],
};

// Detect tracking ID pattern (e.g., JH-RNC-2026-4821 or JH-DHN-2026-0012)
export const extractTrackingId = (text: string): string | null => {
  const match = text.match(/\b(JH-[A-Z]{3}-2026-\d{4,6})\b/i);
  return match ? match[1].toUpperCase() : null;
};

// Check if query is an intent to file or describe a societal challenge
export const isComplaintQuery = (text: string): boolean => {
  const lower = text.toLowerCase();
  const triggers = [
    'problem', 'samasya', 'समस्या', 'chahiye', 'kharab', 'toot', 'pani', 'road', 'bijli', 'school',
    'hospital', 'kisan', 'fasal', 'drainage', 'gaddhe', 'help', 'madad', 'sahayata',
  ];
  return triggers.some((kw) => lower.includes(kw));
};

/**
 * Validates whether a citizen problem statement is sufficiently complete, meaningful, and valid.
 * Enforces:
 * - Minimum character length (>= 20)
 * - Minimum word count (>= 4 words)
 * - Filters out greetings, trivial words, test inputs, and gibberish (e.g. "hello", "hi", "test", "asdf")
 * - Detects presence of civic/problem context or sufficient descriptive detail
 */
export const validateProblemCompleteness = (
  text: string,
  title?: string
): ProblemCompletenessResult => {
  const trimmed = (text || '').trim();
  const trimmedTitle = (title || '').trim();

  // 1. Check minimum length
  if (!trimmed || trimmed.length < 20) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'Problem statement is incomplete (minimum 20 characters required). Please describe what happened, where the issue is, and who is affected.',
    };
  }

  // 2. Check minimum word count
  const words = trimmed.split(/\s+/).filter((w) => w.length > 0);
  if (words.length < 4) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'Please provide at least 4 meaningful words detailing the community or infrastructure challenge.',
    };
  }

  const lower = trimmed.toLowerCase();
  const lowerTitle = trimmedTitle.toLowerCase();

  // 3. Known greeting / placeholder / trivial / test patterns
  const greetingOrTrivialExact = /^(hello|hi|hey|hola|namaste|namaskar|pranam|good morning|good afternoon|good evening|test|testing|test report|asdf|qwerty|xyz|abc|demo|sample|check|checking|just testing|kuch nahi|nothing|ok|okay|fine|yes|no|please help|help me|sir|madam|dear sir)[\s.!,?]*$/i;
  if (greetingOrTrivialExact.test(lower)) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'The submitted text appears to be a greeting or test message rather than a civic challenge. Please describe an actual community problem.',
    };
  }

  // Check if title or text explicitly contains "Incomplete Problem Report" or similar placeholders
  if (
    lowerTitle.includes('incomplete problem report') ||
    lowerTitle.includes('invalid input submission') ||
    lower.includes('incomplete problem report') ||
    lower.includes('invalid input submission')
  ) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'This challenge statement is flagged as an incomplete problem report. Please provide complete and meaningful details before submission.',
    };
  }

  // 4. Repeated character gibberish (e.g., "aaaaaa", ".........", "11111111")
  const uniqueChars = new Set(lower.replace(/\s+/g, '').split(''));
  if (uniqueChars.size <= 3 && trimmed.length > 10) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'The input contains repetitive or invalid characters. Please describe a genuine civic issue.',
    };
  }

  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  if (uniqueWords.size <= 2 && words.length >= 4) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'The description contains repetitive words. Please provide specific details of the problem.',
    };
  }

  // 4b. Explicit Non-Civic Topic, Spam & Irrelevant Content Detection
  const nonCivicPatterns = [
    // Recipes / Cooking
    /\b(bake|baking|cake|chocolate|recipe|cook|cooking|curry|biryani|pasta|pizza|ingredient|ingredients|sugar|flour|oven|dessert)\b/i,
    // Coding / Homework / Academic problem solving
    /\b(python|javascript|typescript|c\+\+|html|css|algorithm|write code|code snippet|solve math|solve equation|homework)\b/i,
    // Jokes / Pure entertainment
    /\b(tell me a joke|funny joke|comedy story|knock knock joke|riddle)\b/i,
    // Nonsense / Surreal imagination
    /\b(blue elephants?|dancing on the (?:moon|stars|clouds)|flying unicorns?|space aliens? party)\b/i,
    // Financial / Crypto / Get-rich-quick spam
    /\b(earn \d+|crypto investment|bitcoin trading|click (?:here|now)|fast cash|lottery prize|free money|casino)\b/i,
    // Pure personal relationship / personal chat
    /\b(how are you|who are you|what is your name|dating advice|love advice|propose to)\b/i,
  ];

  for (const pattern of nonCivicPatterns) {
    if (pattern.test(lower)) {
      return {
        isValid: false,
        isComplete: false,
        reason: 'The submitted statement appears to be an unrelated personal inquiry, spam, or non-civic topic. Please describe an actual community, public infrastructure, or civic issue.',
      };
    }
  }

  // 5. Civic problem indicator check
  const civicKeywords = [
    'road', 'roads', 'pothole', 'potholes', 'सड़क', 'गड्ढा', 'गड्ढे', 'पानी', 'water', 'leakage',
    'handpump', 'चापाकल', 'drainage', 'नाली', 'sewer', 'toilet', 'शौचालय', 'hospital', 'अस्पताल',
    'clinic', 'doctor', 'medicine', 'dawai', 'दवा', 'school', 'स्कूल', 'विद्यालय', 'teacher', 'शिक्षक',
    'student', 'chhatra', 'electricity', 'bijli', 'बिजली', 'power', 'transformer', 'light', 'streetlight',
    'farmer', 'kisan', 'किसान', 'crop', 'fasal', 'pollution', 'pradooshan', 'garbage', 'kachra', 'कचरा',
    'कूड़ा', 'kuda', 'koora', 'safai', 'सफाई', 'gandagi', 'गंदगी', 'dustbin', 'dump', 'dumping', 'waste',
    'bridge', 'pul', 'puliya', 'flood', 'barish', 'baarish', 'broken', 'damage', 'damaged', 'kharab', 'toot',
    'samasya', 'समस्या', 'problem', 'issue', 'danger', 'hazard', 'affect', 'affected', 'accident', 'overflow',
    'chahiye', 'help', 'bachhon', 'students', 'village', 'panchayat', 'block', 'ration', 'pension', 'anganwadi',
    'drinking', 'peene', 'bimar', 'bimari', 'clean', 'dirty', 'delay', 'urgent', 'closed', 'band', 'uthaya'
  ];

  const hasCivicKeyword = civicKeywords.some((kw) => lower.includes(kw));

  // If text does not contain civic keywords, it's not a valid civic complaint
  if (!hasCivicKeyword) {
    return {
      isValid: false,
      isComplete: false,
      reason: 'Please describe a specific civic, municipal, or community infrastructure challenge (e.g. damaged roads, drinking water scarcity, uncollected garbage, power cuts, or health facilities).',
    };
  }

  return {
    isValid: true,
    isComplete: true,
  };
};

export const parseComplaintText = (
  text: string,
  currentUser?: UserProfile | null,
  defaultDistrict?: string,
  lang: Language = 'en'
): MasterAIParsedResult => {
  const lower = text.toLowerCase();

  const loc = (enText: string, hiText: string, hinglishText: string): string => {
    if (lang === 'hi') return hiText;
    if (lang === 'hinglish') return hinglishText;
    return enText;
  };

  const notProvidedStr = loc('Not provided', 'उपलब्ध नहीं', 'Not provided');

  // Step 0: Completeness & Meaningfulness Validation
  const completeness = validateProblemCompleteness(text);
  if (!completeness.isValid) {
    let fallbackDistrict = defaultDistrict || currentUser?.district || notProvidedStr;
    return {
      isComplaint: false,
      isValid: false,
      isComplete: false,
      validationReason: completeness.reason,
      category: 'Other',
      subcategory: 'Incomplete Problem Report',
      problem_summary: completeness.reason || 'Problem statement is incomplete.',
      severity: 'Low',
      domain: 'General Civic Administration',
      required_expertise: [],
      keywords: [],
      district: fallbackDistrict,
      village: notProvidedStr,
      title: 'Incomplete Problem Report',
      summary: completeness.reason || 'The problem statement requires completion before diagnosis.',
      priority: 'Low',
      affectedPopulation: 0,
      impactScore: 10,
      impactBreakdown: { population: 0, urgency: 0, feasibility: 0, severity: 0 },
      rootCauses: [],
      matchedUniversity: null,
      suggestedSolutionAreas: [],
      isPhysicalCivicIssue: false,
      assignedAuthority: 'Requires Complete Problem Details',
      authorityDepartment: 'District Administrative & Civic Registry',
      authorityActionRequired: 'Citizen must provide complete description of the issue, location, and community impact.',
      authorityExpectedResolution: 'Pending Problem Details',
      isRdSolutionUseful: false,
      suggestedTechnologySolutions: [],
      suggestedUniversity: '',
      requiredLabExpertise: '',
      isScientistRdEligible: false,
    };
  }

  // 1. Detect District, Zone and Locality / Sector
  let detectedDistrict = defaultDistrict || currentUser?.district || '';
  let detectedVillage = '';
  let detectedZone = '';
  let detectedArea = '';

  // Sector regex (e.g. Sector 62, Sector 18, Sector 63)
  const sectorMatch = text.match(/(?:sector|sec|सेक्टर)\s*[-:]?\s*([0-9]{1,3}[A-Za-z]?)/i);
  if (sectorMatch && sectorMatch[1]) {
    detectedArea = `Sector ${sectorMatch[1]}`;
    detectedVillage = detectedArea;
  }

  // Common civic zones/cities check
  if (lower.includes('noida') || lower.includes('नोएडा')) {
    detectedZone = 'Noida';
    if (!detectedDistrict || detectedDistrict === notProvidedStr) detectedDistrict = 'Noida';
  } else if (lower.includes('ranchi') || lower.includes('राँची')) {
    detectedZone = 'Ranchi';
    if (!detectedDistrict || detectedDistrict === notProvidedStr) detectedDistrict = 'Ranchi';
  } else if (lower.includes('dhanbad') || lower.includes('धनबाद')) {
    detectedZone = 'Dhanbad';
    if (!detectedDistrict || detectedDistrict === notProvidedStr) detectedDistrict = 'Dhanbad';
  }

  for (const [dist, landmarks] of Object.entries(DISTRICT_LANDMARKS)) {
    for (const lm of landmarks) {
      if (lower.includes(lm.toLowerCase())) {
        detectedDistrict = dist;
        if (lm.toLowerCase() !== dist.toLowerCase()) {
          detectedVillage = lm.charAt(0).toUpperCase() + lm.slice(1);
          detectedArea = detectedVillage;
        }
        break;
      }
    }
  }

  if (!detectedDistrict) {
    detectedDistrict = notProvidedStr;
  }

  if (!detectedVillage) {
    const villageMatch = text.match(/(?:gaon|village|ward|block|panchayat|basti|tola|locality)\s+([A-Za-z0-9\u0900-\u097F]+)/i);
    const stopWords = ['me', 'mein', 'ka', 'ke', 'ki', 'se', 'par', 'mai', 'में', 'का', 'के', 'की', 'से', 'पर', 'ko', 'wale', 'wali', 'area', 'central'];
    if (villageMatch && villageMatch[1] && !stopWords.includes(villageMatch[1].toLowerCase())) {
      detectedVillage = villageMatch[1].charAt(0).toUpperCase() + villageMatch[1].slice(1);
      detectedArea = detectedVillage;
    } else {
      detectedVillage = notProvidedStr;
    }
  }

  // 2. Detect Category by scoring keyword hits
  let bestCategory: ProblemCategory = 'Roads & Transport';
  let maxScore = -1;

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length > 5 ? 3 : 1;
      }
    }
    // High boost for Roads & Transport if pothole or road infrastructure is reported
    if (cat === 'Roads & Transport') {
      if (
        lower.includes('pothole') ||
        lower.includes('potholes') ||
        lower.includes('गड्ढा') ||
        lower.includes('गड्ढे') ||
        lower.includes('gaddha') ||
        lower.includes('gaddhe')
      ) {
        score += 8;
      }
      if (
        lower.includes('road') ||
        lower.includes('सड़क') ||
        lower.includes('approach road') ||
        lower.includes('waterlogging') ||
        lower.includes('जलभराव')
      ) {
        score += 4;
      }
    }
    if (score > maxScore) {
      maxScore = score;
      bestCategory = cat as ProblemCategory;
    }
  }

  // 3. Priority Assessment
  let priority: Priority = 'High';
  const criticalKeywords = [
    'critical', 'emergency', 'girls toilet', 'drinking water', 'dropout', 'board exam', 'zero teacher',
    'single teacher', 'school closed', 'no food', 'poshan', 'hazard', 'safety', 'danger',
  ];
  const highKeywords = ['pothole', 'potholes', 'गड्ढा', 'falling', 'fall', 'gir', 'chot', 'दुर्घटना', 'accident', 'leakage', 'urgent'];
  const mediumKeywords = ['slow', 'minor', 'future', 'upgrade', 'decorative'];

  if (criticalKeywords.some((w) => lower.includes(w))) {
    priority = 'Critical';
  } else if (highKeywords.some((w) => lower.includes(w))) {
    priority = 'High';
  } else if (mediumKeywords.some((w) => lower.includes(w)) && maxScore < 2) {
    priority = 'Medium';
  }

  // 4. Affected Population Estimation
  let affectedPopulation = 420;
  const numMatch = text.match(/(\d{2,6})\s*(?:students|citizens|chhatra|bachhe|children|people|log|residents)/i);
  if (numMatch) {
    const parsedNum = parseInt(numMatch[1], 10);
    if (!isNaN(parsedNum)) {
      affectedPopulation = parsedNum > 10000 ? 10000 : Math.max(45, parsedNum);
    }
  } else {
    if (priority === 'Critical') affectedPopulation = 650;
    else if (priority === 'High') affectedPopulation = 380;
    else affectedPopulation = 180;
  }

  // 5. Impact Score Calculation
  const popScore = affectedPopulation > 500 ? 25 : affectedPopulation > 250 ? 23 : 19;
  const urgScore = priority === 'Critical' ? 25 : priority === 'High' ? 22 : 18;
  const feasScore = 23;
  const sevScore = priority === 'Critical' ? 24 : 20;
  const impactScore = Math.min(99, popScore + urgScore + feasScore + sevScore - 3);

  const impactBreakdown: ImpactBreakdown = {
    population: popScore,
    urgency: urgScore,
    feasibility: feasScore,
    severity: sevScore,
  };

  const districtPrefix = detectedDistrict && detectedDistrict !== notProvidedStr ? detectedDistrict : loc('District', 'जिला', 'District');

  let title = '';
  let summary = '';
  let rootCauses: RootCause[] = [];
  let suggestedSolutions: string[] = [];
  let subcategory = '';
  let matchedUniversity: SolutionMatch = {
    universityName: 'BIT Mesra & NIT Jamshedpur',
    matchScore: 94,
    department: loc('Dept of Civil & Environmental Engineering', 'सिविल एवं पर्यावरण इंजीनियरिंग विभाग', 'Dept of Civil Engineering'),
    reason: loc('Leading engineering faculty and field deployment testbeds.', 'अग्रणी इंजीनियरिंग संकाय एवं फील्ड परिनियोजन परीक्षण स्थल।', 'Leading engineering faculty aur testbeds.'),
    facultyMentor: 'Prof. R. K. Singh',
    status: 'Matched',
  };
  let domain = '';
  let requiredExpertise: string[] = [];

  let isPhysicalCivicIssue = true;
  let assignedAuthority = '';
  let authorityDepartment = '';
  let authorityActionRequired = '';
  let authorityExpectedResolution = loc('7 - 14 Days', '7 - 14 दिन', '7 - 14 Days');
  let isRdSolutionUseful = true;
  let suggestedTechnologySolutions: string[] = [];

  const isPothole =
    lower.includes('pothole') ||
    lower.includes('potholes') ||
    lower.includes('गड्ढा') ||
    lower.includes('गड्ढे') ||
    lower.includes('gaddha') ||
    lower.includes('gaddhe');

  switch (bestCategory) {
    case 'Roads & Transport':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      if (isPothole) {
        title = loc(
          detectedVillage !== notProvidedStr ? `Pothole Hazard & Road Access Challenge in ${detectedVillage}` : 'Pothole Hazard & Road Access Challenge',
          detectedVillage !== notProvidedStr ? `${detectedVillage} में सड़क पर गहरे गड्ढे एवं आवागमन की समस्या` : 'सड़क पर गहरे गड्ढे एवं आवागमन की समस्या',
          detectedVillage !== notProvidedStr ? `${detectedVillage} me road par deep potholes aur access challenge` : 'Road par deep potholes aur access challenge'
        );
        summary = loc(
          'Dangerous potholes and road surface degradation are causing severe travel hazards and accident risks for daily commuters and students.',
          'सड़क पर बने गहरे गड्ढों और बदहाल स्थिति के कारण आम नागरिकों और स्कूली छात्रों के आवागमन में गंभीर दुर्घटना का खतरा बना हुआ है।',
          'Road par bane gehre potholes ke karan daily aane-jaane wale citizens aur students ke liye accident ka risk bana hua hai.'
        );
        rootCauses = [
          { cause: loc('Bituminous asphalt wear and lack of periodic surface maintenance', 'डामर की सतह का क्षरण एवं समय पर रखरखाव का अभाव', 'Asphalt surface wear aur regular maintenance na hona'), probability: 0.94 },
          { cause: loc('Heavy vehicle traffic and rainwater pooling weakening road foundation', 'जलजमाव और भारी वाहनों के दबाव से सड़क की नींव का कमजोर होना', 'Water pooling aur heavy vehicles ke load se road foundation damage hona'), probability: 0.91 },
        ];
        suggestedSolutions = [
          loc('Site inspection, excavation of damaged patch, and bituminous asphalt filling', 'स्थल निरीक्षण, क्षतिग्रस्त पैच की खुदाई एवं डामर भराव', 'Site inspection, damaged patch excavation aur asphalt filling'),
          loc('Mechanical roller compaction and leveling', 'मैकेनिकल रोलर से सड़क का समतलीकरण', 'Mechanical roller dwara road leveling'),
          loc('Drainage clearing to prevent water runoff saturation', 'सड़क किनारे जलजमाव रोकने हेतु नालियों की सफाई', 'Drainage culvert cleaning taaki paani na bhare'),
        ];
        assignedAuthority = loc(
          `Road Construction Department (RCD) & ${districtPrefix} Municipal Corporation / Local Body`,
          `सड़क निर्माण विभाग (RCD) एवं ${districtPrefix} नगर निगम / स्थानीय निकाय`,
          `Road Construction Department (RCD) & ${districtPrefix} Municipal Corporation`
        );
        authorityDepartment = loc('Road Infrastructure & Municipal Works Wing', 'सड़क अवसंरचना एवं नगर कार्य प्रभाग', 'Road Infrastructure & Municipal Works Wing');
        authorityActionRequired = loc(
          'Site inspection, excavation of damaged patch, bituminous cold/hot mix asphalt filling, and mechanical roller compaction.',
          'स्थल निरीक्षण, क्षतिग्रस्त हिस्से की खुदाई, डामर पैच भराव एवं मैकेनिकल रोलर से सड़क का समतलीकरण।',
          'Site inspection, damaged patch excavation, bituminous asphalt filling aur mechanical roller leveling.'
        );
        authorityExpectedResolution = loc('7 - 14 Days', '7 - 14 दिन', '7 - 14 Days');
        suggestedTechnologySolutions = [
          loc('AI-based computer-vision pothole detection and geo-tagged road-condition monitoring', 'AI कंप्यूटर-विज़न आधारित गड्ढा पहचान एवं जियो-टैग सड़क गुणवत्ता निगरानी प्रणाली', 'AI-based computer-vision pothole detection aur geo-tagged road condition monitoring'),
          loc('Predictive road surface deterioration telemetry via vehicular accelerometer sensors', 'वाहन एक्सेलेरोमीटर टेलीमेट्री द्वारा सड़क क्षरण का पूर्वानुमानित विश्लेषण', 'Vehicular sensor telemetry dwara predictive road maintenance mapping'),
          loc('Low-cost permeable asphalt composite design for heavy-rainfall school zones', 'अत्यधिक वर्षा वाले क्षेत्रों के लिए कम लागत वाला टिकाऊ पारगम्य डामर कंपोजिट डिजाइन', 'High-rainfall zones ke liye low-cost durable permeable asphalt composite design'),
        ];
        domain = loc('Civil Engineering & Transportation Infrastructure', 'सिविल इंजीनियरिंग एवं परिवहन अवसंरचना', 'Civil Engineering & Transportation Infrastructure');
        subcategory = loc('Road Pothole Hazard & Traffic Safety', 'सड़क पर गड्ढे एवं यातायात सुरक्षा', 'Road Pothole Hazard & Traffic Safety');
        requiredExpertise = [
          loc('Civil Engineering', 'सिविल इंजीनियरिंग', 'Civil Engineering'),
          loc('Computer Vision', 'कंप्यूटर विज़न', 'Computer Vision'),
          loc('Transportation Engineering', 'परिवहन इंजीनियरिंग', 'Transportation Engineering'),
        ];
      } else {
        title = loc(
          detectedVillage !== notProvidedStr ? `Waterlogging & Road Access Challenge in ${detectedVillage}` : 'Waterlogging & School Approach Road Access Challenge',
          detectedVillage !== notProvidedStr ? `${detectedVillage} में सड़क जलजमाव एवं आवागमन की चुनौती` : 'सड़क जलजमाव एवं आवागमन की चुनौती',
          detectedVillage !== notProvidedStr ? `${detectedVillage} me road waterlogging aur access challenge` : 'Road waterlogging aur access challenge'
        );
        summary = loc(
          'During rainfall, the approach road suffers from severe waterlogging, preventing safe access and affecting local commuters and students.',
          'बारिश के दौरान सड़क पर भारी जलजमाव हो जाता है जिससे आवागमन बाधित होता है और छात्रों व नागरिकों को भारी कठिनाई होती है।',
          'Barish ke time road par severe waterlogging ho jati hai jisse traffic aur student movement block ho jata hai.'
        );
        rootCauses = [
          { cause: loc('Inadequate stormwater side-drainage and runoff containment', 'उचित नाली और जल निकासी व्यवस्था का अभाव', 'Drainage system na hona aur runoff block hona'), probability: 0.94 },
          { cause: loc('Unpaved or deteriorated asphalt subgrade prone to water saturation', 'कच्ची या क्षतिग्रस्त सड़क जिस पर पानी जमा होता है', 'Unpaved road surface jahan paani jama rehta hai'), probability: 0.91 },
        ];
        suggestedSolutions = [
          loc('Drainage improvement and storm culvert installation', 'नाली निर्माण एवं जल निकासी कल्वर्ट की स्थापना', 'Drainage improvement aur culvert installation'),
          loc('Road surface stabilization with permeable asphalt base', 'टिकाऊ डामर बेस से सड़क का समतलीकरण', 'Permeable asphalt base se road surface repair'),
        ];
        assignedAuthority = loc(
          `Road Construction Department (RCD) & ${districtPrefix} Urban Local Body`,
          `सड़क निर्माण विभाग (RCD) एवं ${districtPrefix} स्थानीय निकाय`,
          `Road Construction Department (RCD) & ${districtPrefix} Urban Local Body`
        );
        authorityDepartment = loc('Road Infrastructure & Municipal Works Wing', 'सड़क अवसंरचना एवं नगर कार्य प्रभाग', 'Road Infrastructure & Municipal Works Wing');
        authorityActionRequired = loc(
          'Excavate drainage channel, construct covered roadside culvert, and reconstruct bituminous surface.',
          'नाली की खुदाई, सड़क किनारे पक्का कल्वर्ट निर्माण एवं सड़क की सतह का पुनर्निर्माण।',
          'Drainage channel excavation, roadside culvert construction aur road surface rebuild.'
        );
        authorityExpectedResolution = loc('10 - 20 Days', '10 - 20 दिन', '10 - 20 Days');
        suggestedTechnologySolutions = [
          loc('IoT stormwater level sensor and urban flood alert node', 'IoT जलजमाव स्तर सेंसर एवं बाढ़ पूर्व चेतावनी नोड', 'IoT stormwater sensor aur urban flood alert node'),
          loc('GIS geo-tagged drainage elevation mapping', 'GIS आधारित जल निकासी मैपिंग प्रणाली', 'GIS drainage elevation mapping'),
        ];
        domain = loc('Civil Engineering & Hydraulic Systems', 'सिविल इंजीनियरिंग एवं जल प्रणाली', 'Civil Engineering & Hydraulic Systems');
        subcategory = loc('Approach Road & Stormwater Drainage Infrastructure', 'पहुंच मार्ग एवं वर्षा जल निकासी अवसंरचना', 'Approach Road & Stormwater Drainage Infrastructure');
        requiredExpertise = [
          loc('Civil Engineering', 'सिविल इंजीनियरिंग', 'Civil Engineering'),
          loc('Hydraulic Engineering', 'हाइड्रोलिक इंजीनियरिंग', 'Hydraulic Engineering'),
        ];
      }
      matchedUniversity = {
        universityName: 'BIT Mesra & NIT Jamshedpur',
        matchScore: 96,
        department: loc('Dept of Civil & Environmental Engineering', 'सिविल एवं पर्यावरण इंजीनियरिंग विभाग', 'Dept of Civil & Environmental Engineering'),
        reason: loc('Pioneered AI computer vision road distress mapping and low-cost permeable composites.', 'AI कंप्यूटर विज़न सड़क गुणवत्ता मैपिंग और टिकाऊ सड़क कंपोजिट में अग्रणी शोध।', 'AI computer vision road mapping aur durable composite designs me research.'),
        facultyMentor: 'Prof. R. K. Mahato (Head, Rural Infrastructure)',
        status: 'Matched',
      };
      break;

    case 'Water & Sanitation':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `Drinking Water Supply & Sanitation Challenge in ${detectedVillage}` : 'Drinking Water Supply & Sanitation Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में स्वच्छ पेयजल आपूर्ति एवं स्वच्छता की समस्या` : 'स्वच्छ पेयजल आपूर्ति एवं स्वच्छता की समस्या',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me drinking water supply aur sanitation challenge` : 'Drinking water supply aur sanitation challenge'
      );
      summary = loc(
        'Local residents face shortages of clean drinking water and pipeline leakages, posing serious public health concerns.',
        'स्थानीय नागरिकों को स्वच्छ पेयजल की कमी और पाइपलाइन लीकेज का सामना करना पड़ रहा है, जिससे स्वास्थ्य जोखिम उत्पन्न हो रहा है।',
        'Local residents ko clean drinking water ki shortage aur pipeline leakages face karni pad rahi hai.'
      );
      rootCauses = [
        { cause: loc('Pipeline distribution ruptures and pressure drops', 'वितरण पाइपलाइन में रिसाव एवं जल दबाव की कमी', 'Pipeline distribution ruptures aur pressure drop'), probability: 0.92 },
        { cause: loc('Absence of centralized community water filtration', 'सामुदायिक स्तर पर जल शुद्धिकरण संयंत्र का अभाव', 'Community water purification plant na hona'), probability: 0.89 },
      ];
      suggestedSolutions = [
        loc('Pipeline replacement and handpump mechanical repair', 'पाइपलाइन बदलना एवं खराब चापाकल की मरम्मत', 'Pipeline replacement aur handpump mechanical repair'),
        loc('Decentralized solar water purification kiosk installation', 'विकेंद्रीकृत सौर जल शोधन कियोस्क की स्थापना', 'Decentralized solar water purification kiosk installation'),
      ];
      assignedAuthority = loc(
        `Drinking Water & Sanitation Department (DWSD), Govt of Jharkhand & ${districtPrefix} Municipal Water Works`,
        `पेयजल एवं स्वच्छता विभाग (DWSD), झारखंड सरकार एवं ${districtPrefix} नगर निगम जल प्रभाग`,
        `Drinking Water & Sanitation Department (DWSD) & ${districtPrefix} Municipal Water Works`
      );
      authorityDepartment = loc('Water Supply, Pipeline Network & Drainage Division', 'जल आपूर्ति एवं पाइपलाइन नेटवर्क प्रभाग', 'Water Supply & Pipeline Network Division');
      authorityActionRequired = loc(
        'Inspect and replace ruptured pipeline, repair community handpump/submersible motor, and flush distribution network.',
        'क्षतिग्रस्त पाइपलाइन की मरम्मत, खराब चापाकल ठीक करना एवं पाइपलाइन नेटवर्क की सफाई।',
        'Ruptured pipeline replace karna, handpump repair karna aur supply flush karna.'
      );
      authorityExpectedResolution = loc('3 - 7 Days', '3 - 7 दिन', '3 - 7 Days');
      suggestedTechnologySolutions = [
        loc('IoT acoustic ultrasonic pipeline leakage telemetry node', 'IoT अल्ट्रासोनिक पाइपलाइन लीकेज टेलीमेट्री सेंसर', 'IoT acoustic ultrasonic pipeline leakage telemetry node'),
        loc('Solar-powered multi-stage community UV/UF water purification kiosk', 'सौर ऊर्जा चालित बहु-स्तरीय जल शोधन कियोस्क', 'Solar-powered multi-stage UV/UF water purification kiosk'),
      ];
      domain = loc('Environmental Engineering & Hydrology', 'पर्यावरण इंजीनियरिंग एवं जल विज्ञान', 'Environmental Engineering & Hydrology');
      subcategory = loc('Drinking Water Purification & Covered Sanitation', 'पेयजल शुद्धिकरण एवं स्वच्छता अवसंरचना', 'Drinking Water Purification & Covered Sanitation');
      requiredExpertise = [
        loc('Water Resource Management', 'जल संसाधन प्रबंधन', 'Water Resource Management'),
        loc('Membrane Filtration', 'मेम्ब्रेन फिल्ट्रेशन', 'Membrane Filtration'),
      ];
      matchedUniversity = {
        universityName: 'IIT (ISM) Dhanbad & BIT Mesra',
        matchScore: 96,
        department: loc('Centre for Water Resource Management', 'जल संसाधन प्रबंधन केंद्र', 'Centre for Water Resource Management'),
        reason: loc('Leading research in regional hydrology and low-cost membrane filtration.', 'क्षेत्रीय जल विज्ञान और कम लागत वाली मेम्ब्रेन फिल्ट्रेशन में अग्रणी शोध।', 'Hydrology aur low-cost membrane filtration research.'),
        facultyMentor: 'Dr. S. K. Gupta (Water Tech)',
        status: 'Matched',
      };
      break;

    case 'Healthcare':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `Primary Healthcare Access & Clinic Support in ${detectedVillage}` : 'Primary Healthcare Access & Clinic Support Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में प्राथमिक स्वास्थ्य सेवा एवं क्लिनिक सहायता की समस्या` : 'प्राथमिक स्वास्थ्य सेवा एवं क्लिनिक सहायता की समस्या',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me primary healthcare access aur clinic support challenge` : 'Primary healthcare access aur clinic support challenge'
      );
      summary = loc(
        'Residents experience severe difficulty accessing timely medical diagnosis and basic medicines, requiring long travel to district centres.',
        'नागरिकों को बुनियादी दवाओं और समय पर चिकित्सा जांच मिलने में भारी असुविधा हो रही है, जिससे जिला मुख्यालय तक दौड़ना पड़ता है।',
        'Residents ko basic medicines aur timely checkup na milne se district hospital jaana padta hai.'
      );
      rootCauses = [
        { cause: loc('Shortage of resident healthcare professionals and essential medicines', 'डॉक्टरों की अनुपस्थिति एवं आवश्यक दवाओं की कमी', 'Doctors ki absence aur essential medicines ki shortage'), probability: 0.93 },
        { cause: loc('Lack of point-of-care digital diagnostics and telemedicine', 'डिजिटल जांच उपकरण एवं टेलीमेडिसिन का अभाव', 'Digital diagnostic tools aur telemedicine ki kami'), probability: 0.88 },
      ];
      suggestedSolutions = [
        loc('Replenish essential medicines and post medical staff', 'दवाओं की नियमित आपूर्ति एवं डॉक्टरों की तैनाती', 'Medicine supply ensure karna aur doctor post karna'),
        loc('Deploy portable telemedicine diagnostic kiosk', 'पोर्टेबल टेलीमेडिसिन डिजिटल कियोस्क की स्थापना', 'Portable telemedicine kiosk deploy karna'),
      ];
      assignedAuthority = loc(
        `National Health Mission (NHM) Jharkhand & ${districtPrefix} District Health Society (Civil Surgeon Office)`,
        `राष्ट्रीय स्वास्थ्य मिशन (NHM) एवं ${districtPrefix} जिला स्वास्थ्य समिति (सिविल सर्जन कार्यालय)`,
        `National Health Mission (NHM) & ${districtPrefix} District Health Society`
      );
      authorityDepartment = loc('Primary Healthcare & Medical Logistics Wing', 'प्राथमिक स्वास्थ्य एवं चिकित्सा रसद प्रभाग', 'Primary Healthcare & Medical Logistics Wing');
      authorityActionRequired = loc(
        'Supply essential antibiotics/ORS medicines to PHC/CHC, assign regular medical officer visits, and repair vaccine cold-chain refrigeration units.',
        'प्राथमिक स्वास्थ्य केंद्र में आवश्यक दवाओं की आपूर्ति, डॉक्टरों की नियमित ड्यूटी एवं वैक्सीन कोल्ड-चेन दुरुस्त करना।',
        'PHC me essential medicines supply karna, regular doctor visit ensure karna aur cold-chain repair karna.'
      );
      authorityExpectedResolution = loc('5 - 10 Days', '5 - 10 दिन', '5 - 10 Days');
      suggestedTechnologySolutions = [
        loc('Point-of-care digital diagnostic kit with automated telemedicine vitals telemetry', 'टेलीमेडिसिन सुविधा युक्त डिजिटल डायग्नोस्टिक किट', 'Point-of-care digital diagnostic kit with telemedicine'),
        loc('IoT solar cold-chain temperature monitoring logger', 'सौर ऊर्जा संचालित IoT कोल्ड-चेन तापमान मॉनिटरिंग लॉगर', 'IoT solar cold-chain temperature monitor'),
      ];
      domain = loc('Biomedical Systems & Public Health', 'बायोमेडिकल सिस्टम एवं जन स्वास्थ्य', 'Biomedical Systems & Public Health');
      subcategory = loc('Rural Clinic Telemedicine & Diagnostic Kits', 'ग्रामीण क्लिनिक टेलीमेडिसिन एवं डायग्नोस्टिक किट', 'Rural Clinic Telemedicine & Diagnostic Kits');
      requiredExpertise = [
        loc('Biomedical Engineering', 'बायोमेडिकल इंजीनियरिंग', 'Biomedical Engineering'),
        loc('Public Health Telemetry', 'पब्लिक हेल्थ टेलीमेट्री', 'Public Health Telemetry'),
      ];
      matchedUniversity = {
        universityName: 'AIIMS Deoghar & BIT Mesra',
        matchScore: 94,
        department: loc('Dept of Community Medicine & Biomedical Engineering', 'कम्युनिटी मेडिसिन एवं बायोमेडिकल इंजीनियरिंग विभाग', 'Dept of Community Medicine & Biomedical Engineering'),
        reason: loc('Rural health telemetry and portable diagnostic kits.', 'ग्रामीण स्वास्थ्य टेलीमेट्री और पोर्टेबल डायग्नोस्टिक किट।', 'Rural health telemetry aur portable diagnostic kits.'),
        facultyMentor: 'Dr. P. Sharma (Biomedical Systems)',
        status: 'Matched',
      };
      break;

    case 'Energy':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `Electricity Outages & Streetlight Failure in ${detectedVillage}` : 'Electricity Supply & Streetlight Infrastructure Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में बिजली कटौती एवं खराब स्ट्रीटलाइट्स की समस्या` : 'बिजली आपूर्ति एवं खराब स्ट्रीटलाइट्स की समस्या',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me electricity cuts aur streetlight failure challenge` : 'Electricity cuts aur streetlight failure challenge'
      );
      summary = loc(
        'Frequent power outages, voltage fluctuations, and broken streetlights affect safety and economic activities.',
        'बार-बार बिजली कटौती, वोल्टेज में उतार-चढ़ाव और खराब स्ट्रीटलाइट्स के कारण शाम के समय सुरक्षा और सामान्य कामकाज प्रभावित होता है।',
        'Frequent power cuts aur broken streetlights ke karan safety aur night activity me problem hoti hai.'
      );
      rootCauses = [
        { cause: loc('Overloaded local distribution transformer and loose conductor lines', 'ओवरलोडेड डिस्ट्रीब्यूशन ट्रांसफॉर्मर एवं ढीले तार', 'Overloaded distribution transformer aur loose wires'), probability: 0.93 },
        { cause: loc('Lack of automated dusk-to-dawn sensors and maintenance', 'स्ट्रीटलाइट्स में ऑटोमेशन और समय पर मेंटेनेंस का अभाव', 'Streetlights me automation aur maintenance ka na hona'), probability: 0.88 },
      ];
      suggestedSolutions = [
        loc('Transformer replacement and loose cable re-stringing', 'ट्रांसफॉर्मर बदलना एवं ढीले बिजली तारों को दुरुस्त करना', 'Transformer replacement aur loose cable fixing'),
        loc('Smart solar street lighting with dusk-to-dawn sensors', 'सेंसर आधारित स्वचालित सौर स्ट्रीटलाइट्स लगाना', 'Smart solar street lighting lagana'),
      ];
      assignedAuthority = loc(
        `Jharkhand Bijli Vitran Nigam Ltd (JBVNL) & ${districtPrefix} Electric Supply Circle`,
        `झारखंड बिजली वितरण निगम लिमिटेड (JBVNL) एवं ${districtPrefix} विद्युत आपूर्ति प्रभाग`,
        `Jharkhand Bijli Vitran Nigam Ltd (JBVNL) & ${districtPrefix} Electric Supply Circle`
      );
      authorityDepartment = loc('Distribution & Rural Electrification Division', 'विद्युत वितरण एवं ग्रामीण विद्युतीकरण प्रभाग', 'Distribution & Rural Electrification Division');
      authorityActionRequired = loc(
        'Replace overloaded distribution transformer, re-string sagging conductor wires, and repair faulty street lighting.',
        'ओवरलोडेड ट्रांसफॉर्मर बदलना, ढीले बिजली तारों को कसना एवं खराब स्ट्रीटलाइट्स को ठीक करना।',
        'Overloaded transformer replace karna, loose wire tight karna aur streetlights repair karna.'
      );
      authorityExpectedResolution = loc('48 - 72 Hours', '48 - 72 घंटे', '48 - 72 Hours');
      suggestedTechnologySolutions = [
        loc('LoRaWAN distribution transformer health & voltage telemetry', 'LoRaWAN आधारित ट्रांसफॉर्मर स्वास्थ्य एवं वोल्टेज टेलीमेट्री', 'LoRaWAN transformer health aur voltage telemetry'),
        loc('Dusk-to-dawn automated smart street lighting nodes', 'स्वचालित डे-नाइट स्मार्ट स्ट्रीट लाइट सेंसर नोड', 'Dusk-to-dawn automated smart street lighting node'),
      ];
      domain = loc('Electrical & Renewable Energy Systems', 'विद्युत एवं नवीकरणीय ऊर्जा प्रणाली', 'Electrical & Renewable Energy Systems');
      subcategory = loc('Decentralized Solar Microgrid & Power Reliability', 'सौर माइक्रोग्रिड एवं विद्युत विश्वसनीयता', 'Decentralized Solar Microgrid & Power Reliability');
      requiredExpertise = [
        loc('Electrical Engineering', 'विद्युत इंजीनियरिंग', 'Electrical Engineering'),
        loc('Renewable Energy Systems', 'नवीकरणीय ऊर्जा प्रणाली', 'Renewable Energy Systems'),
      ];
      matchedUniversity = {
        universityName: 'BIT Sindri & NIT Jamshedpur',
        matchScore: 95,
        department: loc('Dept of Electrical Engineering', 'विद्युत इंजीनियरिंग विभाग', 'Dept of Electrical Engineering'),
        reason: loc('Smart grid telemetry and solar microgrid deployment.', 'स्मार्ट ग्रिड टेलीमेट्री एवं सौर माइक्रोग्रिड अनुसंधान।', 'Smart grid telemetry aur solar microgrid research.'),
        facultyMentor: 'Prof. A. K. Verma',
        status: 'Matched',
      };
      break;

    case 'Agriculture':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `Farmer Crop Irrigation & Soil Health Challenge in ${detectedVillage}` : 'Farmer Crop Irrigation & Soil Management Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में सिंचाई एवं मृदा स्वास्थ्य की चुनौती` : 'सिंचाई एवं मृदा प्रबंधन चुनौती',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me crop irrigation aur soil management challenge` : 'Crop irrigation aur soil management challenge'
      );
      summary = loc(
        'Local farmers face unpredictable monsoon cycles and insufficient irrigation, resulting in significant crop yield losses.',
        'किसानों को समय पर सिंचाई और मिट्टी जांच की सुविधा न मिलने से फसलों की पैदावार में नुकसान हो रहा है।',
        'Farmers ko timely irrigation aur soil testing facility na milne se crop yield loss ho raha hai.'
      );
      rootCauses = [
        { cause: loc('Lack of energy-efficient micro-irrigation systems during dry spells', 'सूखे के दौरान सूक्ष्म सिंचाई प्रणाली का अभाव', 'Dry periods me micro-irrigation system na hona'), probability: 0.91 },
        { cause: loc('Inadequate access to localized soil testing and pest diagnosis', 'मृदा परीक्षण एवं समय पर कीट नियंत्रण सलाह का अभाव', 'Soil testing aur pest advisory ki kami'), probability: 0.87 },
      ];
      suggestedSolutions = [
        loc('Subsidized solar pump sets and canal desilting', 'नहर की सफाई एवं सोलर पंपसेट की आपूर्ति', 'Canal desilting aur solar pump supply'),
        loc('Solar drip irrigation and sensor-based soil moisture controllers', 'सेंसर आधारित ड्रिप सिंचाई प्रणाली की स्थापना', 'Sensor-based drip irrigation deploy karna'),
      ];
      assignedAuthority = loc(
        `Department of Agriculture & ${districtPrefix} District Agriculture Office`,
        `कृषि विभाग एवं ${districtPrefix} जिला कृषि कार्यालय`,
        `Department of Agriculture & ${districtPrefix} District Agriculture Office`
      );
      authorityDepartment = loc('Soil Conservation & Minor Irrigation Directorate', 'मृदा संरक्षण एवं लघु सिंचाई निदेशालय', 'Soil Conservation Directorate');
      authorityActionRequired = loc(
        'Desilt community irrigation canal, supply subsidized solar pump sets, and organize block soil health testing.',
        'सिंचाई नहर की गाद निकालना, अनुदानित सोलर पंपसेट देना एवं मिट्टी जांच शिविर लगाना।',
        'Canal desilting karna, solar pump set dena aur soil testing camp lagana.'
      );
      authorityExpectedResolution = loc('10 - 20 Days', '10 - 20 दिन', '10 - 20 Days');
      suggestedTechnologySolutions = [
        loc('Solar drip irrigation and sensor-based soil moisture controllers', 'सौर ऊर्जा चालित स्मार्ट ड्रिप सिंचाई एवं मृदा नमी नियंत्रक', 'Solar drip irrigation and soil moisture controller'),
        loc('Vernacular mobile agro-advisory and pest diagnostics bot', 'क्षेत्रीय भाषा आधारित फसल रोग एवं कीट पहचान मोबाइल बॉट', 'Vernacular mobile agro-advisory bot'),
      ];
      domain = loc('Agricultural Engineering & Agronomy', 'कृषि इंजीनियरिंग एवं शस्य विज्ञान', 'Agricultural Engineering & Agronomy');
      subcategory = loc('Solar Micro-Irrigation & Agro-Advisory Systems', 'सौर सूक्ष्म सिंचाई एवं कृषि सलाह प्रणाली', 'Solar Micro-Irrigation Systems');
      requiredExpertise = [
        loc('Agricultural Engineering', 'कृषि इंजीनियरिंग', 'Agricultural Engineering'),
        loc('Soil Science', 'मृदा विज्ञान', 'Soil Science'),
      ];
      matchedUniversity = {
        universityName: 'Birsa Agricultural University (BAU), Ranchi',
        matchScore: 97,
        department: loc('Faculty of Agricultural Engineering & Agronomy', 'कृषि इंजीनियरिंग एवं शस्य विज्ञान संकाय', 'Faculty of Agricultural Engineering'),
        reason: loc('Pioneered drought-resistant regional crop cultivars and solar irrigation.', 'सूखा प्रतिरोधी फसल किस्मों और सौर सिंचाई में अग्रणी अनुसंधान।', 'Drought-resistant crop varieties aur solar irrigation research.'),
        facultyMentor: 'Dr. M. S. Soren',
        status: 'Matched',
      };
      break;

    case 'Environment':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `Solid Waste Management & Pollution in ${detectedVillage}` : 'Environmental Pollution & Solid Waste Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में कचरा प्रबंधन एवं प्रदूषण की चुनौती` : 'पर्यावरण प्रदूषण एवं ठोस अपशिष्ट प्रबंधन चुनौती',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me waste management aur pollution challenge` : 'Waste management aur pollution challenge'
      );
      summary = loc(
        'Untreated solid waste dumping and lack of monitoring are adversely impacting community sanitation and environmental health.',
        'खुले में कचरा फेंकने और प्रदूषण निगरानी के अभाव से जन स्वास्थ्य एवं पर्यावरण को गंभीर क्षति पहुंच रही है।',
        'Open waste dumping aur pollution monitoring na hone se health aur environment affect ho raha hai.'
      );
      rootCauses = [
        { cause: loc('Inadequate municipal solid waste segregation and localized collection', 'कचरा पृथक्करण एवं नियमित उठाव का अभाव', 'Waste segregation aur collection ka na hona'), probability: 0.93 },
        { cause: loc('Lack of continuous air and water environmental telemetry nodes', 'पर्यावरण गुणवत्ता निगरानी सेंसरों की कमी', 'Environmental sensor nodes ki kami'), probability: 0.89 },
      ];
      suggestedSolutions = [
        loc('Clear municipal dump sites and enforce waste segregation', 'कचरा डंप स्थल की सफाई एवं नियमित उठाव सुनिश्चित करना', 'Dump site cleaning aur waste collection schedule ensure karna'),
        loc('Deploy low-cost particulate air/water telemetry sensors', 'कम लागत वाले वायु एवं जल प्रदूषण निगरानी सेंसर लगाना', 'Low-cost air/water telemetry sensor deploy karna'),
      ];
      assignedAuthority = loc(
        `Jharkhand State Pollution Control Board (JSPCB) & ${districtPrefix} Municipal Solid Waste Division`,
        `झारखंड राज्य प्रदूषण नियंत्रण बोर्ड (JSPCB) एवं ${districtPrefix} नगर निगम अपशिष्ट प्रबंधन प्रभाग`,
        `Jharkhand State Pollution Control Board (JSPCB) & ${districtPrefix} Municipal Solid Waste Division`
      );
      authorityDepartment = loc('Solid Waste Management & Environmental Surveillance', 'ठोस अपशिष्ट प्रबंधन एवं पर्यावरण निगरानी प्रभाग', 'Solid Waste Management');
      authorityActionRequired = loc(
        'Clear municipal illegal waste dumping ground, inspect industrial effluent discharge, and clean contaminated drainage.',
        'अवैध कचरा डंपिंग स्थल की सफाई, औद्योगिक अपशिष्ट रिसाव की जांच एवं नालों की सफाई।',
        'Illegal dumping clear karna, industrial effluent inspect karna aur drain clean karna.'
      );
      authorityExpectedResolution = loc('5 - 7 Days', '5 - 7 दिन', '5 - 7 Days');
      suggestedTechnologySolutions = [
        loc('Low-cost optical PM2.5/PM10 air quality monitoring node with live dashboard', 'ऑप्टिकल वायु गुणवत्ता निगरानी सेंसर एवं सार्वजनिक डैशबोर्ड', 'Low-cost optical air quality monitor node with dashboard'),
        loc('Aerobic microbial bio-composting digester for wet organic waste', 'गीले जैविक कचरे के लिए माइक्रोबियल बायो-कंपोस्टिंग डाइजेस्टर', 'Microbial bio-composting digester for wet waste'),
      ];
      domain = loc('Environmental Engineering & Ecology', 'पर्यावरण इंजीनियरिंग एवं पारिस्थितिकी', 'Environmental Engineering & Ecology');
      subcategory = loc('Solid Waste Composting & Air/Water Telemetry', 'ठोस अपशिष्ट कंपोस्टिंग एवं वायु/जल टेलीमेट्री', 'Solid Waste Composting & Telemetry');
      requiredExpertise = [
        loc('Environmental Sciences', 'पर्यावरण विज्ञान', 'Environmental Sciences'),
        loc('Sensory Telemetry', 'सेंसर टेलीमेट्री', 'Sensory Telemetry'),
      ];
      matchedUniversity = {
        universityName: 'Central University of Jharkhand (CUJ) & BIT Mesra',
        matchScore: 96,
        department: loc('Dept of Environmental Sciences & Green Chemistry', 'पर्यावरण विज्ञान एवं हरित रसायन विभाग', 'Dept of Environmental Sciences'),
        reason: loc('Pioneered regional environmental impact assessments and bio-filtration.', 'पर्यावरणीय प्रभाव आकलन और बायो-फिल्ट्रेशन में अग्रणी कार्य।', 'Environmental impact assessment aur bio-filtration.'),
        facultyMentor: 'Dr. A. K. Choudhary',
        status: 'Matched',
      };
      break;

    case 'Education':
    case 'Smart Classrooms & Digital EdTech':
    case 'School Infrastructure & Student Nutrition':
      isPhysicalCivicIssue = true;
      isRdSolutionUseful = true;
      title = loc(
        detectedVillage !== notProvidedStr ? `School Infrastructure & Learning Amenities in ${detectedVillage}` : 'School Infrastructure & Learning Facilities Challenge',
        detectedVillage !== notProvidedStr ? `${detectedVillage} में विद्यालय अवसंरचना एवं शिक्षण सुविधाओं की समस्या` : 'विद्यालय अवसंरचना एवं शिक्षण सुविधाओं की समस्या',
        detectedVillage !== notProvidedStr ? `${detectedVillage} me school infrastructure aur learning facilities challenge` : 'School infrastructure aur learning facilities challenge'
      );
      summary = loc(
        'School students lack essential instructional aids, functional laboratory equipment, or reliable classroom amenities, hindering learning.',
        'विद्यार्थियों को आवश्यक शिक्षण सामग्री, प्रयोगशाला उपकरण और बुनियादी विद्यालय सुविधाओं की कमी का सामना करना पड़ रहा है।',
        'Students ko proper learning tools, lab equipment aur classroom facilities na milne se learning affect ho rahi hai.'
      );
      rootCauses = [
        { cause: loc('Deficiencies in physical classroom structures and basic learning tools', 'कक्षा भवनों में टूट-फूट एवं बुनियादी शिक्षण सामग्री की कमी', 'Classroom structure wear aur learning tools ki kami'), probability: 0.92 },
        { cause: loc('Lack of localized digital curriculum resources and micro-lab kits', 'डिजिटल अध्ययन सामग्री एवं व्यावहारिक विज्ञान किट का अभाव', 'Digital study material aur practical science kit ka na hona'), probability: 0.88 },
      ];
      suggestedSolutions = [
        loc('Classroom structural repair and toilet restoration by education authorities', 'शिक्षा विभाग द्वारा कक्षाओं की मरम्मत एवं शौचालयों का जीर्णोद्धार', 'Education authority dwara classroom repair aur toilet restoration'),
        loc('Deployment of low-cost hands-on STEM tinker kits and offline digital server', 'कम लागत वाली STEM विज्ञान किट एवं ऑफलाइन डिजिटल लर्निंग सर्वर', 'Low-cost STEM tinker kit aur offline digital learning server deploy karna'),
      ];
      assignedAuthority = loc(
        `Jharkhand Education Project Council (JEPC) & District Education Office (DEO) ${districtPrefix}`,
        `झारखंड शिक्षा परियोजना परिषद (JEPC) एवं जिला शिक्षा कार्यालय (DEO) ${districtPrefix}`,
        `Jharkhand Education Project Council (JEPC) & District Education Office (DEO) ${districtPrefix}`
      );
      authorityDepartment = loc('Samagra Shiksha & School Infrastructure Cell', 'समग्र शिक्षा एवं विद्यालय अवसंरचना प्रभाग', 'Samagra Shiksha & School Infrastructure Cell');
      authorityActionRequired = loc(
        'Repair classroom roof leakages, reconstruct boundary wall, restore midday meal kitchen shed, and repair functional student toilets.',
        'कक्षा की छत की मरम्मत, चहारदीवारी का पुनर्निर्माण, मध्याह्न भोजन शेड एवं छात्र शौचालयों की मरम्मत।',
        'Classroom roof repair, boundary wall construction aur student toilets repair karna.'
      );
      authorityExpectedResolution = loc('15 - 30 Days', '15 - 30 दिन', '15 - 30 Days');
      suggestedTechnologySolutions = [
        loc('Solar micro-UPS system for digital classrooms and display panels', 'डिजिटल कक्षाओं के लिए सौर ऊर्जा संचालित माइक्रो-यूपीएस प्रणाली', 'Solar micro-UPS system for digital classrooms'),
        loc('Offline-first Raspberry Pi local curriculum Wi-Fi caching server', 'ऑफलाइन रास्पबेरी पाई स्थानीय पाठ्यक्रम वाई-फाई कैशिंग सर्वर', 'Offline Raspberry Pi local curriculum Wi-Fi caching server'),
        loc('Low-cost hands-on STEM micro-science laboratory kits', 'कम लागत वाली प्रायोगिक STEM सूक्ष्म विज्ञान किट', 'Low-cost hands-on STEM micro-science kits'),
      ];
      domain = loc('Educational Technology & Applied Sciences', 'शैक्षणिक प्रौद्योगिकी एवं अनुप्रयुक्त विज्ञान', 'Educational Technology & Applied Sciences');
      subcategory = loc('STEM Tinkering & Digital Learning Equipment', 'STEM टिंकरिंग एवं डिजिटल शिक्षण उपकरण', 'STEM Tinkering & Digital Learning Equipment');
      requiredExpertise = [
        loc('EdTech Systems', 'एडटेक सिस्टम', 'EdTech Systems'),
        loc('Applied Pedagogy', 'अनुप्रयुक्त शिक्षण शास्त्र', 'Applied Pedagogy'),
      ];
      matchedUniversity = {
        universityName: 'BIT Mesra & Central University of Jharkhand',
        matchScore: 96,
        department: loc('Dept of Education Technology & Applied Sciences', 'शिक्षा प्रौद्योगिकी एवं अनुप्रयुक्त विज्ञान विभाग', 'Dept of Education Technology'),
        reason: loc('Pioneered regional curriculum learning kits and digital classroom tools.', 'क्षेत्रीय पाठ्यक्रम किट और डिजिटल कक्षा उपकरणों में अग्रणी अनुसंधान।', 'Regional curriculum kits aur digital classroom tools me research.'),
        facultyMentor: 'Dr. Anandita Sen (EdTech Innovation)',
        status: 'Matched',
      };
      break;

    case 'Rural Development':
      isPhysicalCivicIssue = true;
      assignedAuthority = `Rural Development Department (RDD), Govt of Jharkhand & ${districtPrefix} District Rural Development Agency (DRDA)`;
      authorityDepartment = 'Panchayati Raj & Rural Infrastructure Works';
      authorityActionRequired = 'Pave village interior pathway under MMGSY, install high-mast solar community lights, and repair Gram Panchayat community center.';
      authorityExpectedResolution = '15 - 30 Days';
      isRdSolutionUseful = true;
      suggestedTechnologySolutions = [
        'Modular interlocking recycled plastic eco-pavers for durable rural pathways',
        'Smart solar community lighting with dusk-to-dawn remote telemetry',
        'Panchayat digital kiosk with citizen e-service access'
      ];
      break;

    default:
      isPhysicalCivicIssue = lower.includes('road') || lower.includes('pothole') || lower.includes('pani') || lower.includes('drainage') || lower.includes('bijli');
      assignedAuthority = isPhysicalCivicIssue
        ? `Local Civic Authority & District Administration ${districtPrefix}`
        : `District Public Administration & Citizen Service Directorate ${districtPrefix}`;
      authorityDepartment = 'Civic Infrastructure & Maintenance Department';
      authorityActionRequired = 'Conduct on-site engineering assessment, allocate maintenance workforce, and execute physical repairs.';
      authorityExpectedResolution = '7 - 14 Days';
      isRdSolutionUseful = true;
      suggestedTechnologySolutions = [
        'IoT smart sensor telemetry and asset tracking',
        'Digital public monitoring platform and rapid anomaly reporting'
      ];
      break;
  }

  if (!isRdSolutionUseful) {
    suggestedTechnologySolutions = [
      loc('R&D solution not required', 'R&D समाधान आवश्यक नहीं', 'R&D solution zaroori nahi'),
    ];
  }

  // Mining / Heavy Environmental / Advanced Health R&D Detection
  const lowerText = text.toLowerCase();
  const miningHealthKeywords = [
    'mining', 'mine', 'coal', 'khadaan', 'colliery', 'jharia', 'dust', 'silicosis',
    'respiratory', 'asthma', 'lung', 'heavy metal', 'toxic', 'lead', 'arsenic',
    'uranium', 'water contamination', 'groundwater contamination', 'leachate',
    'tailings', 'fly ash', 'black lung', 'pulmonary', 'effluent', 'radioactive',
    'acid mine drainage', 'खदान', 'कोयला', 'धूल', 'सांस', 'फेफड़े', 'प्रदूषण', 'जहरीला'
  ];

  const hasMiningOrSeriousHealth = miningHealthKeywords.some((kw) => lowerText.includes(kw));
  const isScientistRdEligible = hasMiningOrSeriousHealth || bestCategory === 'Environment' || (bestCategory === 'Healthcare' && priority === 'Critical');

  let requiredResearchExpertise: string[] = [];
  let scientistRdRecommendation: string | undefined = undefined;

  if (isScientistRdEligible) {
    if (lowerText.includes('mining') || lowerText.includes('coal') || lowerText.includes('khadaan') || lowerText.includes('dust') || lowerText.includes('silicosis') || lowerText.includes('jharia')) {
      requiredResearchExpertise = [
        'Environmental Engineering',
        'Pulmonology & Respiratory Health',
        'Mining Environmental Impact Assessment',
        'Particulate Matter (PM2.5/PM10) Filtration',
        'Heavy Metal Bioremediation'
      ];
      scientistRdRecommendation = 'Specialized Scientific R&D Track: Multi-disciplinary investigation recommended for mining belt particulate mitigation, occupational pulmonary health screening, and heavy-metal groundwater filtration.';
    } else if (bestCategory === 'Water & Sanitation' || lowerText.includes('water') || lowerText.includes('arsenic') || lowerText.includes('lead') || lowerText.includes('uranium')) {
      requiredResearchExpertise = [
        'Hydrology & Water Toxicology',
        'Advanced Membrane Filtration',
        'Environmental Chemistry',
        'Heavy Metal Speciation Analysis'
      ];
      scientistRdRecommendation = 'Specialized Scientific R&D Track: Laboratory water toxicology testing and nanotechnology-based low-cost heavy metal adsorption filters.';
    } else {
      requiredResearchExpertise = [
        'Environmental Health Sciences',
        'Epidemiological Modeling',
        'Applied Sensor Diagnostics'
      ];
      scientistRdRecommendation = 'Specialized Scientific R&D Track: Specialized scientific research recommended to establish baseline environmental parameters and deploy field intervention protocols.';
    }
  }

  // Department ID & Name Assignment
  let departmentId = 'MUNICIPAL';
  let departmentName = 'Municipal Corporation';

  const isStreetlightIssue =
    lower.includes('street light') ||
    lower.includes('streetlight') ||
    lower.includes('स्ट्रीट लाइट') ||
    lower.includes('light band') ||
    lower.includes('gali me light') ||
    lower.includes('gali mein light') ||
    lower.includes('andhera');

  const isWaterSupplyIssue =
    lower.includes('pani nahi aa raha') ||
    lower.includes('water supply') ||
    lower.includes('drinking water') ||
    lower.includes('peene ka pani') ||
    lower.includes('handpump') ||
    lower.includes('chaapakal') ||
    lower.includes('boring');

  const isDrainageIssue =
    lower.includes('nali bhar gayi') ||
    lower.includes('nali block') ||
    lower.includes('sewer') ||
    lower.includes('waterlogging') ||
    lower.includes('jalbharav') ||
    lower.includes('drainage');

  const isGarbageIssue =
    lower.includes('kachra') ||
    lower.includes('koora') ||
    lower.includes('garbage') ||
    lower.includes('safai nahi') ||
    lower.includes('dustbin') ||
    lower.includes('dumping');

  const isRoadIssue =
    isPothole ||
    lower.includes('road toot') ||
    lower.includes('toota road') ||
    lower.includes('sadak toot') ||
    lower.includes('sadak kharab') ||
    lower.includes('road kharab') ||
    lower.includes('flyover') ||
    lower.includes('bridge') ||
    bestCategory === 'Roads & Transport';

  // Primary department mapping
  if (isRoadIssue) {
    departmentId = 'PWD';
    departmentName = 'Public Works Department (PWD)';
  } else if (isWaterSupplyIssue) {
    departmentId = 'WATER_SUPPLY';
    departmentName = 'Water Supply Department';
  } else if (isDrainageIssue) {
    departmentId = 'DRAINAGE_SEWERAGE';
    departmentName = 'Drainage & Sewerage Department';
  } else if (isStreetlightIssue || bestCategory === 'Energy') {
    departmentId = 'ELECTRICAL_STREET_LIGHTING';
    departmentName = 'Electrical & Street Lighting';
  } else if (isGarbageIssue) {
    departmentId = 'SANITATION_WASTE';
    departmentName = 'Sanitation & Waste Management';
  } else if (bestCategory === 'Healthcare') {
    departmentId = 'HEALTH';
    departmentName = 'Health & Family Welfare';
  } else if (bestCategory === 'Education') {
    departmentId = 'EDUCATION';
    departmentName = 'Education & Public Schools Department';
  } else if (bestCategory === 'Environment') {
    departmentId = 'ENVIRONMENT';
    departmentName = 'Environment & Pollution Control';
  }

  // Multi-Issue & Secondary Task Detection
  let multiIssue = false;
  const secondaryTasks: {
    category: string;
    subcategory: string;
    departmentId: string;
    departmentName: string;
    priority: Priority;
    title: string;
    description: string;
  }[] = [];

  if (departmentId === 'PWD' && isStreetlightIssue) {
    multiIssue = true;
    secondaryTasks.push({
      category: 'Street Lighting',
      subcategory: 'Street Light Fault',
      departmentId: 'ELECTRICAL_STREET_LIGHTING',
      departmentName: 'Electrical & Street Lighting',
      priority: 'High',
      title: loc('Street Light Repair Near Road Site', 'सड़क स्थल के समीप स्ट्रीट लाइट मरम्मत', 'Street light repair near road site'),
      description: loc(
        'Non-functional or damaged street lighting reported in the proximity of road distress.',
        'सड़क पर गड्ढे अथवा समस्या स्थल के पास स्ट्रीट लाइट बंद अथवा क्षतिग्रस्त होने की सूचना।',
        'Distress location ke pass street light band/faulty hone ki secondary problem.'
      ),
    });
  } else if (departmentId === 'PWD' && isDrainageIssue) {
    multiIssue = true;
    secondaryTasks.push({
      category: 'Drainage & Waterlogging',
      subcategory: 'Side Drain Blockage',
      departmentId: 'DRAINAGE_SEWERAGE',
      departmentName: 'Drainage & Sewerage Department',
      priority: 'High',
      title: loc('Side Drain Clearance & Desilting', 'सड़क किनारे नाली की सफाई एवं गाद निकासी', 'Side drain clearance aur desilting'),
      description: loc(
        'Clogged drainage culvert causing water runoff accumulation on the roadway.',
        'नाली अवरुद्ध होने के कारण सड़क पर जलजमाव की समस्या।',
        'Side drain blockage ke karan road par waterlogging hone ki samasya.'
      ),
    });
  } else if (departmentId === 'WATER_SUPPLY' && isDrainageIssue) {
    multiIssue = true;
    secondaryTasks.push({
      category: 'Drainage & Waterlogging',
      subcategory: 'Sewer / Drain Overflow',
      departmentId: 'DRAINAGE_SEWERAGE',
      departmentName: 'Drainage & Sewerage Department',
      priority: 'High',
      title: loc('Sewer & Drainage De-clogging', 'सीवर एवं नाली सफाई कार्य', 'Sewer aur drainage de-clogging'),
      description: loc(
        'Overflowing or blocked drainage requiring desilting and civil sanitation action.',
        'नाली अथवा सीवर चोक होने के कारण जल निकासी की समस्या।',
        'Drainage overflow aur block hone ki samasya.'
      ),
    });
  }

  // Confidence Calculation
  let confidence = 0.85;
  if (detectedArea && (isPothole || isStreetlightIssue || isWaterSupplyIssue || isDrainageIssue)) {
    confidence = 0.94;
  } else if (isPothole || isStreetlightIssue || isWaterSupplyIssue || isDrainageIssue) {
    confidence = 0.88;
  } else if (maxScore >= 3) {
    confidence = 0.78;
  } else {
    confidence = 0.65;
  }

  const reason = `Identified as ${subcategory || bestCategory} requiring ${departmentName} field response in ${detectedArea || detectedVillage || detectedDistrict || 'local jurisdiction'}.`;

  return {
    isComplaint: true,
    category: bestCategory,
    subcategory,
    departmentId,
    departmentName,
    zone: detectedZone || undefined,
    area: detectedArea || detectedVillage || undefined,
    zoneId: detectedZone || undefined,
    areaId: detectedArea || detectedVillage || undefined,
    multiIssue,
    secondaryTasks: secondaryTasks.length > 0 ? secondaryTasks : undefined,
    confidence,
    reason,
    classificationReason: reason,
    problem_summary: summary,
    severity: priority,
    domain,
    required_expertise: requiredExpertise,
    keywords: (typeof text === 'string' ? text : String(text || '')).toLowerCase().split(/\s+/).filter((w) => w.length > 3).slice(0, 8),
    district: detectedDistrict,
    village: detectedVillage,
    title,
    summary,
    priority,
    affectedPopulation,
    impactScore,
    impactBreakdown,
    rootCauses,
    matchedUniversity,
    suggestedSolutionAreas: suggestedSolutions,
    isPhysicalCivicIssue,
    assignedAuthority,
    authorityDepartment,
    authorityActionRequired,
    authorityExpectedResolution,
    isRdSolutionUseful,
    suggestedTechnologySolutions,
    suggestedUniversity: matchedUniversity ? matchedUniversity.universityName : '',
    requiredLabExpertise: requiredExpertise.join(', '),
    isScientistRdEligible,
    requiredResearchExpertise: isScientistRdEligible ? requiredResearchExpertise : undefined,
    scientistRdRecommendation,
    isValid: true,
    isComplete: true,
  };
};

// Create a standardized Problem object from analysis
export const createProblemFromAnalysis = (
  analysis: MasterAIParsedResult,
  rawText: string,
  currentUser?: UserProfile | null
): Problem => {
  const districtCode = (analysis.district && analysis.district !== 'Not provided' ? analysis.district : 'JHK').slice(0, 3).toUpperCase();
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const newId = `JH-${districtCode}-2026-${randomNum}`;

  const districtData = JHARKHAND_DISTRICTS.find((d) => d.name === analysis.district);
  const coordinates = districtData && districtData.y !== undefined && districtData.x !== undefined
    ? { lat: 23.3441 + (districtData.y - 50) * 0.03, lng: 85.3096 + (districtData.x - 50) * 0.03 }
    : { lat: 23.3441, lng: 85.3096 };

  const citizenId = currentUser?.id || `citizen-${Date.now()}`;
  const reportedBy = currentUser
    ? `${currentUser.name} (${currentUser.organization || currentUser.district})`
    : 'Citizen Reporter';

  const cleanVillage = analysis.village && analysis.village !== 'Not provided' ? analysis.village : 'Not provided';
  const cleanDistrict = analysis.district && analysis.district !== 'Not provided' ? analysis.district : 'Not provided';
  const cleanLocation = `${cleanVillage !== 'Not provided' ? cleanVillage + ', ' : ''}${cleanDistrict !== 'Not provided' ? cleanDistrict : 'Jharkhand'}`;

  const hasUniMatch = Boolean(analysis.matchedUniversity && analysis.matchedUniversity.universityName);

  const problem: Problem = {
    id: newId,
    title: analysis.title,
    description: rawText,
    category: analysis.category,
    district: cleanDistrict,
    village: cleanVillage,
    pincode: '834001',
    coordinates,
    reportedAt: new Date().toISOString().split('T')[0],
    reportedBy,
    status: 'Submitted',
    priority: analysis.priority,
    supporters: 1,
    isSupportedByMe: true,
    affectedPopulation: analysis.affectedPopulation,
    affectedVillagesCount: 1,
    impactScore: analysis.impactScore,
    impactBreakdown: analysis.impactBreakdown,
    evidencePhotos: [],
    aiAnalysis: {
      summary: analysis.summary,
      rootCauses: analysis.rootCauses,
      similarProblemsCount: 0,
      similarProblemIds: [],
      suggestedSolutionAreas: analysis.suggestedSolutionAreas,
      recommendedDepartments: hasUniMatch ? [analysis.matchedUniversity!.department, 'Societal Innovation Lab'] : ['Societal Innovation Lab'],
    },
    solutionMatches: hasUniMatch ? [analysis.matchedUniversity!] : [],
    timelineUpdates: [
      {
        stage: 'Submitted',
        date: new Date().toISOString().split('T')[0],
        actor: reportedBy,
        notes: hasUniMatch
          ? `Challenge registered: Dual-track resolution initiated. Ground implementation routed to "${analysis.assignedAuthority}" (${analysis.authorityExpectedResolution}); R&D research track matched to ${analysis.matchedUniversity!.universityName}.`
          : `Challenge registered: Ground implementation routed to "${analysis.assignedAuthority}" (${analysis.authorityExpectedResolution}).`,
      },
    ],
    // Extended Real Challenge Model Fields
    originalComplaintText: rawText,
    citizenId,
    createdTimestamp: new Date().toISOString(),
    location: cleanLocation,
    attachments: [],
    aiCategory: analysis.category,
    aiSubcategory: analysis.subcategory,
    severity: analysis.priority,
    relevantDomain: analysis.domain,
    requiredExpertise: analysis.required_expertise,
    assignedUniversity: undefined, // University participation is strictly voluntary and opt-in
    suggestedUniversity: hasUniMatch ? analysis.matchedUniversity!.universityName : undefined,
    assignedTeam: '',
    assignedIndustryPartner: '',
    progress: 0,
    resolutionInfo: '',
    // Dual-Track Fields
    isPhysicalCivicIssue: analysis.isPhysicalCivicIssue ?? true,
    assignedAuthority: analysis.assignedAuthority,
    authorityDepartment: analysis.authorityDepartment,
    authorityActionRequired: analysis.authorityActionRequired,
    authorityStatus: 'Assigned',
    authorityExpectedResolution: analysis.authorityExpectedResolution,
    authorityVerificationEvidence: [],
    isRdSolutionUseful: Boolean(analysis.isRdSolutionUseful && hasUniMatch),
    suggestedTechnologySolutions: analysis.suggestedTechnologySolutions || [],
    rdStatus: hasUniMatch ? 'Matched' : 'Not Applicable',
    prototypeResearchOutput: '',
    // Scientist R&D Track Fields
    isScientistRdEligible: analysis.isScientistRdEligible ?? false,
    scientistRdStatus: analysis.isScientistRdEligible ? 'R&D Opportunity Open' : 'Not Applicable',
    requiredResearchExpertise: analysis.requiredResearchExpertise || [],
    scientistRdRecommendation: analysis.scientistRdRecommendation,
    resolutionPhotos: [],
  };

  return problem;
};
