import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { Problem, ProblemCategory, Priority } from '../types';
import { JHARKHAND_DISTRICTS } from '../data/civicData';
import { parseComplaintText, validateProblemCompleteness } from '../utils/masterAiEngine';
import {
  Mic,
  MicOff,
  Sparkles,
  MapPin,
  Camera,
  UploadCloud,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Clock,
  Navigation,
  X,
  BookOpen,
  Monitor,
  Languages,
  Cpu,
  UserCheck,
  Accessibility,
  Wrench,
  GraduationCap,
  Leaf,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DuplicateDetectionModal, DuplicateModalData } from './DuplicateDetectionModal';
import { ApiClient } from '../utils/apiClient';
import { GeoTaggedCamera, GeoTaggedCaptureResult } from './GeoTaggedCamera';

interface ProblemTemplate {
  label: string;
  transcript: string;
  category: ProblemCategory;
  district: string;
  village: string;
  affected: number;
  priority: Priority;
  summary: string;
}

const COMMON_PROBLEM_TEMPLATES: ProblemTemplate[] = [
  {
    label: '🛣️ Road is badly damaged',
    transcript: 'The main approach road in our village is severely damaged with potholes, making it dangerous for school children and daily commuters.',
    category: 'Roads & Transport',
    district: 'Ranchi',
    village: 'Ormanjhi High School Approach',
    affected: 1200,
    priority: 'High',
    summary: 'Damaged rural approach road with potholes hindering school and healthcare transit during monsoon.',
  },
  {
    label: '💧 No clean drinking water',
    transcript: 'Our government school lacks clean drinking water, the handpump is broken, and students do not have safe water to drink.',
    category: 'Water & Sanitation',
    district: 'Hazaribagh',
    village: 'Govt Middle School Katkamsandi',
    affected: 650,
    priority: 'Critical',
    summary: 'Non-functional handpump causing clean drinking water shortage for students and staff.',
  },
  {
    label: '⚡ Frequent power outages',
    transcript: 'Our village and local school face frequent recurring power cuts and blackout hours, disrupting classrooms and basic utilities.',
    category: 'Energy',
    district: 'Dhanbad',
    village: 'Katras Colliery School',
    affected: 850,
    priority: 'High',
    summary: 'Unscheduled recurring power outages disrupting school classes and basic utilities.',
  },
  {
    label: '💻 No computers in school',
    transcript: 'Our school lacks functional computers and digital laboratory equipment, restricting students from gaining essential digital skills.',
    category: 'Education',
    district: 'Dumka',
    village: 'Shikaripara Block High School',
    affected: 920,
    priority: 'High',
    summary: 'Absence of functional computers and lab infrastructure restricting student digital literacy.',
  },
  {
    label: '🗣️ Tribal language learning tools',
    transcript: 'Primary school students speak Santhali but study material is only in Hindi, creating learning barriers and student dropouts.',
    category: 'Education',
    district: 'East Singhbhum',
    village: 'Potka Block Primary School',
    affected: 1450,
    priority: 'Critical',
    summary: 'Linguistic barrier between tribal mother tongue and Hindi curriculum leading to student dropouts.',
  },
];

const CIVIC_CATEGORIES: { category: ProblemCategory; icon: any; desc: string }[] = [
  { category: 'Roads & Transport', icon: Layers, desc: 'Potholes, broken roads, bridges, drainage channels' },
  { category: 'Water & Sanitation', icon: Leaf, desc: 'Drinking water scarcity, contamination, clogged sewer lines' },
  { category: 'Smart Classrooms & Digital EdTech', icon: Monitor, desc: 'Digital boards, computers, power backups, connectivity' },
  { category: 'Vernacular & Multilingual AI Tutoring', icon: Languages, desc: 'Santhali, Ho, Mundari learning tools and local language sync' },
  { category: 'STEM, Robotics & Virtual Science Labs', icon: Cpu, desc: 'Physics/chemistry lab equipment, DIY kits, robotics hubs' },
  { category: 'Dropout Prevention & Student Retention', icon: UserCheck, desc: 'Seasonal absenteeism alerts, girl student tracking' },
  { category: 'Special Needs & Inclusive Education', icon: Accessibility, desc: 'Assistive audio/Braille tools and barrier-free access' },
  { category: 'Vocational & Skill-Based Training (NEP 2020)', icon: Wrench, desc: 'Trades, electric vehicles, industrial electronics training' },
];

