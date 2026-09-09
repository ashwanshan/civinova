import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole, UserProfile, Language } from '../types';
import { INDIAN_STATES, JHARKHAND_DISTRICTS, INSTITUTION_DIRECTORY, searchInstitutions, getJharkhandDistrict, GLOBAL_COUNTRIES } from '../data/locationData';
import { useTranslation } from '../utils/translations';
import {
  X,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  UserPlus,
  LogIn,
  KeyRound,
  ChevronDown,
  Users,
  GraduationCap,
  Building2,
  Landmark,
  Briefcase,
  MapPin,
  School,
  FlaskConical,
  Award,
  BookOpen,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { JharkhandEmblem } from './JharkhandEmblem';
import { ApiClient } from '../utils/apiClient';

export const LoginModal: React.FC = () => {
  const { isLoginModalOpen, setIsLoginModalOpen, loginModalMode, setLoginModalMode, login, language, setActiveView } = useApp();
  const t = useTranslation(language);

  // Active Auth Mode
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>(loginModalMode || 'login');

  React.useEffect(() => {
    if (loginModalMode) {
      setAuthMode(loginModalMode);
    }
  }, [loginModalMode, isLoginModalOpen]);

  // Sign In Form State
  const [loginRole, setLoginRole] = useState<UserRole>('citizen');
  const [loginEmailOrPhone, setLoginEmailOrPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Multi-Role Register Form State
  const [regRole, setRegRole] = useState<UserRole>('citizen');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regOrganization, setRegOrganization] = useState('');
  const [regDepartment, setRegDepartment] = useState('');
  const [regDesignation, setRegDesignation] = useState('');
  const [regCourse, setRegCourse] = useState('');
  const [regBranch, setRegBranch] = useState('');
  const [regProfilePhotoUrl, setRegProfilePhotoUrl] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regCountry, setRegCountry] = useState('India');
  const [regState, setRegState] = useState('Jharkhand');
  const [regDistrict, setRegDistrict] = useState('Ranchi');
  const [regCity, setRegCity] = useState('');
  const [regVillage, setRegVillage] = useState('');
  const [regAcademicLevel, setRegAcademicLevel] = useState('3rd Year');
  const [isCustomInstitution, setIsCustomInstitution] = useState(false);
  const [institutionSearch, setInstitutionSearch] = useState('');
  const [regLanguage, setRegLanguage] = useState<Language>(language);
  const [regCompanyType, setRegCompanyType] = useState('Private Limited');
  const [regIndustryDomain, setRegIndustryDomain] = useState('Smart Infrastructure & Civil Tech');
  const [regWebsite, setRegWebsite] = useState('');
  const [regCompanyDescription, setRegCompanyDescription] = useState('');
  const [regAreasOfExpertise, setRegAreasOfExpertise] = useState('');
  // Scientist specific registration fields
  const [regResearchField, setRegResearchField] = useState('Environmental Toxicology & Health');
  const [regOrcidId, setRegOrcidId] = useState('');
  const [regGoogleScholarUrl, setRegGoogleScholarUrl] = useState('');
  const [regResearchExperience, setRegResearchExperience] = useState('');
  const [regSupportingDocumentUrl, setRegSupportingDocumentUrl] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);

  // Forgot Password Form State
  const [forgotEmailOrPhone, setForgotEmailOrPhone] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  // Helper to get user-friendly role label
  const getRoleDisplayName = (role: UserRole): string => {
    switch (role) {
      case 'citizen':
        return t.loginRoleCitizenLabel || 'Citizen';
      case 'student':
        return t.loginRoleStudentLabel || 'Student Innovator';
      case 'university':
        return t.loginRoleUniversityLabel || 'University & Research Lab';
      case 'government':
        return t.loginRoleGovernmentLabel || 'Government / Authority';
      case 'industry':
        return t.loginRoleCompanyLabel || 'Company / Industry Partner';
      case 'scientist':
        return 'Verified Scientist / Researcher';
      default:
        return role;
    }
  };

  if (!isLoginModalOpen) return null;

  // Handle Real Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const identifier = loginEmailOrPhone.trim();
    if (!identifier) {
      setLoginError(t.emailOrPhone + ' is required.');
      return;
    }
    if (!loginPassword) {
      setLoginError(t.password + ' is required.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const data = await ApiClient.login({
        emailOrPhone: identifier,
        password: loginPassword,
      });

      // Backend is the single authoritative source of truth for the user's role
      const actualRole = (data.user?.role || '').toLowerCase().trim() as UserRole;

      login({
        ...data.user,
        role: actualRole,
        token: data.token,
      });

      try {
        confetti({ particleCount: 50, spread: 70 });
      } catch {}
      setIsLoginModalOpen(false);
    } catch (err: any) {
      setLoginError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Real Multi-Role Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const name = regFullName.trim();
    const emailVal = regEmail.trim();
    const phoneVal = regPhone.trim();
    const identifier = emailVal || phoneVal;

    if (!name) {
      const label = regRole === 'government' ? t.officerName : regRole === 'university' || regRole === 'industry' ? t.contactPerson : regRole === 'scientist' ? 'Scientist Full Name' : t.fullName;
      setRegError(`${label} is required.`);
      return;
    }
    if (!identifier) {
      setRegError(`${t.emailAddress} or ${t.phoneNumber} is required.`);
      return;
    }

    // Role-specific validation
    if (regRole === 'citizen') {
      if (regState.toLowerCase() !== 'jharkhand') {
        setRegError(t.jharkhandResidentOnlyNotice || 'Citizen challenge reporting is currently limited to verified Jharkhand residents.');
        return;
      }
      if (!regDistrict) {
        setRegError('Please select your Jharkhand district.');
        return;
      }
    } else if (regRole === 'student') {
      if (!regState) {
        setRegError('Please select your state in India.');
        return;
      }
      if (!regOrganization.trim()) {
        setRegError(`${t.universityCollege} is required.`);
        return;
      }
      if (!regCourse.trim()) {
        setRegError(`${t.course} is required.`);
        return;
      }
      if (!regBranch.trim()) {
        setRegError(`${t.branch} is required.`);
        return;
      }
    } else if (regRole === 'university') {
      if (!regOrganization.trim()) {
        setRegError(`${t.institutionName} is required.`);
        return;
      }
      if (!regDepartment.trim()) {
        setRegError(`${t.labOrDepartment} is required.`);
        return;
      }
    } else if (regRole === 'government') {
      if (!regDepartment.trim()) {
        setRegError(`${t.department} is required.`);
        return;
      }
      if (!regDesignation.trim()) {
        setRegError(`${t.designation} is required.`);
        return;
      }
    } else if (regRole === 'industry') {
      if (!regOrganization.trim()) {
        setRegError(`${t.companyName || 'Company Name'} is required.`);
        return;
      }
      if (!regState.trim()) {
        setRegError('Company state is required.');
        return;
      }
      if (!regCity.trim()) {
        setRegError('Company city is required.');
        return;
      }
    } else if (regRole === 'scientist') {
      if (!regOrganization.trim()) {
        setRegError('Institution / Research Lab / University name is required.');
        return;
      }
      if (!regResearchField.trim() && !regAreasOfExpertise.trim()) {
        setRegError('Primary Research Field or Area of Expertise is required.');
        return;
      }
    }

    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    setIsRegistering(true);
    try {
      const data = await ApiClient.register({
        role: regRole,
        fullName: name,
        name: name,
        emailOrPhone: identifier,
        email: emailVal || undefined,
        phone: phoneVal || undefined,
        organization: regOrganization.trim() || undefined,
        institution: regRole === 'scientist' ? regOrganization.trim() : undefined,
        department: regDepartment.trim() || undefined,
        designation: regDesignation.trim() || (regRole === 'scientist' ? 'Principal Researcher' : undefined),
        course: regCourse.trim() || undefined,
        branch: regBranch.trim() || undefined,
        profilePhotoUrl: regProfilePhotoUrl.trim() || undefined,
        password: regPassword,
        confirmPassword: regConfirmPassword,
        preferredLanguage: regLanguage,
        country: regCountry,
        state: regRole === 'citizen' ? 'Jharkhand' : regState,
        district: regRole === 'citizen' ? regDistrict : undefined,
        city: regCity.trim() || undefined,
        village: regVillage.trim() || undefined,
        academicLevel: regRole === 'student' ? regAcademicLevel : undefined,
        companyType: regRole === 'industry' ? regCompanyType : undefined,
        industryDomain: regRole === 'industry' ? regIndustryDomain : undefined,
        website: regRole === 'industry' ? regWebsite.trim() || undefined : undefined,
        companyDescription: regRole === 'industry' ? regCompanyDescription.trim() || undefined : undefined,
        areasOfExpertise:
          regRole === 'industry' && regAreasOfExpertise.trim()
            ? regAreasOfExpertise.split(',').map((s) => s.trim()).filter(Boolean)
            : regRole === 'scientist'
            ? [regResearchField.trim(), ...(regAreasOfExpertise ? regAreasOfExpertise.split(',').map((s) => s.trim()).filter(Boolean) : [])]
            : undefined,
        researchField: regRole === 'scientist' ? regResearchField.trim() : undefined,
        orcidId: regRole === 'scientist' ? regOrcidId.trim() || undefined : undefined,
        googleScholarUrl: regRole === 'scientist' ? regGoogleScholarUrl.trim() || undefined : undefined,
        researchExperience: regRole === 'scientist' ? regResearchExperience.trim() || undefined : undefined,
        supportingDocumentUrl: regRole === 'scientist' ? regSupportingDocumentUrl.trim() || undefined : undefined,
      });

      login({
        ...data.user,
        token: data.token,
      });

      if (data.user.role === 'scientist') {
        setActiveView('scientist-dashboard');
      }

      try {
        confetti({ particleCount: 60, spread: 80 });
      } catch {}
      setIsLoginModalOpen(false);
    } catch (err: any) {
      setRegError(err.message || 'Registration failed.');
    } finally {
      setIsRegistering(false);
    }
  };

  // Handle Forgot Password - Step 1: Request Code
  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotMessage(null);

    if (!forgotEmailOrPhone.trim()) {
      setForgotError(t.emailOrPhone + ' is required.');
      return;
    }

    setIsSubmittingForgot(true);
    try {
      const res = await ApiClient.forgotPassword(forgotEmailOrPhone.trim());
      setForgotMessage(res.message || t.resetCodeSent);
      if (res.resetCode) {
        setResetToken(res.resetCode);
      }
      setForgotStep(2);
    } catch (err: any) {
      setForgotError(err.message || 'Failed to request password reset code.');
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  // Handle Forgot Password - Step 2: Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);

    if (!resetToken.trim()) {
      setForgotError(t.enterResetCode);
      return;
    }
    if (resetNewPassword.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setForgotError('Passwords do not match.');
      return;
    }

    setIsSubmittingForgot(true);
    try {
      const res = await ApiClient.resetPassword({
        token: resetToken.trim(),
        newPassword: resetNewPassword,
        confirmNewPassword: resetConfirmPassword,
      });
      setAuthMode('login');
      setLoginEmailOrPhone(forgotEmailOrPhone);
      setLoginPassword('');
      setLoginError(null);
      alert(res.message || t.passwordResetSuccess);
    } catch (err: any) {
      setForgotError(err.message || 'Failed to reset password.');
    } finally {
      setIsSubmittingForgot(false);
    }
  };


  const loginRoleOptions: {
    role: UserRole;
    label: string;
    tag: string;
    sub: string;
    note: string;
    icon: React.ReactNode;
  }[] = [
    {
      role: 'citizen',
      label: t.loginRoleCitizenLabel || 'Citizen',
      tag: 'Jharkhand Residents',
      sub: language === 'hi' ? 'झारखण्ड में नागरिक समस्याओं की रिपोर्ट और ट्रैकिंग करें' : 'Report and track civic problems in Jharkhand',
      note: language === 'hi' ? 'झारखण्ड के निवासी वास्तविक नागरिक समस्याओं की रिपोर्ट और ट्रैकिंग कर सकते हैं।' : 'Report and track civic problems in Jharkhand with statutory authority accountability.',
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      role: 'student',
      label: t.loginRoleStudentLabel || 'Student Innovator',
      tag: 'Pan-India Students',
      sub: language === 'hi' ? 'वास्तविक नागरिक चुनौतियों के लिए समाधान बनाएं' : 'Build solutions for real civic challenges',
      note: language === 'hi' ? 'अखिल भारतीय छात्र वास्तविक नागरिक चुनौतियों के लिए तकनीकी नवाचार समाधान बना सकते हैं।' : 'Build solutions for real civic challenges with AI evaluations and R&D milestone tracking.',
      icon: <GraduationCap className="w-4 h-4 shrink-0" />,
    },
    {
      role: 'university',
      label: t.loginRoleUniversityLabel || 'University / Research Lab',
      tag: 'Pan-India Institutions',
      sub: language === 'hi' ? 'नवाचारों का अनुसंधान, सत्यापन और विस्तार करें' : 'Research, validate and scale innovations',
      note: language === 'hi' ? 'विश्वविद्यालय और अनुसंधान प्रयोगशालाएं छात्र नवाचारों का अनुसंधान, सत्यापन और विस्तार करती हैं।' : 'Research, validate and scale innovations through institutional faculty mentorship and labs.',
      icon: <Building2 className="w-4 h-4 shrink-0" />,
    },
    {
      role: 'scientist',
      label: 'Scientist / Researcher',
      tag: 'Verified Scientific R&D',
      sub: language === 'hi' ? 'गंभीर पर्यावरणीय और वैज्ञानिक चुनौतियों पर अनुसंधान करें' : 'Conduct advanced research on serious environmental & scientific challenges',
      note: language === 'hi' ? 'सत्यापित वैज्ञानिक खनन प्रदूषण, जल संदूषण और स्वास्थ्य चुनौतियों के लिए अनुसंधान प्रस्ताव प्रस्तुत कर सकते हैं।' : 'Verified scientists conduct multidisciplinary R&D on mining pollution, respiratory illnesses, and water toxicity with statutory peer review.',
      icon: <FlaskConical className="w-4 h-4 shrink-0" />,
    },
    {
      role: 'industry',
      label: t.loginRoleCompanyLabel || 'Company / Industry Partner',
      tag: 'Pan-India Industry & CSR',
      sub: language === 'hi' ? 'प्रौद्योगिकी, CSR और कार्यान्वयन सहायता प्रदान करें' : 'Provide technology, CSR and implementation support',
      note: language === 'hi' ? 'कंपनियां और CSR भागीदार प्रौद्योगिकी, मेंटरशिप और पायलट साझेदारी सहायता प्रदान करते हैं।' : 'Provide technology, CSR and implementation support for civic innovation projects across India.',
      icon: <Briefcase className="w-4 h-4 shrink-0" />,
    },
    {
      role: 'government',
      label: t.loginRoleGovernmentLabel || 'Government / Authority',
      tag: 'Statutory Authorities',
      sub: language === 'hi' ? 'नागरिक चुनौतियों का प्रबंधन और समाधान करें' : 'Manage and resolve civic challenges',
      note: language === 'hi' ? 'अधिकृत विभागीय अधिकारी जमीनी कार्यों का प्रबंधन और स्थिति अद्यतन करते हैं।' : 'Manage and resolve civic challenges with official ground progress and verification evidence.',
      icon: <Landmark className="w-4 h-4 shrink-0" />,
    },
  ];

  const currentLoginRoleOption = loginRoleOptions.find((r) => r.role === loginRole) || loginRoleOptions[0];

  const roleOptions: { role: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      role: 'citizen',
      label: t.loginRoleCitizenLabel || 'Citizen',
      desc: language === 'hi' ? 'झारखण्ड में नागरिक समस्याओं की रिपोर्ट और ट्रैकिंग करें' : 'Report and track civic problems in Jharkhand',
      icon: <Users className="w-4 h-4" />,
    },
    {
      role: 'student',
      label: t.loginRoleStudentLabel || 'Student Innovator',
      desc: language === 'hi' ? 'वास्तविक नागरिक चुनौतियों के लिए समाधान बनाएं' : 'Build solutions for real civic challenges',
      icon: <GraduationCap className="w-4 h-4" />,
    },
    {
      role: 'university',
      label: t.loginRoleUniversityLabel || 'University / Research Lab',
      desc: language === 'hi' ? 'नवाचारों का अनुसंधान, सत्यापन और विस्तार करें' : 'Research, validate and scale innovations',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      role: 'scientist',
      label: 'Scientist / Researcher',
      desc: language === 'hi' ? 'गंभीर वैज्ञानिक और पर्यावरणीय चुनौतियों के लिए अनुसंधान प्रस्ताव प्रस्तुत करें' : 'Submit specialized scientific proposals for serious environmental & health challenges',
      icon: <FlaskConical className="w-4 h-4" />,
    },
    {
      role: 'industry',
      label: t.loginRoleCompanyLabel || 'Company / Industry Partner',
      desc: language === 'hi' ? 'प्रौद्योगिकी, CSR और कार्यान्वयन सहायता प्रदान करें' : 'Provide technology, CSR and implementation support',
      icon: <Briefcase className="w-4 h-4" />,
    },
  ];

  const getRoleCapabilityNotice = (role: UserRole) => {
    switch (role) {
      case 'citizen':
        return language === 'hi'
          ? 'नागरिक अधिकार: अपने समुदाय की समस्या दर्ज करें, स्थानीय प्राथमिकताओं का समर्थन (+1) करें, और समाधान प्रगति ट्रैक करें।'
          : language === 'hinglish'
          ? 'Citizen Access: Community problems submit karein, local priorities ko support (+1) karein, aur resolution track karein.'
          : 'Citizen Access: Submit societal challenges, support local priorities (+1), and track resolution milestones.';
      case 'student':
        return language === 'hi'
          ? 'छात्र नवाचार अधिकार: विश्वविद्यालय अनुसंधान टीमों से जुड़ें, तकनीकी प्रोटोटाइप बनाएं, और वास्तविक समस्याओं को हल करें।'
          : language === 'hinglish'
          ? 'Student Access: University research teams join karein, technical prototypes banayein, aur real problems solve karein.'
          : 'Student Access: Join research teams, build innovative prototypes, and solve real societal challenges.';
      case 'university':
        return language === 'hi'
          ? 'विश्वविद्यालय एवं अनुसंधान अधिकार: चुनौतियों को प्रयोगशाला R&D हेतु अपनाएं, छात्र टीमों का मार्गदर्शन करें, और प्रोटोटाइप प्रस्तुत करें।'
          : language === 'hinglish'
          ? 'University Access: Challenges ko lab R&D ke liye adopt karein, student teams mentor karein, aur prototypes submit karein.'
          : 'University Access: Adopt challenges for lab R&D, mentor student engineering teams, and submit research prototypes.';
      case 'government':
        return language === 'hi'
          ? 'प्राधिकरण अधिकार: जमीनी कार्यों की निगरानी करें, कार्य प्रगति अद्यतन करें, और आधिकारिक सत्यापन साक्ष्य अपलोड करें।'
          : language === 'hinglish'
          ? 'Authority Access: Ground works supervise karein, progress update karein, aur verified completion evidence upload karein.'
          : 'Authority Access: Oversee ground civil execution, update resolution progress, and upload verified completion evidence.';
      case 'industry':
        return language === 'hi'
          ? 'CSR एवं उद्योग अधिकार: उच्च-प्रभाव सामुदायिक चुनौतियों को अपनाएं और तकनीकी एवं वित्तीय CSR संसाधनों का संकल्प लें।'
          : language === 'hinglish'
          ? 'CSR Partner Access: High-impact challenges sponsor karein aur CSR technical/financial resources pledge karein.'
          : 'CSR Partner Access: Sponsor high-impact societal challenges and pledge technical/financial CSR resources.';
      case 'scientist':
        return language === 'hi'
          ? 'वैज्ञानिक एवं शोधकर्ता अधिकार: भारत और विश्वभर के वैज्ञानिक विशेषज्ञ प्रस्ताव प्रस्तुत कर सकते हैं। प्रमाण-पत्र सत्यापन के उपरांत ही अनुसंधान पहुंच प्रदान की जाती है।'
          : language === 'hinglish'
          ? 'Scientist & Researcher Access: Researchers from India and around the world can apply. Access to R&D challenges is granted only after credential verification.'
          : 'Scientists & Researchers — Global R&D Access: Researchers from India and around the world can apply. Access to R&D challenges is granted only after credential verification.';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 my-8">
        {/* Tricolor Accent Strip */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="bg-[#FF9933] flex-1"></div>
          <div className="bg-white flex-1"></div>
          <div className="bg-[#138808] flex-1"></div>
        </div>

        {/* Header */}
        <div className="bg-[#006837] p-5 text-white flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white p-0.5 shrink-0 flex items-center justify-center shadow-xs">
              <JharkhandEmblem className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2">
                <span>CiviNova</span>
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-700/60 border border-emerald-500/30">
                  Secure Access
                </span>
              </h2>
              <p className="text-[11px] text-emerald-100">
                {t.portalSub || 'Societal Challenge & Innovation Platform'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsLoginModalOpen(false)}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-black/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Auth Mode Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setLoginError(null);
            }}
            className={`flex-1 py-3 text-center transition flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
              authMode === 'login'
                ? 'bg-white text-[#006837] border-[#006837]'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>{t.signIn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRegRole(loginRole === 'government' ? 'citizen' : loginRole);
              setAuthMode('register');
              setRegError(null);
            }}
            className={`flex-1 py-3 text-center transition flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
              authMode === 'register'
                ? 'bg-white text-[#006837] border-[#006837]'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>{t.register}</span>
          </button>

          {authMode === 'forgot' && (
            <button
              type="button"
              className="flex-1 py-3 text-center bg-white text-[#006837] border-b-2 border-[#006837] flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" />
              <span>{t.resetPassword}</span>
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 max-h-[75vh] overflow-y-auto">
          {/* ================= MODE: SIGN IN ================= */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Header Title & Subtitle */}
              <div className="pb-1">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {t.signInToCiviNova || 'Sign in to CiviNova'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.chooseParticipationHeading || 'Choose how you participate'}
                </p>
              </div>

              {/* Role Selection Pre-Authentication */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    {t.loginChooseParticipation || "Choose how you're participating"}
                  </label>
                  <span className="text-[10px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80">
                    {t.signInAs || 'Sign in as'}
                  </span>
                </div>

                {/* 4 Compact Selectable Cards */}
                <div
                  role="radiogroup"
                  aria-label={t.loginChooseParticipation || "Choose how you're participating"}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {loginRoleOptions.map((item) => {
                    const isSelected = loginRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`${item.label}: ${item.tag} - ${item.sub}`}
                        tabIndex={0}
                        onClick={() => {
                          setLoginRole(item.role);
                          setLoginError(null);
                          if (item.role === 'government') {
                            if (!loginEmailOrPhone || loginEmailOrPhone.includes('citizen') || loginEmailOrPhone.includes('student') || loginEmailOrPhone.includes('university')) {
                              setLoginEmailOrPhone('govt@gmail.com');
                              setLoginPassword('123456');
                            }
                          } else if (item.role === 'citizen') {
                            if (!loginEmailOrPhone || loginEmailOrPhone === 'govt@gmail.com') {
                              setLoginEmailOrPhone('citizen@gmail.com');
                              setLoginPassword('123456');
                            }
                          } else if (item.role === 'student') {
                            if (!loginEmailOrPhone || loginEmailOrPhone === 'govt@gmail.com') {
                              setLoginEmailOrPhone('student@gmail.com');
                              setLoginPassword('123456');
                            }
                          } else if (item.role === 'university') {
                            if (!loginEmailOrPhone || loginEmailOrPhone === 'govt@gmail.com') {
                              setLoginEmailOrPhone('university@gmail.com');
                              setLoginPassword('123456');
                            }
                          } else if (item.role === 'industry') {
                            if (!loginEmailOrPhone || loginEmailOrPhone === 'govt@gmail.com') {
                              setLoginEmailOrPhone('company@gmail.com');
                              setLoginPassword('123456');
                            }
                          } else if (item.role === 'scientist') {
                            if (!loginEmailOrPhone || loginEmailOrPhone === 'govt@gmail.com') {
                              setLoginEmailOrPhone('scientist@gmail.com');
                              setLoginPassword('123456');
                            }
                          }
                        }}
                        className={`text-left p-3 rounded-xl border transition-all cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-emerald-500 flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#006837] bg-emerald-50/80 text-[#006837] ring-2 ring-emerald-600/30 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 text-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`p-1.5 rounded-lg shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-[#006837] text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.icon}
                            </span>
                            <span className="text-xs font-bold truncate leading-tight">
                              {item.label}
                            </span>
                          </div>
                          <div
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              isSelected
                                ? 'border-[#006837] bg-[#006837]'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                        </div>

                        <div className="mt-2 space-y-0.5">
                          <div className="text-[11px] font-semibold text-emerald-800 leading-tight">
                            {item.tag}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-tight">
                            {item.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Explanatory one-liner below selected role */}
                {currentLoginRoleOption && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[11px] text-slate-600 flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#006837] shrink-0 mt-1.5" />
                    <div className="leading-snug">
                      <span className="font-bold text-slate-800 mr-1">
                        {currentLoginRoleOption.label}:
                      </span>
                      <span>{currentLoginRoleOption.note}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Visual Divider: "Sign in to your account" */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    {t.loginSignInToAccount || 'Sign in to your account'}
                  </span>
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-start gap-2 animate-in fade-in duration-150">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.emailOrPhone}</label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginEmailOrPhone}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLoginEmailOrPhone(val);
                    const clean = val.trim().toLowerCase();
                    if ((clean === 'govt@gmail.com' || clean === 'govt@civinova.org') && loginRole !== 'government') {
                      setLoginRole('government');
                    } else if ((clean === 'citizen@gmail.com' || clean === 'citizen@civinova.org') && loginRole !== 'citizen') {
                      setLoginRole('citizen');
                    } else if ((clean === 'student@gmail.com' || clean === 'student@civinova.org') && loginRole !== 'student') {
                      setLoginRole('student');
                    } else if ((clean === 'university@gmail.com' || clean === 'university@civinova.org') && loginRole !== 'university') {
                      setLoginRole('university');
                    } else if ((clean === 'company@gmail.com' || clean === 'company@civinova.org') && loginRole !== 'industry') {
                      setLoginRole('industry');
                    } else if ((clean === 'scientist@gmail.com' || clean === 'scientist@civinova.org') && loginRole !== 'scientist') {
                      setLoginRole('scientist');
                    }
                  }}
                  placeholder="name@example.com or 9835144821"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">{t.password}</label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('forgot');
                      setForgotEmailOrPhone(loginEmailOrPhone);
                      setForgotStep(1);
                      setForgotError(null);
                    }}
                    className="text-[11px] font-bold text-[#006837] hover:underline cursor-pointer"
                  >
                    {t.forgotPassword}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(!showLoginPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center space-x-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#006837] focus:ring-emerald-500 cursor-pointer"
                  />
                  <span>{t.rememberMe || 'Remember me on this device'}</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3 bg-[#006837] hover:bg-[#00522c] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoggingIn ? 'Verifying...' : t.signIn}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-500">{t.dontHaveAccount || "Don't have an account?"} </span>
                <button
                  type="button"
                  onClick={() => {
                    setRegRole(loginRole);
                    setAuthMode('register');
                    setRegError(null);
                  }}
                  className="text-xs font-bold text-[#006837] hover:underline cursor-pointer"
                >
                  {t.register}
                </button>
              </div>
            </form>
          )}

          {/* ================= MODE: REGISTER (MULTI-ROLE) ================= */}
          {authMode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              {regError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              {/* 1. ROLE SELECTION */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">{t.selectYourRole || 'Select Your Role'}</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {roleOptions.map((opt) => {
                    const isSelected = regRole === opt.role;
                    return (
                      <button
                        key={opt.role}
                        type="button"
                        onClick={() => setRegRole(opt.role)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-emerald-50 border-[#006837] text-[#006837] ring-1 ring-[#006837]'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={isSelected ? 'text-[#006837]' : 'text-slate-500'}>{opt.icon}</span>
                          <span className="text-xs font-bold truncate">{opt.label}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Role Capabilities Card */}
                <div className="mt-3 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-start gap-2.5 text-xs text-[#006837]">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#006837]" />
                  <div className="leading-relaxed">
                    <span className="font-bold block text-slate-900 mb-0.5">
                      {t.rolePermissionsHeading || 'What this role can do on CiviNova'}:
                    </span>
                    <span className="text-slate-700">{getRoleCapabilityNotice(regRole)}</span>
                  </div>
                </div>

                {/* Government Official Account Notice */}
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span>🏛️</span>
                    <span>
                      {language === 'hi'
                        ? 'सरकारी अधिकारी खाता आधिकारिक रूप से अधिकृत है।'
                        : 'Government Officer accounts are officially provisioned.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setLoginRole('government');
                      setLoginEmailOrPhone('govt@gmail.com');
                      setLoginPassword('123456');
                    }}
                    className="text-[11px] font-bold text-[#006837] hover:underline cursor-pointer whitespace-nowrap min-h-[30px] inline-flex items-center"
                  >
                    {language === 'hi' ? 'अधिकारी लॉगिन करें →' : 'Official Officer Sign In →'}
                  </button>
                </div>
              </div>

              {/* 2. DYNAMIC ROLE-SPECIFIC FIELDS */}
              {/* Common / Primary Name field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {regRole === 'government'
                    ? (t.officerName || 'Officer Name')
                    : regRole === 'university' || regRole === 'industry'
                    ? (t.contactPerson || 'Contact Person')
                    : (t.fullName || 'Full Name')}
                </label>
                <input
                  type="text"
                  required
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder={
                    regRole === 'government'
                      ? 'e.g. Manoj Jaiswal'
                      : regRole === 'university'
                      ? 'e.g. Dr. Anandita Sen'
                      : regRole === 'industry'
                      ? 'e.g. Rajesh Singhal'
                      : 'e.g. Ashwani Kumar'
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Citizen Role Fields */}
              {regRole === 'citizen' && (
                <div className="space-y-3">
                  {/* State (Locked to Jharkhand) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">{t.stateLabel || 'State'}</label>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        ✓ {t.jharkhandOnlyResidentBadge || 'Jharkhand Resident Verified'}
                      </span>
                    </div>
                    <input
                      type="text"
                      disabled
                      value="Jharkhand"
                      className="w-full px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50/50 text-xs sm:text-sm font-bold text-emerald-900 cursor-not-allowed"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      {t.citizenJharkhandMandatoryNotice}
                    </p>
                  </div>

                  {/* District & City/Block */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.districtLabel || 'District'}</label>
                      <select
                        value={regDistrict}
                        onChange={(e) => {
                          setRegDistrict(e.target.value);
                          const distData = getJharkhandDistrict(e.target.value);
                          if (distData && distData.blocks.length > 0) {
                            setRegCity(distData.blocks[0]);
                          }
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        {JHARKHAND_DISTRICTS.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name} ({d.hindiName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City or Block'}</label>
                      <select
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        {getJharkhandDistrict(regDistrict)?.blocks.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        )) || <option value="Sadar">Sadar</option>}
                      </select>
                    </div>
                  </div>

                  {/* Village / Town */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.villageTownLabel || 'Village or Town'}</label>
                    <input
                      type="text"
                      required
                      value={regVillage}
                      onChange={(e) => setRegVillage(e.target.value)}
                      placeholder="e.g. Ormanjhi, Nagri, Hatia, Chas"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              )}

              {/* Student Role Fields */}
              {regRole === 'student' && (
                <div className="space-y-3">
                  {/* State & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'} (India)</label>
                      <select
                        value={regState}
                        onChange={(e) => {
                          setRegState(e.target.value);
                          setIsCustomInstitution(false);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st.code} value={st.name}>{st.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City'}</label>
                      <input
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g. Bengaluru, Delhi, Ranchi, Pune"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* University / College Directory with Search & Custom */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">{t.universityCollege || 'University or College'}</label>
                      <button
                        type="button"
                        onClick={() => setIsCustomInstitution(!isCustomInstitution)}
                        className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {isCustomInstitution ? 'Select from Directory' : t.otherNotListed || 'Other (Not Listed)'}
                      </button>
                    </div>

                    {isCustomInstitution ? (
                      <input
                        type="text"
                        required
                        value={regOrganization}
                        onChange={(e) => setRegOrganization(e.target.value)}
                        placeholder={t.enterCustomInstitution || 'Enter Full Name of University or College'}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    ) : (
                      <select
                        value={regOrganization}
                        onChange={(e) => {
                          if (e.target.value === 'OTHER') {
                            setIsCustomInstitution(true);
                            setRegOrganization('');
                          } else {
                            setRegOrganization(e.target.value);
                          }
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        <option value="">{t.searchUniversityPlaceholder || 'Select University / Institute'}</option>
                        {searchInstitutions('', regState).map((inst) => (
                          <option key={inst.name} value={inst.name}>
                            {inst.name} ({inst.city})
                          </option>
                        ))}
                        <option value="OTHER">➕ {t.otherNotListed || 'Other / Not Listed'}</option>
                      </select>
                    )}
                  </div>

                  {/* Course & Branch */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.course || 'Course'}</label>
                      <input
                        type="text"
                        required
                        value={regCourse}
                        onChange={(e) => setRegCourse(e.target.value)}
                        placeholder="e.g. B.Tech, M.Tech, BCA, B.Sc"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.branch || 'Branch'}</label>
                      <input
                        type="text"
                        required
                        value={regBranch}
                        onChange={(e) => setRegBranch(e.target.value)}
                        placeholder="e.g. Computer Science, Civil Eng"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Academic Level */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.academicLevelLabel || 'Academic Level or Year'}</label>
                    <select
                      value={regAcademicLevel}
                      onChange={(e) => setRegAcademicLevel(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                    >
                      <option value="1st Year">1st Year (Undergraduate)</option>
                      <option value="2nd Year">2nd Year (Undergraduate)</option>
                      <option value="3rd Year">3rd Year (Undergraduate)</option>
                      <option value="4th Year">4th Year (Undergraduate / Capstone)</option>
                      <option value="Masters / Postgraduate">Masters / Postgraduate (M.Tech / MS / MCA)</option>
                      <option value="PhD Scholar">PhD Scholar / Doctoral Researcher</option>
                      <option value="Faculty / Researcher">Faculty / Academic Mentor</option>
                    </select>
                  </div>
                </div>
              )}

              {/* University Role Fields */}
              {regRole === 'university' && (
                <div className="space-y-3">
                  {/* State & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'}</label>
                      <select
                        value={regState}
                        onChange={(e) => setRegState(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st.code} value={st.name}>{st.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City'}</label>
                      <input
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g. Ranchi, Jamshedpur, Dhanbad, Bengaluru"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">{t.institutionName || 'Institution Name'}</label>
                      <button
                        type="button"
                        onClick={() => setIsCustomInstitution(!isCustomInstitution)}
                        className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {isCustomInstitution ? 'Select from Directory' : t.otherNotListed || 'Other (Not Listed)'}
                      </button>
                    </div>
                    {isCustomInstitution ? (
                      <input
                        type="text"
                        required
                        value={regOrganization}
                        onChange={(e) => setRegOrganization(e.target.value)}
                        placeholder={t.enterCustomInstitution || 'Enter Full Name of University / Institute'}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    ) : (
                      <select
                        value={regOrganization}
                        onChange={(e) => {
                          if (e.target.value === 'OTHER') {
                            setIsCustomInstitution(true);
                            setRegOrganization('');
                          } else {
                            setRegOrganization(e.target.value);
                          }
                        }}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        <option value="">{t.searchUniversityPlaceholder || 'Select Institution'}</option>
                        {searchInstitutions('', regState).map((inst) => (
                          <option key={inst.name} value={inst.name}>
                            {inst.name} ({inst.city})
                          </option>
                        ))}
                        <option value="OTHER">➕ {t.otherNotListed || 'Other / Not Listed'}</option>
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.labOrDepartment || 'Lab or Department'}</label>
                    <input
                      type="text"
                      required
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      placeholder="e.g. Dept of Civil Eng & Robotics Lab"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              )}

              {/* Government Role Fields */}
              {regRole === 'government' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.department || 'Department'}</label>
                      <input
                        type="text"
                        required
                        value={regDepartment}
                        onChange={(e) => setRegDepartment(e.target.value)}
                        placeholder="e.g. Road Construction Department"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.designation || 'Designation'}</label>
                      <input
                        type="text"
                        required
                        value={regDesignation}
                        onChange={(e) => setRegDesignation(e.target.value)}
                        placeholder="e.g. Executive Engineer"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Assigned District (Jharkhand)</label>
                    <select
                      value={regDistrict}
                      onChange={(e) => setRegDistrict(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                    >
                      {JHARKHAND_DISTRICTS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name} ({d.hindiName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Industry / Company Role Fields */}
              {regRole === 'industry' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.companyName || 'Company Name'}</label>
                      <input
                        type="text"
                        required
                        value={regOrganization}
                        onChange={(e) => setRegOrganization(e.target.value)}
                        placeholder="e.g. Tata Steel / Infosys Foundation"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.companyType || 'Company Type'}</label>
                      <select
                        value={regCompanyType}
                        onChange={(e) => setRegCompanyType(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        <option value="Private Limited">Private Limited</option>
                        <option value="Public Limited / Enterprise">Public Limited / Enterprise</option>
                        <option value="Startup / MSME">Startup / MSME</option>
                        <option value="PSU / State Enterprise">PSU / State Enterprise</option>
                        <option value="CSR Foundation / Non-Profit">CSR Foundation / Non-Profit</option>
                        <option value="Technology Corporation">Technology Corporation</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.industryDomain || 'Industry / Domain'}</label>
                      <select
                        value={regIndustryDomain}
                        onChange={(e) => setRegIndustryDomain(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        <option value="Smart Infrastructure & Civil Tech">Smart Infrastructure & Civil Tech</option>
                        <option value="Water, Sanitation & Environment">Water, Sanitation & Environment</option>
                        <option value="Clean Energy & EV">Clean Energy & EV</option>
                        <option value="AI, IoT & Telemetry">AI, IoT & Telemetry</option>
                        <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                        <option value="Agritech & Rural Tech">Agritech & Rural Tech</option>
                        <option value="Corporate CSR & Social Impact">Corporate CSR & Social Impact</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.officialWebsite || 'Official Website'}</label>
                      <input
                        type="url"
                        value={regWebsite}
                        onChange={(e) => setRegWebsite(e.target.value)}
                        placeholder="https://company.com"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.stateLabel || 'State'} (India)</label>
                      <select
                        value={regState}
                        onChange={(e) => setRegState(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st.code} value={st.name}>{st.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{t.cityBlockLabel || 'City'}</label>
                      <input
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g. Mumbai, Bengaluru, Jamshedpur"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.designation || 'Contact Person Designation'}</label>
                    <input
                      type="text"
                      required
                      value={regDesignation}
                      onChange={(e) => setRegDesignation(e.target.value)}
                      placeholder="e.g. Head CSR & Partnerships"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.areasOfExpertise || 'Areas of Expertise (Comma-separated)'}</label>
                    <input
                      type="text"
                      value={regAreasOfExpertise}
                      onChange={(e) => setRegAreasOfExpertise(e.target.value)}
                      placeholder="e.g. IoT Sensing, Solar Microgrids, Civil Engineering, CSR Grantmaking"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.companyDescription || 'Company Description (Optional)'}</label>
                    <textarea
                      rows={2}
                      value={regCompanyDescription}
                      onChange={(e) => setRegCompanyDescription(e.target.value)}
                      placeholder="Brief overview of company focus and civic innovation interest..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                    />
                  </div>
                </div>
              )}

              {/* Scientist / Researcher Role Fields */}
              {regRole === 'scientist' && (
                <div className="space-y-3">
                  {/* Global Access Verification Banner */}
                  <div className="p-3.5 rounded-xl bg-blue-50/90 border border-blue-200/80 text-blue-950 text-xs flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-blue-900 text-xs sm:text-sm">
                        Scientists & Researchers — Global R&D Access
                      </div>
                      <p className="text-blue-800 text-[11px] mt-0.5 leading-relaxed">
                        Researchers from India and around the world can apply. Access to R&D challenges is granted only after credential verification.
                      </p>
                    </div>
                  </div>

                  {/* Country Selector */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Country <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={regCountry}
                      onChange={(e) => {
                        setRegCountry(e.target.value);
                        if (e.target.value !== 'India') {
                          setRegState('');
                        } else {
                          setRegState('Jharkhand');
                        }
                      }}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                    >
                      {GLOBAL_COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* State / Province / Region (Optional) & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        State / Province / Region <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      {regCountry === 'India' ? (
                        <select
                          value={regState}
                          onChange={(e) => setRegState(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                        >
                          <option value="">Select State (Optional)</option>
                          {INDIAN_STATES.map((st) => (
                            <option key={st.code} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={regState}
                          onChange={(e) => setRegState(e.target.value)}
                          placeholder="e.g. California, Ontario, Bavaria, Tokyo"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        placeholder="e.g. Dhanbad, Boston, Oxford, Munich, Tokyo"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Research Institution / University / Laboratory / Organization */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Research Institution / University / Laboratory / Organization <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={regOrganization}
                      onChange={(e) => setRegOrganization(e.target.value)}
                      placeholder="e.g. CSIR-CIMFR, IIT ISM, ISRO, NASA, MIT, Stanford, Oxford, CSIR, WHO, R&D Lab"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Open to scientists from universities, national institutes, private R&D labs, and global research centers worldwide.
                    </p>
                  </div>

                  {/* Primary Research Discipline / Field & Designation */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Primary Research Discipline / Field <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={regResearchField}
                        onChange={(e) => setRegResearchField(e.target.value)}
                        placeholder="e.g. Environmental Toxicology, Pulmonology, Water Chemistry, Mining Safety"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Designation / Role
                      </label>
                      <input
                        type="text"
                        value={regDesignation}
                        onChange={(e) => setRegDesignation(e.target.value)}
                        placeholder="e.g. Principal Investigator, Senior Scientist, Professor"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* ORCID ID & Google Scholar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ORCID ID <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={regOrcidId}
                        onChange={(e) => setRegOrcidId(e.target.value)}
                        placeholder="e.g. 0000-0002-1825-0097"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Google Scholar / Research Profile <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="url"
                        value={regGoogleScholarUrl}
                        onChange={(e) => setRegGoogleScholarUrl(e.target.value)}
                        placeholder="https://scholar.google.com/citations?user=..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  {/* Research Experience & Focus Areas */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Research Experience & Focus Areas
                    </label>
                    <textarea
                      rows={2}
                      value={regResearchExperience}
                      onChange={(e) => setRegResearchExperience(e.target.value)}
                      placeholder="Briefly describe your lab's active research, methodology, and focus areas (e.g., heavy-metal remediation, respiratory air quality, toxicological modeling)..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden resize-none"
                    />
                  </div>

                  {/* Supporting Credentials / Portfolio URL */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Supporting Credentials / Portfolio URL <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="url"
                      value={regSupportingDocumentUrl}
                      onChange={(e) => setRegSupportingDocumentUrl(e.target.value)}
                      placeholder="https://lab.institution.edu/faculty/profile or portfolio link"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>
                </div>
              )}

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {regRole === 'industry'
                      ? 'Work / Official Email'
                      : regRole === 'government' || regRole === 'university'
                      ? (t.officialEmail || 'Official Email')
                      : (t.emailAddress || 'Email')}
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.phoneNumber || 'Phone Number'}</label>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="10-digit phone"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Preferred Language */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.preferredLanguage}</label>
                <select
                  value={regLanguage}
                  onChange={(e) => setRegLanguage(e.target.value as Language)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden bg-white"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </div>

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.password}</label>
                  <div className="relative">
                    <input
                      type={showRegPass ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass(!showRegPass)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.confirmPassword}</label>
                  <input
                    type={showRegPass ? 'text' : 'password'}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isRegistering}
                className="w-full py-3 bg-[#006837] hover:bg-[#00522c] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {isRegistering ? 'Registering Account...' : (t.createAccount || 'Create Account')}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-500">{t.alreadyHaveAccount || 'Already have an account?'} </span>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setLoginError(null);
                  }}
                  className="text-xs font-bold text-[#006837] hover:underline cursor-pointer"
                >
                  {t.signIn}
                </button>
              </div>
            </form>
          )}

          {/* ================= MODE: FORGOT PASSWORD ================= */}
          {authMode === 'forgot' && (
            <div className="space-y-4">
              {forgotError && (
                <div className="p-3 rounded-xl bg-red-50 text-red-800 text-xs border border-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{forgotMessage}</span>
                </div>
              )}

              {forgotStep === 1 ? (
                <form onSubmit={handleRequestResetCode} className="space-y-4">
                  <p className="text-xs text-slate-600">
                    Enter your registered email or phone number. A secure 6-digit verification code will be issued.
                  </p>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.emailOrPhone}</label>
                    <input
                      type="text"
                      required
                      value={forgotEmailOrPhone}
                      onChange={(e) => setForgotEmailOrPhone(e.target.value)}
                      placeholder="name@example.com or 9835144821"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingForgot}
                    className="w-full py-3 bg-[#006837] hover:bg-[#00522c] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingForgot ? 'Generating Code...' : t.requestResetCode}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.enterResetCode}</label>
                    <input
                      type="text"
                      required
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="6-digit code e.g. 123456"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono tracking-wider text-center font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.newPassword}</label>
                    <input
                      type="password"
                      required
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{t.confirmNewPassword}</label>
                    <input
                      type="password"
                      required
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingForgot}
                    className="w-full py-3 bg-[#006837] hover:bg-[#00522c] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingForgot ? 'Resetting Password...' : t.resetPassword}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setForgotError(null);
                  }}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {t.backToSignIn}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
