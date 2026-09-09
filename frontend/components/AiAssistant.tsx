import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../utils/translations';
import { apiClient } from '../utils/apiClient';
import {
  Sparkles,
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  ExternalLink,
  Mic,
  MicOff,
  CheckCircle2,
  AlertTriangle,
  Building2,
  GraduationCap,
  MapPin,
  TrendingUp,
  ChevronRight,
  ShieldCheck,
  FileCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  createProblemFromAnalysis,
  extractTrackingId,
  MasterAIParsedResult,
} from '../utils/masterAiEngine';
import { Problem } from '../types';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  action?: {
    label: string;
    view?: any;
    problemId?: string;
  };
  parsedComplaint?: MasterAIParsedResult;
  rawComplaintText?: string;
  filedProblem?: Problem;
  trackedProblem?: Problem;
}

export const AiAssistant: React.FC = () => {
  const { setActiveView, openProblemDetail, problems, addProblem, currentUser, language } = useApp();
  const t = TRANSLATIONS[language];
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [conversationLang, setConversationLang] = useState<'hi' | 'hinglish' | 'en' | null>(null);
  const recognitionRef = useRef<any>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-1',
      sender: 'ai',
      text: t.aiWelcomeMessage,
    },
  ]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'm-1') {
        return [{ id: 'm-1', sender: 'ai', text: t.aiWelcomeMessage }];
      }
      return prev;
    });
  }, [language, t.aiWelcomeMessage]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Speech Recognition setup for AI Chat Assistant
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'hi-IN';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputMessage((prev) => (prev ? prev + ' ' + transcript : transcript));
        }
        setIsListening(false);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please type your message.');
      return;
    }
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

  const activeChatLang: 'en' | 'hi' | 'hinglish' = conversationLang || (language === 'hi' ? 'hi' : language === 'hinglish' ? 'hinglish' : 'en');

  const quickPromptsByLang: Record<'en' | 'hi' | 'hinglish', string[]> = {
    en: [
      'The road near our village school has deep potholes and floods during rain.',
      'Frequent power cuts at Ormanjhi school shut down our computer lab and smart board.',
      'Primary school students in Dumka lack Santhali language books in Ol Chiki.',
      'How many active school challenges are there in Ranchi district?',
    ],
    hi: [
      'हमारे गांव के स्कूल के पास सड़क में बहुत बड़ा गड्ढा है और बारिश में पानी भर जाता है।',
      'ओरमांझी स्कूल में बिजली कटौती से कंप्यूटर लैब और स्मार्ट बोर्ड बंद पड़े हैं।',
      'दुमका प्राथमिक विद्यालय में संथाली भाषा ओल चिकी में पुस्तकें उपलब्ध नहीं हैं।',
      'राँची जिले में कुल कितने सक्रिय विद्यालयी मुद्दे हैं?',
    ],
    hinglish: [
      'Hamare gaon ke school ke paas road me bada gaddha hai aur baarish me paani bhar jata hai.',
      'Ormanjhi school me bijli cut hone se computer lab aur smart board band pade hain.',
      'Dumka primary school me Santhali bhasha Ol Chiki me books nahi hain.',
      'Ranchi district me kitne active school challenges hain?',
    ],
  };

  const quickPrompts = quickPromptsByLang[activeChatLang] || quickPromptsByLang.en;

  const handleFileComplaintFromChat = (msgId: string, analysis: MasterAIParsedResult, rawText: string) => {
    const newProblem = createProblemFromAnalysis(analysis, rawText, currentUser);
    addProblem(newProblem);
    confetti({ particleCount: 70, spread: 80 });

    // Update message state
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id === msgId) {
          return {
            ...msg,
            filedProblem: newProblem,
          };
        }
        return msg;
      })
    );

    // Follow-up confirmation message
    const confirmationMsg: ChatMessage = {
      id: `ai-conf-${Date.now()}`,
      sender: 'ai',
      text: `✅ ${t.officialRegisteredBanner}\n\nTracking ID: ${newProblem.id}\nDistrict: ${newProblem.district}\nCategory: ${newProblem.category}\nImpact: ${newProblem.impactScore}/100\nAssigned Hub: ${newProblem.solutionMatches?.[0]?.universityName || newProblem.suggestedUniversity || 'Assigned Innovation Hub'}`,
      action: {
        label: `${t.viewDetails} (${newProblem.id}) ⚡`,
        problemId: newProblem.id,
      },
    };

    setMessages((prev) => [...prev, confirmationMsg]);
  };

  // Local language detector helper
  // Local language detector helper
  const detectUserLanguage = (txt: string, currentContextLang?: 'hi' | 'hinglish' | 'en' | null): 'hi' | 'hinglish' | 'en' => {
    if (!txt) return currentContextLang || 'en';
    const lower = txt.toLowerCase().trim();

    // Explicit English
    if (
      /\b(speak|talk|reply|write|switch)\s+(in\s+)?english\b/i.test(lower) ||
      /\benglish\s+(please|only|me\s+bolo|me\s+batao|me\s+baat)\b/i.test(lower) ||
      /^english$/i.test(lower) ||
      lower.includes('english me bolo') ||
      lower.includes('english me batao')
    ) {
      return 'en';
    }

    // Explicit Hindi
    if (
      /\b(speak|talk|reply|write|switch)\s+(in\s+)?hindi\b/i.test(lower) ||
      /\bhindi\s+(please|only)\b/i.test(lower) ||
      /हिंदी में/i.test(txt) ||
      /^hindi$/i.test(lower) ||
      lower.includes('hindi me bolo') ||
      lower.includes('hindi me batao')
    ) {
      return 'hi';
    }

    // Explicit Hinglish
    if (
      /\b(speak|talk|reply|write|switch)\s+(in\s+)?hinglish\b/i.test(lower) ||
      /\bhinglish\s+(please|only)\b/i.test(lower) ||
      lower.includes('hinglish me') ||
      /^hinglish$/i.test(lower)
    ) {
      return 'hinglish';
    }

    // Devanagari script -> Hindi
    if (/[\u0900-\u097F]/.test(txt)) return 'hi';

    const strongHinglish = [
      'kya', 'nahi', 'nahin', 'nhi', 'samasya', 'dikkat', 'madad', 'sahayata',
      'hamare', 'hamara', 'hamari', 'mere', 'mera', 'meri', 'apne', 'apna', 'apni',
      'kaise', 'karo', 'karein', 'karna', 'kariye', 'batao', 'bataiye', 'boliye', 'bolo',
      'kharab', 'tuti', 'toota', 'toot', 'sadak', 'gaddha', 'gaddhe', 'paani', 'pani', 'bijli',
      'peene', 'gao', 'gaon', 'shahar', 'basti', 'tola', 'padhai', 'chhatra', 'bachhe',
      'chal', 'raha', 'rahi', 'rahe', 'hoga', 'hogi', 'hoge', 'hua', 'hui', 'hue',
      'kisan', 'fasal', 'sinchai', 'khet', 'kheti', 'khad', 'beej', 'aspataal',
      'bhejo', 'aata', 'aati', 'aate', 'jaata', 'jaati', 'jaate', 'mil', 'mila', 'mili',
      'dekh', 'dekho', 'dekhein', 'kuch', 'bahut', 'bohot', 'jyada', 'zyada', 'sirf'
    ];
    for (const w of strongHinglish) {
      if (new RegExp(`\\b${w}\\b`, 'i').test(lower)) return 'hinglish';
    }

    const generalHinglish = [
      'hai', 'hain', 'ho', 'tha', 'thi', 'the', 'gaya', 'gayi', 'gaye', 'aur',
      'par', 'mein', 'me', 'bhi', 'liye', 'wale', 'wali', 'kitna', 'kitne', 'kitni',
      'kyun', 'kaha', 'kahan', 'kab', 'yahan', 'wahan', 'ye', 'yeh', 'woh', 'wo', 'se', 'ko', 'ka', 'ke', 'ki'
    ];
    let count = 0;
    for (const w of generalHinglish) {
      if (new RegExp(`\\b${w}\\b`, 'i').test(lower)) count++;
    }
    if (count >= 2) return 'hinglish';

    if (currentContextLang) {
      if (currentContextLang === 'hi' && /[\u0900-\u097F]/.test(txt)) {
        return 'hi';
      }
      if (currentContextLang === 'hinglish') {
        const formalEnglishGrammar = ['what', 'why', 'where', 'how', 'when', 'should', 'could', 'would', 'the', 'is', 'are', 'was', 'were'];
        let engGrammarMatches = 0;
        for (const eg of formalEnglishGrammar) {
          if (new RegExp(`\\b${eg}\\b`, 'i').test(lower)) engGrammarMatches++;
        }
        if (engGrammarMatches <= 1 || count >= 1 || txt.split(/\s+/).length <= 6) {
          return 'hinglish';
        }
      }
      if (currentContextLang === 'en') {
        if (count === 0 && !/[\u0900-\u097F]/.test(txt)) {
          return 'en';
        }
      }
    }

    return 'en';
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');

    const currentLang = detectUserLanguage(text, conversationLang);
    setConversationLang(currentLang);

    // Case 1: Specific Tracking ID Pattern Query (e.g. JH-RAN-2026-0001)
    const detectedTrackingId = extractTrackingId(text);
    if (detectedTrackingId) {
      const foundProblem = problems.find(
        (p) => p.id.toLowerCase() === detectedTrackingId.toLowerCase() || p.id.includes(detectedTrackingId)
      );

      if (foundProblem) {
        const introText =
          currentLang === 'hi'
            ? `मास्टर AI ने ${foundProblem.id} का रिकॉर्ड प्राप्त किया है:`
            : currentLang === 'hinglish'
            ? `Master AI ne ${foundProblem.id} ka live record fetch kar liya hai:`
            : `Master AI has retrieved status records for ${foundProblem.id}:`;

        const aiReply: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: introText,
          trackedProblem: foundProblem,
          action: {
            label: `${t.viewDetails} 🔍`,
            problemId: foundProblem.id,
          },
        };
        setMessages((prev) => [...prev, aiReply]);
        return;
      } else {
        const notFoundText =
          currentLang === 'hi'
            ? `आईडी "${detectedTrackingId}" के साथ कोई सक्रिय समस्या नहीं मिली। कृपया ट्रैकिंग आईडी की जांच करें।`
            : currentLang === 'hinglish'
            ? `ID "${detectedTrackingId}" ke sath koi active challenge nahi mila. Kripya tracking ID check karein.`
            : `No active challenge found with ID "${detectedTrackingId}". Please check the ID or submit a new challenge.`;

        const aiReply: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: notFoundText,
        };
        setMessages((prev) => [...prev, aiReply]);
        return;
      }
    }

    // Case 2: Multi-Turn Conversational AI Engine (Gemini / Adaptive Multi-turn)
    // Gather conversation history for context (exclude initial welcome)
    const history = messages
      .filter((m) => m.id !== 'm-1' && m.text)
      .slice(-8)
      .map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: m.text }],
      }));

    try {
      const chatResponse = await apiClient.chatWithAi(text, history, {
        contextLanguage: currentLang,
        problemsCount: problems.length,
        userRole: currentUser?.role,
        userName: currentUser?.name,
      });

      if (chatResponse.detectedLanguage) {
        setConversationLang(chatResponse.detectedLanguage);
      }

      let action: ChatMessage['action'] | undefined = undefined;
      if (chatResponse.action) {
        action = {
          label: chatResponse.action.label,
          view: chatResponse.action.view,
          problemId: chatResponse.action.problemId,
        };
      }

      const aiReplyMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: chatResponse.reply,
        action,
      };
      setMessages((prev) => [...prev, aiReplyMsg]);
    } catch {
      // Direct, natural conversational fallback strictly in matched language without platform dumping
      let fallbackReply = '';
      if (currentLang === 'hi') {
        fallbackReply = 'समझ गया। कृपया बताएं कि यह समस्या झारखंड के किस जिले और गाँव/क्षेत्र में है, ताकि इसे संबंधित विभाग और विश्वविद्यालय को प्रेषित किया जा सके।';
      } else if (currentLang === 'hinglish') {
        fallbackReply = 'Samajh gaya. Kripya batayein ki ye Jharkhand ke kis district aur gaon/area me hai, taaki ise relevant department aur university team ko bheja ja sake.';
      } else {
        fallbackReply = 'Understood. Could you please specify which district and village or area in Jharkhand this is located in?';
      }

      const defaultAiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: fallbackReply,
      };
      setMessages((prev) => [...prev, defaultAiMsg]);
    }
  };

  return (
    <>
      {/* Floating Trigger Badge Button */}
      {/* Floating Compact Launcher */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-3 sm:right-5 z-30 h-11 w-11 md:w-auto md:px-4 rounded-full bg-[#006837] hover:bg-[#00522b] text-white shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center justify-center md:space-x-2 group cursor-pointer border border-emerald-500/30 touch-manipulation"
          aria-label={t.aiSahayakTitle}
          title={t.aiSahayakTitle}
        >
          <div className="relative flex items-center justify-center">
            <Bot className="w-5 h-5 md:w-4 md:h-4 text-emerald-100 group-hover:text-white transition" />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-300 ring-2 ring-[#006837] animate-pulse"></span>
          </div>
          <span className="hidden md:inline text-xs font-bold tracking-tight text-white">
            {t.aiSahayakBadge}
          </span>
        </button>
      )}

      {/* Chat Window Drawer */}
      {isOpen && (
        <div className="fixed inset-x-2 sm:inset-x-auto sm:right-6 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:bottom-6 z-50 w-auto sm:w-[420px] bg-white rounded-2xl shadow-2xl border border-slate-300 overflow-hidden flex flex-col h-[540px] max-h-[74vh] animate-in slide-in-from-bottom-3 duration-150">
          {/* Tricolor Accent Line */}
          <div className="flex h-1 w-full shrink-0">
            <div className="bg-[#FF9933] flex-1"></div>
            <div className="bg-white flex-1"></div>
            <div className="bg-[#138808] flex-1"></div>
          </div>

          {/* Official Header */}
          <div className="bg-[#006837] px-4 py-3 text-white flex items-center justify-between border-b border-emerald-800">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-white text-[#006837] flex items-center justify-center font-bold text-xs shadow-xs">
                <Bot className="w-4 h-4 text-[#006837]" />
              </div>
              <div>
                <h3 className="font-bold text-xs leading-tight text-white flex items-center space-x-1.5">
                  <span>{t.aiSahayakTitle}</span>
                </h3>
                <span className="text-[10px] text-emerald-100 block">
                  {t.aiSahayakHeaderSub}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-white/80 hover:text-white rounded hover:bg-black/10 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start space-x-2 ${
                  msg.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded shrink-0 flex items-center justify-center text-xs ${
                    msg.sender === 'ai'
                      ? 'bg-[#006837] text-white'
                      : 'bg-[#0b3c5d] text-white'
                  }`}
                >
                  {msg.sender === 'ai' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] rounded p-3 shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-[#0b3c5d] text-white'
                      : 'bg-white text-slate-800 border border-slate-300 space-y-2.5'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {/* MASTER AI PARSED COMPLAINT CARD */}
                  {msg.parsedComplaint && (
                    <div className="rounded border border-slate-300 bg-slate-50 p-3 space-y-2 mt-1 border-t-2 border-t-[#006837]">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#006837] flex items-center space-x-1">
                          <Sparkles className="w-3 h-3" />
                          <span>{t.aiUnderstandingTitle}</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          {msg.parsedComplaint.priority} Priority
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 text-xs leading-snug">
                          {msg.parsedComplaint.title}
                        </h4>
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                          <span className="bg-white text-slate-700 px-2 py-0.5 rounded border border-slate-200 flex items-center space-x-1">
                            <MapPin className="w-3 h-3 text-[#006837]" />
                            <span>{msg.parsedComplaint.village}, {msg.parsedComplaint.district}</span>
                          </span>
                          <span className="bg-white text-emerald-800 px-2 py-0.5 rounded border border-slate-200 font-semibold">
                            {t.estimatedImpact}: {msg.parsedComplaint.impactScore}/100 (~{msg.parsedComplaint.affectedPopulation} {t.citizensStudents})
                          </span>
                        </div>
                      </div>

                      {/* Root Causes */}
                      <div className="text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-200">
                        <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">
                          {t.probableRootCausesLabel}:
                        </span>
                        {msg.parsedComplaint.rootCauses.map((rc, idx) => (
                          <div key={idx} className="flex items-center justify-between text-[10px] text-slate-700">
                            <span>• {rc.cause}</span>
                            <span className="text-[#006837] font-mono font-bold">
                              {Math.round(rc.probability * 100)}%
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Matched University */}
                      {msg.parsedComplaint.matchedUniversity && (
                        <div className="flex items-center space-x-2 text-[10px] bg-emerald-50 p-2 rounded border border-emerald-200 text-emerald-900">
                          <GraduationCap className="w-4 h-4 text-[#006837] shrink-0" />
                          <div>
                            <span className="font-bold block text-slate-900">
                              {t.assignedRndHub}: {msg.parsedComplaint.matchedUniversity.universityName}
                            </span>
                            <span className="text-[10px] text-slate-600">
                              {msg.parsedComplaint.matchedUniversity.department} ({msg.parsedComplaint.matchedUniversity.matchScore}% {t.confidence})
                            </span>
                          </div>
                        </div>
                      )}

                      {/* ACTION: 1-Click File Challenge or Edit */}
                      {!msg.filedProblem ? (
                        <div className="pt-1 flex flex-col sm:flex-row gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleFileComplaintFromChat(
                                msg.id,
                                msg.parsedComplaint!,
                                msg.rawComplaintText || ''
                              )
                            }
                            className="flex-1 py-1.5 px-3 rounded bg-[#006837] hover:bg-[#00522b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t.submitChallenge}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveView('report');
                              setIsOpen(false);
                            }}
                            className="py-1.5 px-3 rounded bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-300 transition cursor-pointer"
                          >
                            {t.stepByStepWizard}
                          </button>
                        </div>
                      ) : (
                        <div className="p-2 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-1.5 text-emerald-800 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-[#006837]" />
                            <span>Registered as {msg.filedProblem.id}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              openProblemDetail(msg.filedProblem!.id);
                              setIsOpen(false);
                            }}
                            className="text-[#006837] hover:underline font-bold text-[11px] cursor-pointer"
                          >
                            View Live Status →
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TRACKED TICKET CARD */}
                  {msg.trackedProblem && (
                    <div className="rounded border border-slate-300 bg-white p-3 space-y-2 mt-1 border-t-2 border-t-[#0b3c5d]">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <span className="font-mono text-[#006837] font-bold text-xs">
                          {msg.trackedProblem.id}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-blue-100 text-[#0b3c5d] border border-blue-300">
                          Stage: {msg.trackedProblem.status}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900">
                        {msg.trackedProblem.title}
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center space-x-2">
                        <span>📍 {msg.trackedProblem.district}</span>
                        <span>•</span>
                        <span>👥 {msg.trackedProblem.supporters} Supporters</span>
                        <span>•</span>
                        <span>Impact: {msg.trackedProblem.impactScore}/100</span>
                      </div>
                      <div className="text-[10px] text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                        Latest Update: {msg.trackedProblem.timelineUpdates && msg.trackedProblem.timelineUpdates.length > 0 ? (msg.trackedProblem.timelineUpdates[msg.trackedProblem.timelineUpdates.length - 1]?.notes || 'Review in progress.') : 'Review in progress.'}
                      </div>
                    </div>
                  )}

                  {/* General Action Button */}
                  {msg.action && (
                    <button
                      onClick={() => {
                        if (msg.action?.problemId) {
                          openProblemDetail(msg.action.problemId);
                          setIsOpen(false);
                        } else if (msg.action?.view) {
                          setActiveView(msg.action.view);
                          setIsOpen(false);
                        }
                      }}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded bg-emerald-50 hover:bg-emerald-100 text-[#006837] font-bold text-xs transition cursor-pointer border border-emerald-300"
                    >
                      <span>{msg.action.label}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Chips */}
          <div className="px-3 py-2 bg-slate-100/90 border-t border-slate-200 overflow-x-auto flex items-center space-x-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1 flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>{activeChatLang === 'hi' ? 'सुझाव:' : activeChatLang === 'hinglish' ? 'Try karein:' : 'Try:'}</span>
            </span>
            {quickPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(prompt)}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 border border-slate-200 text-[10px] font-medium transition shrink-0 cursor-pointer shadow-2xs"
              >
                {prompt.length > 35 ? prompt.slice(0, 35) + '...' : prompt}
              </button>
            ))}
          </div>

          {/* Input Footer with Microphone */}
          <div className="p-3 bg-white border-t border-slate-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center space-x-2"
            >
              {/* Mic Button */}
              <button
                type="button"
                onClick={toggleListening}
                className={`p-2.5 rounded-xl transition cursor-pointer flex items-center justify-center ${
                  isListening
                    ? 'bg-red-600 text-white animate-pulse ring-2 ring-red-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
                title={isListening ? 'Listening... click to stop' : 'Click to speak your problem'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  isListening
                    ? (language === 'hi' ? '🎙️ सुन रहे हैं... समस्या बताएं' : language === 'hinglish' ? '🎙️ Listening... Problem batayein abhi' : '🎙️ Listening... Speak your challenge now')
                    : t.problemPlaceholder
                }
                className="flex-1 p-2.5 text-xs bg-slate-50 border border-slate-300 rounded focus:outline-hidden focus:ring-2 focus:ring-[#006837] focus:bg-white text-slate-900"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim()}
                className="p-2.5 bg-[#006837] hover:bg-[#00522b] disabled:opacity-40 text-white rounded transition cursor-pointer shadow-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