export const ReportWizard: React.FC = () => {
  const { addProblem, supportProblem, checkDuplicate, openProblemDetail, setActiveView, language, currentUser, triggerChallengeSubmission } = useApp();
  const t = useTranslation(language);

  // Authentication gate: submission is authentication-gated
  useEffect(() => {
    if (!currentUser) {
      triggerChallengeSubmission();
    }
  }, [currentUser]);

  // Duplicate check modal state
  const [duplicateModalData, setDuplicateModalData] = useState<DuplicateModalData | null>(null);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [pendingProblem, setPendingProblem] = useState<Problem | null>(null);

  // Wizard Step (1 to 7)
  // Step 1: Select problem category
  // Step 2: Add title/description
  // Step 3: Select Jharkhand district/location
  // Step 4: Upload photo if applicable
  // Step 5: Review
  // Step 6: Submit
  // Step 7: Show tracking/status
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [confirmedAccuracy, setConfirmedAccuracy] = useState<boolean>(true);

  // Step 1 & 2: Category, Details & Voice
  const [problemTitle, setProblemTitle] = useState<string>('');
  const [problemDescription, setProblemDescription] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [showManualCategoryPicker, setShowManualCategoryPicker] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);

  // Strict Problem Completeness & Meaningfulness Validation
  const problemValidity = validateProblemCompleteness(problemDescription, problemTitle);
  const isProblemValid = problemValidity.isValid;

  // Step 3: Location
  const [selectedDistrict, setFormDistrict] = useState<string>(currentUser?.district || 'Ranchi');
  const [villageName, setVillageName] = useState<string>(currentUser?.organization || '');
  const [gpsDetected, setGpsDetected] = useState<boolean>(false);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number }>({ lat: 23.3441, lng: 85.3096 });

  // Step 4: Evidence Files
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState<boolean>(false);
  const [showGeoCamera, setShowGeoCamera] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGeoCameraCapture = (result: GeoTaggedCaptureResult) => {
    const photoToUse = result.watermarkedData || result.imageData;
    setUploadedPhotos((prev) => [...prev, photoToUse]);
    setCoordinates({ lat: result.latitude, lng: result.longitude });
    setGpsDetected(true);
    if (result.address && (!villageName || villageName.trim() === 'Not provided')) {
      setVillageName(result.address);
    }
  };

  // Step 5: Impact Sliders & AI Assessment
  const [affectedRange, setAffectedRange] = useState<'<50' | '50-500' | '500-2000' | '2000+'>('500-2000');
  const [problemDuration, setProblemDuration] = useState<'Days' | 'Months' | 'Years'>('Months');
  const [frequency, setFrequency] = useState<'Continuous' | 'Daily' | 'Seasonal'>('Continuous');

  // AI Summary & Dual-Track Categorization
  const [aiTitle, setAiTitle] = useState<string>('');
  const [aiCategory, setAiCategory] = useState<ProblemCategory>('Roads & Transport');
  const [aiSubcategory, setAiSubcategory] = useState<string>('Approach Road & Drainage');
  const [aiPriority, setAiPriority] = useState<Priority>('High');
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiRootCauses, setAiRootCauses] = useState<{ cause: string; probability: number }[]>([]);
  const [aiSuggestedSolutions, setAiSuggestedSolutions] = useState<string[]>([]);
  const [aiRequiredExpertise, setAiRequiredExpertise] = useState<string[]>([]);
  const [aiRelevantDomain, setAiRelevantDomain] = useState<string>('Civil Engineering & Infrastructure');
  const [aiConfidence, setAiConfidence] = useState<number>(0.95);
  const [aiEngineUsed, setAiEngineUsed] = useState<'Gemini-LLM' | 'Multilingual-NLP-Heuristic'>('Gemini-LLM');
  const [aiMatchedOrgs, setAiMatchedOrgs] = useState<any[]>([]);

  // Dual-Track Routing State
  const [aiIsPhysicalCivicIssue, setAiIsPhysicalCivicIssue] = useState<boolean>(true);
  const [aiAssignedAuthority, setAiAssignedAuthority] = useState<string>('Road Construction Department (RCD) & Ranchi Municipal Corporation (RMC)');
  const [aiAuthorityDepartment, setAiAuthorityDepartment] = useState<string>('Road Infrastructure & Municipal Works Wing');
  const [aiAuthorityActionRequired, setAiAuthorityActionRequired] = useState<string>('Pothole excavation, cold/hot mix asphalt bituminous patch repair, compaction, and clearing blocked roadside drainage culvert.');
  const [aiAuthorityExpectedResolution, setAiAuthorityExpectedResolution] = useState<string>('7 - 14 Days');
  const [aiIsRdSolutionUseful, setAiIsRdSolutionUseful] = useState<boolean>(true);
  const [aiSuggestedTechSolutions, setAiSuggestedTechSolutions] = useState<string[]>([
    'AI computer-vision pothole & surface distress detection via smartphone dashcam',
    'Geo-tagged road roughness index (IRI) mapping & predictive deterioration telemetry',
  ]);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [generatedProblemId, setGeneratedProblemId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Geo-Jurisdiction & Department Routing State
  const [aiDepartmentId, setAiDepartmentId] = useState<string>('PWD');
  const [aiDepartmentName, setAiDepartmentName] = useState<string>('Public Works Department (PWD)');
  const [aiZoneId, setAiZoneId] = useState<string>('');
  const [aiAreaId, setAiAreaId] = useState<string>('');
  const [aiMultiIssue, setAiMultiIssue] = useState<boolean>(false);
  const [aiSecondaryTasks, setAiSecondaryTasks] = useState<any[]>([]);
  const [aiClassificationReason, setAiClassificationReason] = useState<string>('');
  const [submittedAssignment, setSubmittedAssignment] = useState<{
    departmentName: string;
    areaId: string;
    assignedEmployeeName?: string;
    assignmentStatus: string;
    complaintId: string;
    tasks?: any[];
  } | null>(null);

  // Elapsed timer tracker
  useEffect(() => {
    const timer = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Web Speech API initialization
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'hi-IN';

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setProblemDescription((prev) => (prev ? prev + ' ' + transcript : transcript));
          runAIEntityExtraction(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  // Master AI Entity Extraction & Understanding engine
  const runAIEntityExtraction = async (text: string, forceDistrict?: string, forceVillage?: string) => {
    if (!text || !text.trim()) {
      setAiMatchedOrgs([]);
      return;
    }

    // Strict validation: do NOT create or show university matches for incomplete/invalid inputs (e.g. "hello")
    const completeness = validateProblemCompleteness(text);
    if (!completeness.isValid) {
      setAiMatchedOrgs([]);
      setAiIsRdSolutionUseful(false);
      setAiSuggestedTechSolutions([]);
      setAiCategory('Other');
      setAiAssignedAuthority('Requires Complete Problem Details');
      setAiAuthorityDepartment('Civic Registry');
      setAiPriority('Low');
      return;
    }

    // 1. Instant local heuristic analysis to ensure immediate UI responsiveness
    const analysis = parseComplaintText(text, currentUser, forceDistrict || selectedDistrict, language);
    if (!analysis.isValid || !analysis.isComplete) {
      setAiMatchedOrgs([]);
      setAiIsRdSolutionUseful(false);
      return;
    }

    setAiTitle(analysis.title);
    if (!problemTitle) setProblemTitle(analysis.title);
    setAiCategory(analysis.category);
    setAiSubcategory(analysis.subcategory);
    setAiPriority(analysis.priority);
    setAiSummary(analysis.summary);
    setAiRootCauses(analysis.rootCauses);
    setAiSuggestedSolutions(analysis.suggestedSolutionAreas || []);
    setAiRequiredExpertise(analysis.required_expertise || []);
    setAiRelevantDomain(analysis.domain || 'Civil & Societal Innovation');
    setAiMatchedOrgs(
      analysis.matchedUniversity
        ? [
            {
              name: analysis.matchedUniversity.universityName,
              department: analysis.matchedUniversity.department,
              matchScore: analysis.matchedUniversity.matchScore,
              reason: analysis.matchedUniversity.reason,
            },
          ]
        : []
    );
    setAiIsPhysicalCivicIssue(analysis.isPhysicalCivicIssue);
    setAiAssignedAuthority(analysis.assignedAuthority);
    setAiAuthorityDepartment(analysis.authorityDepartment);
    setAiAuthorityActionRequired(analysis.authorityActionRequired);
    setAiAuthorityExpectedResolution(analysis.authorityExpectedResolution);
    setAiIsRdSolutionUseful(analysis.isRdSolutionUseful);
    setAiSuggestedTechSolutions(analysis.suggestedTechnologySolutions || []);
    setAiEngineUsed('Multilingual-NLP-Heuristic');
    setAiConfidence(analysis.confidence || 0.94);

    if (analysis.departmentId) setAiDepartmentId(analysis.departmentId);
    if (analysis.departmentName) setAiDepartmentName(analysis.departmentName);
    if (analysis.zoneId) setAiZoneId(analysis.zoneId);
    if (analysis.areaId) setAiAreaId(analysis.areaId);
    if (analysis.multiIssue !== undefined) setAiMultiIssue(analysis.multiIssue);
    if (analysis.secondaryTasks) setAiSecondaryTasks(analysis.secondaryTasks);
    if (analysis.classificationReason) setAiClassificationReason(analysis.classificationReason);

    if (analysis.district && analysis.district !== 'Not provided' && (!selectedDistrict || selectedDistrict === 'Ranchi')) {
      setFormDistrict(analysis.district);
    }
    if (analysis.village && analysis.village !== 'Not provided' && !villageName) {
      setVillageName(analysis.village);
    }
    if (analysis.affectedPopulation > 2000) setAffectedRange('2000+');
    else if (analysis.affectedPopulation > 500) setAffectedRange('500-2000');
    else setAffectedRange('50-500');

    // 2. Asynchronous Real Gemini-LLM Analysis from Server API
    setIsAiAnalyzing(true);
    try {
      const serverAnalysis = await ApiClient.analyzeText(text, {
        district: forceDistrict || (selectedDistrict !== 'Not provided' ? selectedDistrict : undefined),
        village: forceVillage || (villageName && villageName !== 'Not provided' ? villageName : undefined),
        language,
      });

      if (serverAnalysis) {
        if (serverAnalysis.isValid === false || serverAnalysis.title === 'Incomplete Problem Report') {
          setAiMatchedOrgs([]);
          setAiIsRdSolutionUseful(false);
          return;
        }

        if (serverAnalysis.title && serverAnalysis.title !== 'Incomplete Problem Report') {
          setAiTitle(serverAnalysis.title);
          if (!problemTitle) setProblemTitle(serverAnalysis.title);
        }
        if (serverAnalysis.category && serverAnalysis.category !== 'Other') {
          setAiCategory(serverAnalysis.category as ProblemCategory);
        }
        if (serverAnalysis.subcategory) setAiSubcategory(serverAnalysis.subcategory);
        if (serverAnalysis.priority) setAiPriority(serverAnalysis.priority as Priority);
        if (serverAnalysis.summary) setAiSummary(serverAnalysis.summary);
        if (serverAnalysis.rootCauses && serverAnalysis.rootCauses.length > 0) {
          setAiRootCauses(serverAnalysis.rootCauses);
        }
        if (serverAnalysis.suggestedSolutions && serverAnalysis.suggestedSolutions.length > 0) {
          setAiSuggestedSolutions(serverAnalysis.suggestedSolutions);
        }
        if (serverAnalysis.requiredExpertise && serverAnalysis.requiredExpertise.length > 0) {
          setAiRequiredExpertise(serverAnalysis.requiredExpertise);
        }
        if (serverAnalysis.relevantDomain) setAiRelevantDomain(serverAnalysis.relevantDomain);
        if (serverAnalysis.suggestedOrganizations && serverAnalysis.suggestedOrganizations.length > 0) {
          setAiMatchedOrgs(serverAnalysis.suggestedOrganizations);
        } else {
          setAiMatchedOrgs([]);
        }
        if (serverAnalysis.isPhysicalCivicIssue !== undefined) setAiIsPhysicalCivicIssue(Boolean(serverAnalysis.isPhysicalCivicIssue));
        if (serverAnalysis.assignedAuthority) setAiAssignedAuthority(serverAnalysis.assignedAuthority);
        if (serverAnalysis.authorityDepartment) setAiAuthorityDepartment(serverAnalysis.authorityDepartment);
        if (serverAnalysis.authorityActionRequired) setAiAuthorityActionRequired(serverAnalysis.authorityActionRequired);
        if (serverAnalysis.authorityExpectedResolution) setAiAuthorityExpectedResolution(serverAnalysis.authorityExpectedResolution);
        if (serverAnalysis.isRdSolutionUseful !== undefined) setAiIsRdSolutionUseful(Boolean(serverAnalysis.isRdSolutionUseful));
        if (serverAnalysis.suggestedTechnologySolutions && serverAnalysis.suggestedTechnologySolutions.length > 0) {
          setAiSuggestedTechSolutions(serverAnalysis.suggestedTechnologySolutions);
        }
        if (serverAnalysis.confidence) setAiConfidence(serverAnalysis.confidence);
        if (serverAnalysis.aiEngineUsed) setAiEngineUsed(serverAnalysis.aiEngineUsed);
        if (serverAnalysis.departmentId) setAiDepartmentId(serverAnalysis.departmentId);
        if (serverAnalysis.departmentName) setAiDepartmentName(serverAnalysis.departmentName);
        if (serverAnalysis.zoneId) setAiZoneId(serverAnalysis.zoneId);
        if (serverAnalysis.areaId) setAiAreaId(serverAnalysis.areaId);
        if (serverAnalysis.multiIssue !== undefined) setAiMultiIssue(serverAnalysis.multiIssue);
        if (serverAnalysis.secondaryTasks) setAiSecondaryTasks(serverAnalysis.secondaryTasks);
        if (serverAnalysis.reason) setAiClassificationReason(serverAnalysis.reason);

        if (serverAnalysis.district && serverAnalysis.district !== 'Not provided' && (!selectedDistrict || selectedDistrict === 'Ranchi')) {
          setFormDistrict(serverAnalysis.district);
        }
        if (serverAnalysis.village && serverAnalysis.village !== 'Not provided' && !villageName) {
          setVillageName(serverAnalysis.village);
        }
      }
    } catch (err) {
      console.warn('Backend Gemini API call returned fallback:', err);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const loadProblemTemplate = (sample: ProblemTemplate) => {
    setProblemTitle(sample.label.replace(/^.*?[\u0020-\u007E]/, '').trim());
    setProblemDescription(sample.transcript);
    setAiCategory(sample.category);
    setFormDistrict(sample.district);
    setVillageName(sample.village);
    setAiPriority(sample.priority);
    setAiSummary(sample.summary);
    if (sample.affected > 2000) setAffectedRange('2000+');
    else if (sample.affected > 500) setAffectedRange('500-2000');
    else setAffectedRange('50-500');

    runAIEntityExtraction(sample.transcript);
  };

  const handleGpsDetect = () => {
    if ('geolocation' in navigator) {
      setIsDetectingGps(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = parseFloat(pos.coords.latitude.toFixed(4));
          const lng = parseFloat(pos.coords.longitude.toFixed(4));
          setCoordinates({ lat, lng });
          setGpsDetected(true);
          setIsDetectingGps(false);
          if (!villageName) {
            setVillageName(`Location Tag (${lat}, ${lng})`);
          }
        },
        (err) => {
          console.warn('Geolocation unavailable:', err);
          setCoordinates({ lat: 23.3441, lng: 85.3096 });
          setGpsDetected(true);
          setIsDetectingGps(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setCoordinates({ lat: 23.3441, lng: 85.3096 });
      setGpsDetected(true);
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    setIsUploadingPhotos(true);
    try {
      for (const file of imageFiles) {
        if (file.size > 5 * 1024 * 1024) {
          alert(`File ${file.name} exceeds 5MB limit.`);
          continue;
        }
        await new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onload = async (e) => {
            if (e.target?.result) {
              const base64Data = e.target.result as string;
              try {
                const uploadRes = await ApiClient.uploadMedia(base64Data, 'evidence', 'evidence');
                setUploadedPhotos((prev) => [...prev, uploadRes.url]);
              } catch (uploadErr) {
                console.warn('Cloud storage upload failed, keeping base64 fallback:', uploadErr);
                setUploadedPhotos((prev) => [...prev, base64Data]);
              }
            }
            resolve();
          };
          reader.readAsDataURL(file);
        });
      }
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const calculateImpactScore = () => {
    let popScore = 15;
    if (affectedRange === '2000+') popScore = 25;
    else if (affectedRange === '500-2000') popScore = 22;
    else if (affectedRange === '50-500') popScore = 18;

    let urgScore = aiPriority === 'Critical' ? 25 : aiPriority === 'High' ? 22 : 18;
    let durScore = problemDuration === 'Years' ? 24 : problemDuration === 'Months' ? 21 : 16;
    let feasScore = 22;

    return Math.min(99, popScore + urgScore + durScore + feasScore - 10);
  };

  const handleSubmit = async () => {
    if (!currentUser) {
      triggerChallengeSubmission();
      return;
    }

    // 1. Strict Problem Completeness & Verification Guard: If problem statement is not verified, no problem is submitted
    const validity = validateProblemCompleteness(problemDescription, problemTitle);
    if (!validity.isValid) {
      alert(validity.reason || 'Problem statement is not verified. An unverified problem cannot be submitted to the State Innovation Registry.');
      setCurrentStep(1); // Keep the user in the correction step
      setIsSubmitting(false);
      return;
    }

    const cleanTitle = (problemTitle || '').trim();
    if (
      cleanTitle.toLowerCase().includes('incomplete problem report') ||
      cleanTitle.toLowerCase().includes('invalid input submission') ||
      cleanTitle.toLowerCase() === 'hello' ||
      cleanTitle.toLowerCase() === 'test'
    ) {
      alert('Please provide a meaningful challenge title before submitting to the State Innovation Registry.');
      setCurrentStep(2);
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    const districtCode = selectedDistrict.slice(0, 3).toUpperCase();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newId = `JH-${districtCode}-2026-${randomNum}`;

    const impactScore = calculateImpactScore();

    let matchedUniv = '';
    let matchedDept = '';
    let matchReason = '';

    if (aiCategory === 'Roads & Transport') {
      matchedUniv = 'BIT Mesra & NIT Jamshedpur';
      matchedDept = 'Dept of Civil & Environmental Engineering';
      matchReason = 'AI computer-vision road distress mapping and low-cost permeable composites.';
    } else if (aiCategory === 'Water & Sanitation') {
      matchedUniv = 'IIT (ISM) Dhanbad & BIT Mesra';
      matchedDept = 'Centre for Water Resource Management';
      matchReason = 'Regional hydrology, water quality testing, and low-cost membrane filtration.';
    } else if (aiCategory === 'Healthcare') {
      matchedUniv = 'AIIMS Deoghar & BIT Mesra';
      matchedDept = 'Dept of Community Medicine & Biomedical Engineering';
      matchReason = 'Rural clinic point-of-care digital diagnostics and telemetry.';
    } else if (aiCategory === 'Energy') {
      matchedUniv = 'NIT Jamshedpur & BIT Sindri';
      matchedDept = 'Dept of Electrical & Renewable Energy Engineering';
      matchReason = 'Decentralized solar microgrid telemetry and smart transformer monitors.';
    } else if (aiCategory === 'Environment') {
      matchedUniv = 'IIT (ISM) Dhanbad';
      matchedDept = 'Centre of Mining Environment & Environmental Science';
      matchReason = 'Particulate matter filtration and environmental remediation.';
    } else if (aiCategory === 'Agriculture') {
      matchedUniv = 'Birsa Agricultural University (BAU) & BIT Mesra';
      matchedDept = 'Faculty of Agriculture & Agro-Informatics Lab';
      matchReason = 'Soil moisture telemetry and localized crop disease diagnosis.';
    } else if (aiCategory === 'Vernacular & Multilingual AI Tutoring') {
      matchedUniv = 'Sido Kanhu Murmu University (SKMU) & BIT Mesra';
      matchedDept = 'Tribal Language Computing & NLP Lab';
      matchReason = 'Ol Chiki and Santhali acoustic models and phonetic textbook synchronizers.';
    } else if (aiCategory === 'STEM, Robotics & Virtual Science Labs') {
      matchedUniv = 'IIT (ISM) Dhanbad';
      matchedDept = 'Centre for Innovation & STEM Tinkering';
      matchReason = 'Portable Lab-in-a-Box micro-apparatus and 3D simulation engines.';
    } else if (aiCategory === 'Dropout Prevention & Student Retention') {
      matchedUniv = 'NIT Jamshedpur';
      matchedDept = 'Dept of Computer Science & Social Computing';
      matchReason = 'Edge-AI attendance telemetry and multilingual parent advisory bots.';
    } else if (aiCategory === 'Special Needs & Inclusive Education') {
      matchedUniv = 'Vinoba Bhave University & BIT Mesra';
      matchedDept = 'Robotics & Assistive Technology Lab';
      matchReason = 'Low-cost 3D printed refreshable Braille pads and OCR converters.';
    } else if (aiCategory === 'Vocational & Skill-Based Training (NEP 2020)') {
      matchedUniv = 'BIT Sindri & Bokaro Polytechnic';
      matchedDept = 'Industrial Automation & EV Lab';
      matchReason = 'Modular electric vehicle diagnostics testbenches and PLC trainers.';
    } else if (aiCategory === 'Other') {
      matchedUniv = '';
      matchedDept = '';
      matchReason = '';
    } else {
      matchedUniv = 'BIT Mesra, Ranchi';
      matchedDept = 'Dept of Civil & Environmental Engineering';
      matchReason = 'Societal challenge R&D and multidisciplinary engineering solutions.';
    }

    const matchedOrgsToUse = (aiMatchedOrgs.length > 0 && aiMatchedOrgs[0]?.name)
      ? aiMatchedOrgs.map((org) => ({
          universityName: org.name,
          matchScore: org.matchScore || 94,
          department: org.department || matchedDept,
          reason: org.reason || matchReason,
          status: 'Matched' as const,
        }))
      : matchedUniv ? [
          {
            universityName: matchedUniv,
            matchScore: 94,
            department: matchedDept,
            reason: matchReason,
            status: 'Matched' as const,
          },
        ] : [];

    // Strict Policy (Section 4 & 5): University participation is strictly opt-in. A university or college MUST NOT be automatically attached upon citizen complaint intake.
    const finalAssignedUniv = '';

    const cleanVillage = villageName && villageName.trim() && villageName.trim() !== 'Not provided' ? villageName.trim() : 'Not provided';
    const cleanDistrict = selectedDistrict && selectedDistrict !== 'Not provided' ? selectedDistrict : 'Not provided';
    const cleanLocation = `${cleanVillage !== 'Not provided' ? cleanVillage + ', ' : ''}${cleanDistrict !== 'Not provided' ? cleanDistrict : 'Jharkhand'}`;

    const newProblem: Problem = {
      id: newId,
      title: cleanTitle || aiTitle.trim() || problemDescription.slice(0, 60) + '...',
      description: problemDescription,
      category: aiCategory,
      district: cleanDistrict,
      village: cleanVillage,
      pincode: '834001',
      coordinates,
      reportedAt: new Date().toISOString().split('T')[0],
      reportedBy: currentUser
        ? currentUser.role === 'citizen'
          ? 'Community Member'
          : `${currentUser.name} (${currentUser.role})`
        : 'Community Member',
      status: 'Submitted',
      priority: aiPriority,
      supporters: 1,
      isSupportedByMe: true,
      affectedPopulation: affectedRange === '2000+' ? 3500 : affectedRange === '500-2000' ? 1200 : 300,
      affectedVillagesCount: 1,
      impactScore,
      impactBreakdown: {
        population: affectedRange === '2000+' ? 25 : 20,
        urgency: aiPriority === 'Critical' ? 25 : 21,
        feasibility: 22,
        severity: 22,
      },
      evidencePhotos: uploadedPhotos,
      aiAnalysis: {
        summary: aiSummary || `Community issue: ${problemDescription.slice(0, 120)}`,
        rootCauses: aiRootCauses.length > 0 ? aiRootCauses : [
          { cause: 'Infrastructure obsolescence & drainage erosion', probability: 0.89 },
        ],
        similarProblemsCount: 0,
        similarProblemIds: [],
        suggestedSolutionAreas: aiSuggestedSolutions.length > 0 ? aiSuggestedSolutions : [
          'Drainage improvement & storm culvert installation',
          'Road surface stabilization',
        ],
        recommendedDepartments: aiRequiredExpertise.length > 0 ? aiRequiredExpertise : (matchedDept ? [matchedDept] : []),
      },
      solutionMatches: [],
      timelineUpdates: [
        {
          stage: 'Submitted',
          date: new Date().toISOString().split('T')[0],
          actor: currentUser ? `${currentUser.name} (Citizen)` : 'Citizen (You)',
          notes: `Challenge registered: Government department dispatched for physical resolution (${aiAuthorityExpectedResolution}). Eligible for voluntary academic R&D opt-in.`,
        },
      ],
      originalComplaintText: problemDescription,
      citizenId: currentUser?.id || `citizen-${Date.now()}`,
      createdTimestamp: new Date().toISOString(),
      location: cleanLocation,
      attachments: uploadedPhotos,
      aiCategory,
      aiSubcategory: aiSubcategory || 'Societal Innovation Challenge',
      severity: aiPriority,
      relevantDomain: aiRelevantDomain || 'Civil Infrastructure & Societal Systems',
      requiredExpertise: aiRequiredExpertise.length > 0 ? aiRequiredExpertise : (matchedDept ? [matchedDept] : []),
      assignedUniversity: undefined,
      assignedTeam: '',
      assignedIndustryPartner: '',
      progress: 0,
      resolutionInfo: '',
      isPhysicalCivicIssue: aiIsPhysicalCivicIssue,
      assignedAuthority: aiAssignedAuthority,
      authorityDepartment: aiAuthorityDepartment,
      authorityActionRequired: aiAuthorityActionRequired,
      authorityStatus: 'Assigned',
      authorityExpectedResolution: aiAuthorityExpectedResolution,
      authorityVerificationEvidence: [],
      isRdSolutionUseful: Boolean(aiIsRdSolutionUseful),
      suggestedTechnologySolutions: aiSuggestedTechSolutions.length > 0 ? aiSuggestedTechSolutions : [
        'AI computer-vision damage detection & geospatial telemetry',
        'Predictive maintenance IoT sensors',
      ],
      rdStatus: 'Pending Match',
      prototypeResearchOutput: '',
      departmentId: aiDepartmentId || 'PWD',
      assignedDepartment: aiDepartmentName || aiAuthorityDepartment || 'Public Works Department (PWD)',
      zoneId: aiZoneId || (selectedDistrict !== 'Not provided' ? selectedDistrict : 'NOIDA'),
      areaId: aiAreaId || (cleanVillage !== 'Not provided' ? cleanVillage : 'SECTOR_62'),
      aiConfidence: aiConfidence,
      multiIssue: aiMultiIssue,
      multiIssueDetails: aiMultiIssue ? aiSecondaryTasks : undefined,
      secondaryTasks: aiSecondaryTasks,
    };

    const finalizeProblemSubmission = async (prob: Problem) => {
      const created = await addProblem(prob);
      setGeneratedProblemId(created?.id || prob.id);
      setSubmittedAssignment({
        departmentName: created?.assignedDepartment || prob.assignedDepartment || aiDepartmentName || 'Public Works Department (PWD)',
        areaId: created?.areaId || prob.areaId || villageName || 'Sector 62',
        assignedEmployeeName: (created as any)?.assignedEmployeeName,
        assignmentStatus: (created as any)?.assignmentStatus || ((created?.status as any) === 'Pending Assignment' ? 'PENDING_ASSIGNMENT' : 'ASSIGNED'),
        complaintId: created?.id || prob.id,
        tasks: (created as any)?.tasks,
      });
      setCurrentStep(7); // Show tracking/status
      setIsSubmitting(false);
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
      });
    };

    // Duplicate Check
    try {
      const dupCheck = await checkDuplicate({
        title: newProblem.title,
        description: newProblem.description,
        category: newProblem.category,
        subcategory: newProblem.aiSubcategory,
        district: newProblem.district,
        village: newProblem.village,
      });

      if (dupCheck.hasDuplicate && dupCheck.topMatch) {
        setIsSubmitting(false);
        setPendingProblem(newProblem);
        setDuplicateModalData({
          existingId: dupCheck.topMatch.id,
          similarityPercentage: dupCheck.topMatch.similarityPercentage,
          title: dupCheck.topMatch.title,
          description: dupCheck.topMatch.description,
          location: dupCheck.topMatch.location,
          status: dupCheck.topMatch.status,
        });
        setIsDuplicateModalOpen(true);
        return;
      }
    } catch (err) {
      console.warn('Duplicate check skipped on error', err);
    }

    finalizeProblemSubmission(newProblem);
  };

  const handleSupportExisting = async (existingId: string) => {
    setIsDuplicateModalOpen(false);
    await supportProblem(existingId);
    openProblemDetail(existingId);
  };

  const handleForceSubmitNew = async () => {
    if (!pendingProblem) return;
    setIsDuplicateModalOpen(false);
    setIsSubmitting(true);
    await addProblem(pendingProblem);
    setGeneratedProblemId(pendingProblem.id);
    setCurrentStep(7);
    setIsSubmitting(false);
    setPendingProblem(null);
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.6 },
    });
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="w-12 h-12 bg-emerald-100 text-[#006837] rounded-xl flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          {language === 'hi' ? 'चुनौती साझा करने के लिए लॉगिन करें' : language === 'hinglish' ? 'Challenge share karne ke liye login karein' : 'Sign in to Share a Challenge'}
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          {language === 'hi'
            ? 'नागरिक सत्यापन और जवाबदेह कार्रवाई सुनिश्चित करने के लिए प्रमाणीकरण आवश्यक है।'
            : language === 'hinglish'
            ? 'Citizen verification aur accountable tracking ke liye authentication zaroori hai.'
            : 'Authentication is required to ensure authentic citizen tracking, accountable resolution, and spam prevention.'}
        </p>
        <button
          type="button"
          onClick={() => triggerChallengeSubmission()}
          className="min-h-[44px] px-6 py-2.5 bg-[#006837] hover:bg-[#00522c] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center space-x-1.5"
        >
          <span>{t.signIn}</span>
        </button>
      </div>
    );
  }

  const isJharkhandCitizen =
    currentUser &&
    (currentUser.role === 'citizen' || currentUser.role === 'government') &&
    (!currentUser.state || currentUser.state.toLowerCase() === 'jharkhand');

  if (!isJharkhandCitizen) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-6 sm:p-8 bg-white rounded-3xl border border-amber-200 shadow-lg text-center space-y-5 animate-in fade-in duration-200">
        <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto text-2xl">
          📍
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">
          Jharkhand Citizen Verification
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
          {t.jharkhandResidentOnlyNotice}
        </p>

        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-2xl border border-blue-200 text-xs text-blue-900 text-left space-y-1">
          <span className="font-bold flex items-center gap-1.5 text-indigo-950">
            <span>💡</span>
            <span>All-India Student & Academic Innovation Track</span>
          </span>
          <p className="text-slate-600 leading-relaxed">
            {t.allIndiaStudentNotice}
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView('student')}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <span>💡</span>
            <span>{t.exploreOpenChallenges}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            {t.backToFeed}
          </button>
        </div>
      </div>
    );
  }

  const stepTitles = [
    language === 'hi' ? 'समस्या बताएं' : 'Problem',
    language === 'hi' ? 'विवरण' : 'Details',
    language === 'hi' ? 'स्थान' : 'Location',
    language === 'hi' ? 'साक्ष्य / फोटो' : 'Evidence',
    language === 'hi' ? 'AI रूटिंग' : 'AI Routing',
    language === 'hi' ? 'समीक्षा' : 'Review',
    language === 'hi' ? 'ट्रैकिंग' : 'Tracking',
  ];

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 font-sans">
      {/* Top Header & Progress Stepper */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-2xs mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 sm:pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {language === 'hi' ? 'नागरिक समस्या रिपोर्टिंग' : 'Jharkhand Civic Reporting'}
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 mt-1">
              {t.mainSubmissionHeading}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {t.mainSubmissionSubtext}
            </p>
          </div>

          <div className="flex items-center space-x-2 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-mono shrink-0 shadow-2xs self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{timerSeconds}s</span>
          </div>
        </div>

        {/* Mobile Stepper: Compact Progress Bar */}
        <div className="sm:hidden mt-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span className="text-emerald-800">
              Step {currentStep} of 7: <span className="text-slate-900 font-extrabold">{stepTitles[currentStep - 1]}</span>
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {Math.round((currentStep / 7) * 100)}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${(currentStep / 7) * 100}%` }}
            />
          </div>
        </div>

        {/* Desktop 7-Step Horizontal Pill Stepper */}
        <div className="hidden sm:block mt-5">
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold">
            {stepTitles.map((label, idx) => {
              const stepNum = idx + 1;
              const isActive = currentStep === stepNum;
              const isPast = currentStep > stepNum;
              return (
                <div
                  key={stepNum}
                  onClick={() => {
                    if (!isProblemValid && stepNum > 1 && !generatedProblemId) {
                      alert(problemValidity.reason || 'Problem statement is not verified. Please complete and verify your problem description first.');
                      return;
                    }
                    if (isPast || generatedProblemId) setCurrentStep(stepNum);
                  }}
                  className={`py-2 px-1 rounded-xl border transition select-none ${
                    isActive
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-2xs'
                      : isPast
                      ? 'bg-slate-100 border-slate-300 text-slate-700 cursor-pointer'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-center space-x-1">
                    {isPast ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <span
                        className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-300 text-slate-700'
                        }`}
                      >
                        {stepNum}
                      </span>
                    )}
                    <span className="truncate text-[11px]">{label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* STEP BODY CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-8 shadow-2xs">
        {/* STEP 1: PROBLEM FIRST — "What's the problem?" */}
        {currentStep === 1 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <span>Step 1:</span>
                  <span className="text-emerald-800">
                    {language === 'hi' ? 'आपकी क्या समस्या है?' : "What's the problem?"}
                  </span>
                </h2>
                <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  {language === 'hi' ? 'प्राकृतिक भाषा इनपुट' : 'Natural Language Input'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {language === 'hi'
                  ? 'अपनी समस्या को अपनी भाषा में बताएं। जेमिनी AI स्वतः श्रेणी, गंभीरता और जिम्मेदार विभाग का चयन करेगा।'
                  : 'Report your community problem in your own words. Gemini AI will automatically determine the category, severity, and statutory authority.'}
              </p>
            </div>

            {/* Step 1 Interactive Voice & Text Problem Input with AI Auto-Categorization */}
            <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-50 border border-emerald-200/90 shadow-2xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {language === 'hi'
                        ? 'समस्या बताएं (बोलें या लिखें):'
                        : language === 'hinglish'
                        ? 'Apni samasya batayein (Bolein ya Likhein):'
                        : 'Describe what happened (Speak or Type):'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {language === 'hi'
                        ? 'सड़क, पानी, बिजली, स्कूल, स्वास्थ्य या कोई भी समस्या — सरल शब्दों में बताएं'
                        : 'Roads, water, electricity, school, health, or any local issue — no technical knowledge required'}
                    </p>
                  </div>
                </div>

                {/* Voice Microphone Button */}
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs transition flex items-center space-x-2 shadow-xs cursor-pointer touch-manipulation active:scale-95 shrink-0 ${
                    isListening
                      ? 'bg-red-600 text-white animate-pulse ring-4 ring-red-200'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  }`}
                  title={t.speakYourProblem}
                  aria-label={t.speakYourProblem}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{isListening ? (language === 'hi' ? 'सुन रहे हैं...' : 'Listening...') : (language === 'hi' ? 'माइक (बोलें)' : 'Voice Input')}</span>
                </button>
              </div>

              {/* Problem Input Textarea */}
              <div className="space-y-2.5">
                <textarea
                  rows={4}
                  value={problemDescription}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProblemDescription(val);
                    if (val.length >= 20) {
                      runAIEntityExtraction(val);
                    } else {
                      setAiMatchedOrgs([]);
                      setAiIsRdSolutionUseful(false);
                    }
                  }}
                  placeholder={
                    language === 'hi'
                      ? 'उदा. हमारे गांव में सड़क बहुत खराब है / स्कूल में पीने का पानी नहीं है / बिजली बार-बार जाती है / स्कूल में कंप्यूटर नहीं हैं...'
                      : language === 'hinglish'
                      ? 'e.g. Hamare village me road bahut kharab hai / School me drinking water nahi hai / Bijli baar-baar jaati hai / School me computers nahi hain...'
                      : 'e.g. In our village the main approach road is broken and gets waterlogged / Government school lacks clean drinking water / Frequent 8-hour power cuts...'
                  }
                  className="w-full p-3.5 rounded-xl border border-emerald-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 text-slate-900 text-xs sm:text-sm leading-relaxed bg-white shadow-2xs placeholder:text-slate-400"
                />

                {/* Real Problem Samples Chips */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none max-w-full">
                    <span className="text-[10px] font-bold text-slate-500 uppercase shrink-0">
                      {language === 'hi' ? 'आम समस्याएं:' : 'Quick samples:'}
                    </span>
                    {COMMON_PROBLEM_TEMPLATES.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => loadProblemTemplate(sample)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-slate-700 transition cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>

                  {/* Direct Evidence & Location Quick Triggers */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGpsDetect}
                        disabled={isDetectingGps}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-800 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{isDetectingGps ? 'Locating...' : gpsDetected ? `✓ GPS: ${selectedDistrict}` : 'Use My Location'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-800 text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <Camera className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{uploadedPhotos.length > 0 ? `✓ ${uploadedPhotos.length} Photo(s)` : 'Add Photo'}</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFilesSelected(e.target.files)}
                      />
                    </div>

                    {problemDescription.trim().length >= 20 && isProblemValid && (
                      <button
                        type="button"
                        onClick={() => runAIEntityExtraction(problemDescription)}
                        className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 flex items-center space-x-1 cursor-pointer min-h-[36px]"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{isAiAnalyzing ? 'Analyzing with Gemini AI...' : 'Re-run AI Analysis'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* If problem text is entered but incomplete/invalid, display clear Incomplete Warning Card */}
              {problemDescription.trim().length > 0 && !isProblemValid && (
                <div className="p-4 rounded-xl bg-amber-50/95 border-2 border-amber-300 text-amber-900 space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center space-x-2 font-bold text-xs sm:text-sm text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Problem Statement Not Verified — Submission Blocked</span>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {problemValidity.reason || 'Please provide a clear and meaningful description of the civic problem (at least 20 characters describing what happened, location, or who is affected) to verify the problem statement.'}
                  </p>
                  <div className="text-[11px] text-amber-800 font-semibold bg-amber-100/70 p-2 rounded-lg border border-amber-200">
                    🚫 <strong>No Submission Allowed:</strong> If the problem statement is not verified, it cannot be submitted to the State Innovation Registry, and no University & R&D match will be assigned.
                  </div>
                </div>
              )}

              {/* Automatic Gemini AI Classification Breakdown Card (Matching User UX Specification) */}
              {problemDescription.trim().length >= 20 && isProblemValid && (
                <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-emerald-500 shadow-md space-y-4 animate-in fade-in duration-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                          AI Complaint Diagnosis
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">
                          {aiCategory} • <span className="text-emerald-700">{aiSubcategory}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 ${
                        aiConfidence >= 0.90
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : aiConfidence >= 0.70
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>AI Confidence: {Math.round(aiConfidence * 100)}%</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => setShowManualCategoryPicker(!showManualCategoryPicker)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                      >
                        {showManualCategoryPicker ? '▲ Close Picker' : '⚙️ Change'}
                      </button>
                    </div>
                  </div>

                  {/* Classification Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Responsible Department
                      </span>
                      <span className="font-extrabold text-slate-900 text-sm mt-0.5 block truncate" title={aiDepartmentName}>
                        {aiDepartmentName}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded mt-1 inline-block">
                        Code: {aiDepartmentId}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Location / Jurisdiction
                      </span>
                      <span className="font-extrabold text-slate-900 text-sm mt-0.5 block truncate">
                        {aiAreaId || villageName || selectedDistrict || 'Sector 62'}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        Zone: {aiZoneId || selectedDistrict || 'NOIDA'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Recommended Priority
                      </span>
                      <span className="font-extrabold text-slate-900 text-sm mt-0.5 block">
                        {aiPriority}
                      </span>
                      <span className={`text-[10px] font-black text-white px-2 py-0.5 rounded mt-1 inline-block ${
                        aiPriority === 'Critical' ? 'bg-red-600' : aiPriority === 'High' ? 'bg-amber-600' : 'bg-blue-600'
                      }`}>
                        SLA: 24 - 48h
                      </span>
                    </div>
                  </div>

                  {/* Multi-Issue Warning / Notice Banner */}
                  {aiMultiIssue && aiSecondaryTasks.length > 0 && (
                    <div className="p-3 bg-purple-50/80 border border-purple-200 rounded-xl space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                        <span>⚡</span>
                        <span>Multi-Issue Problem Detected (Multi-Department Routing)</span>
                      </div>
                      <p className="text-[11px] text-purple-800">
                        This complaint involves multiple municipal aspects. Primary case will be routed to <strong>{aiDepartmentName}</strong>, and automated sub-tasks will be created for:
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {aiSecondaryTasks.map((task, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded-md bg-white border border-purple-300 text-[10px] font-bold text-purple-900">
                            {task.departmentId || task.departmentName}: {task.subcategory || task.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI CONFIDENCE SAFETY INTERACTION (Spec Section 11) */}
                  {aiConfidence >= 0.90 ? (
                    <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-950 text-xs flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <span className="font-bold">High Precision AI Diagnosis ({Math.round(aiConfidence * 100)}%)</span>
                          <p className="text-[11px] text-emerald-800 mt-0.5">High confidence classification. Please confirm details below.</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 font-bold text-[10px] rounded uppercase">Verified</span>
                    </div>
                  ) : aiConfidence >= 0.70 ? (
                    <div className="p-3.5 bg-blue-50 border border-blue-300 rounded-xl text-blue-950 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-bold">AI Diagnosis Verification ({Math.round(aiConfidence * 100)}%)</span>
                        </div>
                        <span className="text-[10px] font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded">Please Verify</span>
                      </div>
                      <p className="text-[11px] text-blue-800">
                        Please verify: Is <strong>{aiCategory} ({aiSubcategory})</strong> under <strong>{aiDepartmentName}</strong> accurate for your complaint?
                      </p>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setAiConfidence(0.95)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] rounded-lg transition cursor-pointer"
                        >
                          ✓ Yes, Classification is Correct
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowManualCategoryPicker(true)}
                          className="px-3 py-1 bg-white hover:bg-blue-100 border border-blue-300 text-blue-800 font-semibold text-[11px] rounded-lg transition cursor-pointer"
                        >
                          ⚙️ Modify Category / Dept
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-amber-950 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span className="font-bold">AI Clarification Needed ({Math.round(aiConfidence * 100)}%)</span>
                        </div>
                        <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">Uncertain</span>
                      </div>
                      <p className="text-[11px] text-amber-800">
                        AI needs clarification before dispatch: What is the primary problem you are reporting?
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAiCategory('Roads & Transport');
                            setAiSubcategory('Road Damage / Pothole');
                            setAiDepartmentId('PWD');
                            setAiDepartmentName('Public Works Department (PWD)');
                            setAiConfidence(0.92);
                          }}
                          className="p-2 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-[11px] font-bold text-left transition cursor-pointer"
                        >
                          🛣️ Damaged Road / Pothole
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAiCategory('Water & Sanitation');
                            setAiSubcategory('Drainage / Waterlogging');
                            setAiDepartmentId('DRAINAGE_SEWERAGE');
                            setAiDepartmentName('Drainage & Sewerage Department');
                            setAiConfidence(0.92);
                          }}
                          className="p-2 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-[11px] font-bold text-left transition cursor-pointer"
                        >
                          🌊 Waterlogging / Drainage
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAiCategory('Energy');
                            setAiSubcategory('Street Light Failure');
                            setAiDepartmentId('ELECTRICAL_STREET_LIGHTING');
                            setAiDepartmentName('Electrical & Street Lighting');
                            setAiConfidence(0.92);
                          }}
                          className="p-2 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-[11px] font-bold text-left transition cursor-pointer"
                        >
                          💡 Street Light / Electrical
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick Confirm & Submit Actions matching Spec */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowManualCategoryPicker(!showManualCategoryPicker)}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      [ ⚙️ Change Classification ]
                    </button>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleSubmit}
                        className="w-full sm:w-auto min-h-[42px] px-6 py-2 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white font-extrabold text-xs shadow-md transition flex items-center justify-center space-x-1.5 cursor-pointer active:scale-98"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>[ Confirm & Submit ]</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Collapsible Manual Category Picker (Only if User/Admin wants to override) */}
            {showManualCategoryPicker && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Manual Category Override (Optional):
                  </h4>
                  <span className="text-[10px] text-slate-500">
                    Tap any card to override Gemini AI classification
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CIVIC_CATEGORIES.map((item) => {
                    const isSelected = aiCategory === item.category;
                    const IconComp = item.icon;
                    return (
                      <button
                        key={item.category}
                        type="button"
                        onClick={() => {
                          setAiCategory(item.category);
                        }}
                        className={`min-h-[50px] p-2.5 rounded-xl border text-left transition flex items-start space-x-2.5 cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'bg-white border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg shrink-0 ${isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {item.category}
                            </div>
                            {isSelected && (
                              <span className="inline-flex items-center space-x-1 px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-600 text-white shrink-0">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                <span>Selected</span>
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              {!isProblemValid && problemDescription.trim().length > 0 && (
                <span className="text-xs text-amber-700 font-medium flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{problemValidity.reason || 'Complete problem statement before proceeding'}</span>
                </span>
              )}
              <button
                type="button"
                disabled={!isProblemValid}
                onClick={() => {
                  if (!isProblemValid) {
                    alert(problemValidity.reason || 'Please provide a complete problem statement before proceeding.');
                    return;
                  }
                  runAIEntityExtraction(problemDescription);
                  setCurrentStep(2);
                }}
                className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white font-bold text-sm transition flex items-center justify-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-md active:scale-98 ml-auto"
              >
                <span>{language === 'hi' ? 'अगला: विवरण व स्थान' : 'Next: Details & Location'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Add Title & Description */}
        {currentStep === 2 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-xl font-bold text-slate-900">
                  Step 2: {t.step2Details}
                </h2>
                <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded">
                  {t.multilingualInputHelp}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {t.step1Sub}
              </p>
            </div>

            {/* Voice-First Interactive Box */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition shadow-md shrink-0 cursor-pointer ${
                      isListening
                        ? 'bg-red-600 text-white animate-pulse ring-4 ring-red-200'
                        : 'bg-amber-600 hover:bg-amber-700 text-white'
                    }`}
                    title={t.speakYourProblem}
                  >
                    {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                      <span>🎙 {isListening ? t.listeningNow : t.speakYourProblem}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {isListening ? t.micHelperActive : t.micHelperIdle}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Title Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {t.problemTitleLabel}:
              </label>
              <input
                type="text"
                value={problemTitle}
                onChange={(e) => setProblemTitle(e.target.value)}
                placeholder="e.g. Waterlogged approach road to Government Primary School"
                className="w-full p-3 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 bg-white"
              />
            </div>

            {/* Description Textarea */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                {language === 'hi' ? 'समस्या का विस्तृत विवरण:' : language === 'hinglish' ? 'Problem ka detailed description:' : 'Problem Description:'}
              </label>
              <textarea
                rows={4}
                value={problemDescription}
                onChange={(e) => {
                  setProblemDescription(e.target.value);
                  if (e.target.value.length > 20) {
                    runAIEntityExtraction(e.target.value);
                  }
                }}
                placeholder={t.problemPlaceholder}
                className="w-full p-3 sm:p-4 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 text-slate-900 text-sm leading-relaxed"
              />
            </div>

            {/* Quick Templates */}
            <div>
              <span className="text-[11px] font-bold text-slate-600 block uppercase mb-1.5">
                {t.quickTemplatesLabel}:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_PROBLEM_TEMPLATES.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => loadProblemTemplate(sample)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backBtn}</span>
              </button>

              {!isProblemValid && (
                <span className="text-xs text-amber-700 font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Problem statement is incomplete</span>
                </span>
              )}

              <button
                type="button"
                disabled={!isProblemValid}
                onClick={() => {
                  if (!isProblemValid) {
                    alert(problemValidity.reason || 'Problem statement must be completed before continuing.');
                    return;
                  }
                  runAIEntityExtraction(problemDescription);
                  setCurrentStep(3);
                }}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs active:scale-98 ml-auto sm:ml-0"
              >
                <span>{t.nextBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Select Jharkhand District & Location */}
        {currentStep === 3 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                Step 3: {t.step3Location}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {t.step2Sub}
              </p>
            </div>

            {/* GPS Auto-Detect Button */}
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    {language === 'hi' ? 'स्थान स्वतः पहचानें (GPS)' : 'Auto-Detect Location (GPS)'}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {gpsDetected
                      ? `📍 Location locked: ${coordinates.lat.toFixed(4)}° N, ${coordinates.lng.toFixed(4)}° E`
                      : (isDetectingGps ? 'Querying GPS sensor...' : 'One tap geotags your exact civic complaint')}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGpsDetect}
                disabled={isDetectingGps}
                className="min-h-[40px] w-full sm:w-auto px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-2xs cursor-pointer"
              >
                {isDetectingGps ? 'Locating...' : (gpsDetected ? (language === 'hi' ? 'पुनः पहचानें' : 'Re-detect GPS') : (language === 'hi' ? 'GPS पहचानें' : 'Detect GPS'))}
              </button>
            </div>

            {/* District & Village Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {t.districtLabel} (Jharkhand):
                </label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setFormDistrict(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
                >
                  {JHARKHAND_DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} {language === 'hi' ? `(${d.hindiName})` : ''} — {d.zone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  {language === 'hi' ? 'गाँव, वार्ड अथवा स्थल:' : language === 'hinglish' ? 'Village, Ward ya Landmark:' : 'Village, Ward, or Landmark:'}
                </label>
                <input
                  type="text"
                  value={villageName}
                  onChange={(e) => setVillageName(e.target.value)}
                  placeholder="e.g. Ormanjhi Block, Ward 4"
                  className="w-full p-3 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
                />
              </div>
            </div>

            {/* Geotag Indicator */}
            <div className="p-3 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between">
              <span className="font-bold flex items-center space-x-1.5 text-emerald-400">
                <MapPin className="w-4 h-4 shrink-0" />
                <span className="truncate">{villageName || selectedDistrict}, Jharkhand</span>
              </span>
              <span className="text-slate-400 font-mono text-[11px] shrink-0">
                {coordinates.lat.toFixed(4)}° N, {coordinates.lng.toFixed(4)}° E
              </span>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backBtn}</span>
              </button>

              <button
                type="button"
                disabled={!isProblemValid}
                onClick={() => {
                  if (!isProblemValid) {
                    alert(problemValidity.reason || 'Problem statement must be verified before proceeding.');
                    setCurrentStep(1);
                    return;
                  }
                  setCurrentStep(4);
                }}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs active:scale-98"
              >
                <span>{t.nextBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Upload Photo If Applicable */}
        {currentStep === 4 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-slate-900">
                Step 4: {t.step4Evidence}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {t.step3Sub}
              </p>
            </div>

            {/* Upload Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilesSelected(e.dataTransfer.files);
              }}
              className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-emerald-50/20 transition cursor-pointer"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => handleFilesSelected(e.target.files)}
                accept="image/*"
                multiple
                className="hidden"
              />
              <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <div className="text-xs sm:text-sm font-bold text-slate-800">
                {isUploadingPhotos ? 'Uploading photo...' : (language === 'hi' ? 'फ़ोटो चुनने या कैमरा से खींचने के लिए क्लिक करें' : 'Click to browse photos or capture with camera')}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Supports JPG, PNG, WebP up to 5MB (Optional)
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowGeoCamera(true);
                  }}
                  className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition flex items-center space-x-2 cursor-pointer shadow-md"
                >
                  <Camera className="w-4 h-4" />
                  <span>{language === 'hi' ? '📍 भू-टैग कैमरा खोलें (GPS लॉक)' : '📍 Open Geo-Tagged Camera (GPS Lock)'}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                >
                  <UploadCloud className="w-4 h-4 text-slate-500" />
                  <span>{language === 'hi' ? 'गैलरी से चुनें' : 'Upload from Device'}</span>
                </button>
              </div>
            </div>

            {/* Previews */}
            {uploadedPhotos.length > 0 && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Uploaded Evidence ({uploadedPhotos.length}):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {uploadedPhotos.map((url, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 h-24 bg-slate-100">
                      <img src={url} alt="Evidence" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setUploadedPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backBtn}</span>
              </button>

              <div className="flex items-center space-x-2">
                {uploadedPhotos.length === 0 && (
                  <button
                    type="button"
                    disabled={!isProblemValid}
                    onClick={() => {
                      if (!isProblemValid) {
                        alert(problemValidity.reason || 'Problem statement must be verified before proceeding.');
                        setCurrentStep(1);
                        return;
                      }
                      setCurrentStep(5);
                    }}
                    className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 disabled:opacity-40 transition cursor-pointer"
                  >
                    {t.optionalSkip}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!isProblemValid}
                  onClick={() => {
                    if (!isProblemValid) {
                      alert(problemValidity.reason || 'Problem statement must be verified before proceeding.');
                      setCurrentStep(1);
                      return;
                    }
                    setCurrentStep(5);
                  }}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs active:scale-98"
                >
                  <span>{t.nextBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Review & Impact Assessment */}
        {currentStep === 5 && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base sm:text-xl font-bold text-slate-900">
                  Step 5: {t.step5Review}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {t.step5Sub}
              </p>
            </div>

            {/* Review Summary Card */}
            <div className="rounded-2xl bg-slate-900 text-white p-4 sm:p-6 shadow-md space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-xs border border-emerald-500/30">
                    {aiCategory}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-bold text-xs border border-amber-500/30">
                    {aiPriority} Priority
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-300">
                  {t.estimatedImpact}: <span className="text-emerald-400 font-black">{calculateImpactScore()}/100</span>
                </span>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-black text-white">
                  {problemTitle || aiTitle || 'Civic Challenge'}
                </h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed line-clamp-3">
                  {problemDescription}
                </p>
              </div>

              <div className="flex items-center text-xs text-slate-400 space-x-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{villageName ? `${villageName}, ` : ''}{selectedDistrict}, Jharkhand</span>
              </div>

              {/* Dual-Track Routing Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* Track 1: Ground Authority */}
                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs space-y-1">
                  <span className="text-amber-300 font-bold block flex items-center space-x-1">
                    <span>🏛️</span>
                    <span>{t.groundTrackHeader}</span>
                  </span>
                  <span className="text-white font-bold block">{aiAssignedAuthority}</span>
                  <span className="text-slate-300 text-[11px] block">{aiAuthorityActionRequired}</span>
                </div>

                {/* Track 2: University R&D */}
                {isProblemValid && aiMatchedOrgs.length > 0 && aiMatchedOrgs[0]?.name ? (
                  <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-500/30 text-xs space-y-1">
                    <span className="text-blue-300 font-bold block flex items-center space-x-1">
                      <span>🎓</span>
                      <span>{t.universityTrackHeader}</span>
                    </span>
                    <span className="text-white font-bold block">{aiMatchedOrgs[0].name}</span>
                    <span className="text-slate-300 text-[11px] block">{aiSuggestedTechSolutions[0] || 'Assigned for student & researcher solutions'}</span>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 text-xs space-y-1">
                    <span className="text-slate-400 font-bold block flex items-center space-x-1">
                      <span>🎓</span>
                      <span>{t.universityTrackHeader}</span>
                    </span>
                    <span className="text-slate-400 font-medium block">Direct Civic Authority Track</span>
                    <span className="text-slate-500 text-[11px] block">Field physical repair priority</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition flex items-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backBtn}</span>
              </button>

              <button
                type="button"
                disabled={!isProblemValid}
                onClick={() => {
                  if (!isProblemValid) {
                    alert(problemValidity.reason || 'Problem statement must be verified before proceeding to final submission.');
                    setCurrentStep(1);
                    return;
                  }
                  setCurrentStep(6);
                }}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs active:scale-98"
              >
                <span>{t.nextBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Final Submission */}
        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in duration-150 text-center max-w-lg mx-auto py-2">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                Step 6: {t.step6Submit}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {language === 'hi'
                  ? 'आपकी चुनौती को आधिकारिक राज्य नवाचार रजिस्ट्री में पंजीकृत किया जाएगा।'
                  : 'Your challenge will be registered in the official State Innovation Registry and assigned for dual-track action.'}
              </p>
            </div>

            {/* Problem Statement Verification Status Banner */}
            {!isProblemValid ? (
              <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 text-red-900 text-xs text-left space-y-2 animate-in fade-in">
                <div className="flex items-center space-x-2 font-bold text-sm text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Problem Statement Not Verified — Submission Blocked</span>
                </div>
                <p className="text-red-700 leading-relaxed">
                  {problemValidity.reason || 'The problem statement is unverified and incomplete. Unverified problem statements cannot be submitted to the State Innovation Registry.'}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs font-bold text-red-800 hover:text-red-950 underline cursor-pointer flex items-center gap-1"
                  >
                    <span>← Return to Step 1 to complete and verify your problem description</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs flex items-center justify-center space-x-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Problem Statement Verified: Ready for State Innovation Registry submission.</span>
              </div>
            )}

            {/* Confirmation Checkbox */}
            <div
              onClick={() => {
                if (isProblemValid) setConfirmedAccuracy(!confirmedAccuracy);
              }}
              className={`p-3.5 rounded-xl border text-left flex items-start space-x-3 select-none ${
                isProblemValid
                  ? 'border-slate-200 bg-slate-50 cursor-pointer'
                  : 'border-slate-200 bg-slate-100 opacity-60 cursor-not-allowed'
              }`}
            >
              <input
                type="checkbox"
                checked={confirmedAccuracy && isProblemValid}
                disabled={!isProblemValid}
                onChange={() => {}}
                className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 disabled:cursor-not-allowed"
              />
              <span className="text-xs text-slate-700 leading-relaxed font-medium">
                {t.confirmSubmissionAccuracy}
              </span>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(5)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
              >
                {t.backBtn}
              </button>

              <button
                type="button"
                disabled={isSubmitting || !confirmedAccuracy || !isProblemValid}
                onClick={handleSubmit}
                className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-sm shadow-md transition flex items-center justify-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-98"
              >
                {isSubmitting ? (
                  <span>{t.submittingChallenge}</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{isProblemValid ? t.submitToRegistry : 'Problem Statement Not Verified (Cannot Submit)'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 7: Tracking & Status (Success State matching Spec Section 22) */}
        {currentStep === 7 && generatedProblemId && (
          <div className="text-center py-4 sm:py-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-[#006837] rounded-full flex items-center justify-center mx-auto ring-8 ring-emerald-50">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-2">
                Complaint Submitted ✓
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {t.successHeading || 'Official Civic Complaint Registered'}
              </h2>
            </div>

            {/* Structured Complaint Details Card */}
            <div className="p-5 rounded-2xl bg-white border-2 border-emerald-300 max-w-md mx-auto shadow-sm text-left space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase">Complaint ID</span>
                <span className="font-mono font-black text-emerald-700 text-base">
                  {submittedAssignment?.complaintId || generatedProblemId}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 text-[11px] block">Problem / Category</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {aiCategory}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Specific Issue</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {aiSubcategory || problemTitle || 'Civic Issue'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Department</span>
                  <span className="font-bold text-slate-900">
                    {submittedAssignment?.departmentName || aiDepartmentName}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Area / Jurisdiction</span>
                  <span className="font-bold text-slate-900">
                    {submittedAssignment?.areaId || villageName || 'Sector 62'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Priority</span>
                  <span className={`inline-block px-2 py-0.5 rounded font-black text-[10px] ${
                    aiPriority === 'Critical' ? 'bg-red-100 text-red-800' : aiPriority === 'High' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {aiPriority || 'High'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Complaint Status</span>
                  <span className={`inline-block px-2 py-0.5 rounded font-black text-[10px] ${
                    submittedAssignment?.assignmentStatus === 'ASSIGNED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {submittedAssignment?.assignmentStatus === 'ASSIGNED' ? 'ASSIGNED' : 'PENDING_ASSIGNMENT'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Submitted Date</span>
                  <span className="font-bold text-slate-900">
                    {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[11px] block">Assigned Handler</span>
                  <span className="font-bold text-emerald-800 truncate block">
                    {submittedAssignment?.assignedEmployeeName
                      ? `${submittedAssignment.departmentName || aiDepartmentName || 'Department'} ${submittedAssignment.areaId || 'Jurisdiction'} Field Officer`
                      : 'Department Dispatch Queue'}
                  </span>
                </div>
              </div>

              {/* Multi-issue Tasks summary if secondary tasks created */}
              {submittedAssignment?.tasks && submittedAssignment.tasks.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-600 block mb-1">
                    Multi-Department Sub-Tasks Created:
                  </span>
                  <div className="space-y-1">
                    {submittedAssignment.tasks.map((task: any, idx: number) => (
                      <div key={idx} className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[10px] flex items-center justify-between">
                        <span className="font-semibold text-slate-800">
                          {task.departmentId}: {task.title}
                        </span>
                        <span className="text-emerald-700 font-bold">
                          {task.status || 'ASSIGNED'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-xs text-slate-500 max-w-md mx-auto">
              Your complaint has been validated and recorded. Field inspection and resolution progress will update on your citizen dashboard.
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openProblemDetail(generatedProblemId)}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>{t.viewChallengeMatches}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setGeneratedProblemId(null);
                  setSubmittedAssignment(null);
                  setCurrentStep(1);
                  setProblemTitle('');
                  setProblemDescription('');
                  setUploadedPhotos([]);
                  setTimerSeconds(0);
                }}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm transition cursor-pointer"
              >
                {t.reportAnotherProblem}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Automated Duplicate Detection Modal */}
      <DuplicateDetectionModal
        isOpen={isDuplicateModalOpen}
        duplicateData={duplicateModalData}
        onSupportExisting={handleSupportExisting}
        onSubmitAsNew={handleForceSubmitNew}
        onCancel={() => setIsDuplicateModalOpen(false)}
      />

      {/* Geo-Tagged Camera Modal for Citizen Field Evidence */}
      <GeoTaggedCamera
        isOpen={showGeoCamera}
        onClose={() => setShowGeoCamera(false)}
        onCapture={handleGeoCameraCapture}
        title="Civic Ground Evidence Camera"
        subtitle="Capture photo with WGS-84 GPS coordinates and reverse-geocoded location"
      />
    </div>
  );
};
