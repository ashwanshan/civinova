import dotenv from 'dotenv';
dotenv.config();

import { Problem, InnovationSubmission, InnovationAiAnalysis } from '../../frontend/types';
// Fallback: import masterAiEngine deterministic parser and validator
import { parseComplaintText, validateProblemCompleteness } from '../../frontend/utils/masterAiEngine';
import { normalizeDepartmentKey } from '../database/db';

export interface StructuredAiAnalysis {
  title: string;
  category: string;
  subcategory: string;
  summary: string;
  district: string;
  village: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  impactScore: number;
  affectedPopulation: number;
  rootCauses: { cause: string; probability: number }[];
  suggestedSolutions: string[];
  relevantDomain: string;
  requiredExpertise: string[];
  suggestedOrganizations: {
    name: string;
    department: string;
    matchScore: number;
    reason: string;
  }[];
  // Dual-Track Resolution Fields
  isPhysicalCivicIssue: boolean;
  assignedAuthority: string;
  authorityDepartment: string;
  authorityActionRequired: string;
  authorityExpectedResolution: string;
  isRdSolutionUseful: boolean;
  suggestedTechnologySolutions: string[];
  // Scientist R&D Track Fields
  isScientistRdEligible?: boolean;
  requiredResearchExpertise?: string[];
  scientistRdRecommendation?: string;
  confidence: number;
  aiEngineUsed: 'Gemini-LLM' | 'Multilingual-NLP-Heuristic';
  // Geo-Jurisdiction & Multi-Issue Fields
  departmentId?: string;
  departmentName?: string;
  zoneId?: string;
  areaId?: string;
  multiIssue?: boolean;
  secondaryTasks?: {
    category: string;
    subcategory: string;
    departmentId: string;
    departmentName: string;
    priority: 'Critical' | 'High' | 'Medium' | 'Low';
    title: string;
    description: string;
  }[];
  reason?: string;
  // Validation Flags
  isValid?: boolean;
  isComplete?: boolean;
  validationError?: string;
}

export class AiService {
  static async analyze(
    rawText: string,
    overrides?: { district?: string; village?: string; language?: string }
  ): Promise<StructuredAiAnalysis> {
    const userLang = overrides?.language === 'hi' ? 'hi' : overrides?.language === 'hinglish' ? 'hinglish' : 'en';

    // 0. Strict Completeness & Meaningfulness Validation
    const completeness = validateProblemCompleteness(rawText);
    if (!completeness.isValid) {
      return {
        title: 'Incomplete Problem Report',
        category: 'Other',
        subcategory: 'Incomplete Problem Report',
        summary: completeness.reason || 'The submitted problem statement is incomplete or lacks sufficient detail to diagnose or route.',
        district: overrides?.district || 'Not provided',
        village: overrides?.village || 'Not provided',
        priority: 'Low',
        severity: 'Low',
        impactScore: 10,
        affectedPopulation: 0,
        rootCauses: [],
        suggestedSolutions: [],
        relevantDomain: 'General Civic Administration',
        requiredExpertise: [],
        suggestedOrganizations: [], // ZERO university matches for incomplete/invalid reports
        isPhysicalCivicIssue: false,
        assignedAuthority: '',
        authorityDepartment: 'District Administrative & Civic Registry',
        authorityActionRequired: 'Please provide a complete description with specific problem and location details.',
        authorityExpectedResolution: 'Pending Problem Details',
        isRdSolutionUseful: false, // ZERO R&D consideration for incomplete statements
        suggestedTechnologySolutions: [],
        isScientistRdEligible: false,
        requiredResearchExpertise: [],
        confidence: 0,
        aiEngineUsed: 'Multilingual-NLP-Heuristic',
        isValid: false,
        isComplete: false,
        validationError: completeness.reason,
      };
    }

    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      try {
        const langInstruction = userLang === 'hi' 
          ? `IMPORTANT LANGUAGE REQUIREMENT:
The user selected Hindi. All user-facing generated text ("title", "subcategory", "summary", "rootCauses", "suggestedSolutions", "authorityActionRequired", "authorityExpectedResolution", "suggestedTechnologySolutions", "reason", "scientistRdRecommendation") MUST be generated in natural Hindi (Devanagari script).
Keep proper names (e.g., CiviNova, BIT Mesra, NIT Jamshedpur, IIT ISM Dhanbad, RCD, JBVNL) unchanged. Do NOT mix Hindi and English randomly. Category must remain one of the exact canonical category names in English: Roads & Transport | Water & Sanitation | Healthcare | Education | Energy | Environment | Agriculture | Digital/Public Services | Livelihood | Accessibility | Women & Child Welfare | Rural Development | Other.`
          : userLang === 'hinglish'
          ? `IMPORTANT LANGUAGE REQUIREMENT:
The user selected Hinglish. All user-facing generated text ("title", "subcategory", "summary", "rootCauses", "suggestedSolutions", "authorityActionRequired", "authorityExpectedResolution", "suggestedTechnologySolutions", "reason", "scientistRdRecommendation") MUST be generated in natural conversational Hinglish (Roman script, e.g. "School road par waterlogging aur gaddhe").
Keep proper names (e.g., CiviNova, BIT Mesra, NIT Jamshedpur, IIT ISM Dhanbad, RCD, JBVNL) unchanged. Do NOT use Devanagari script. Category must remain one of the exact canonical category names in English: Roads & Transport | Water & Sanitation | Healthcare | Education | Energy | Environment | Agriculture | Digital/Public Services | Livelihood | Accessibility | Women & Child Welfare | Rural Development | Other.`
          : `IMPORTANT LANGUAGE REQUIREMENT:
The user selected English. All user-facing generated text ("title", "subcategory", "summary", "rootCauses", "suggestedSolutions", "authorityActionRequired", "authorityExpectedResolution", "suggestedTechnologySolutions", "reason", "scientistRdRecommendation") MUST be generated in clear English.`;

        const prompt = `You are the AI understanding and multi-track routing engine for CiviNova (Independent Societal Challenge and Innovation Platform).
Analyze the citizen's input in Hindi, Hinglish, English, or Indian regional languages.

CRITICAL CIVIC VALIDATION RULE:
First, determine whether the input is a genuine public infrastructure, municipal, environmental, agricultural, health, educational, or community problem (isValidCivicProblem: true).
Examples of VALID civic problems: pothole, damaged road, water supply shortage, broken handpump, clogged sewer, overflowing drain, uncollected garbage, illegal waste dumping, power cut, transformer damage, broken streetlight, lack of school classrooms, clinic medicine shortage.
Examples of INVALID / NON-CIVIC input:
- Recipes / cooking instructions (e.g. how to bake a cake, make tea)
- Homework / academic / programming questions (e.g. write python code)
- Pure jokes, comedy, entertainment (e.g. knock knock, tell me a joke)
- Surreal nonsense (e.g. blue elephants dancing on the moon)
- Financial / cryptocurrency / commercial spam (e.g. earn 5000 dollars, click here)
- Personal relationship advice or casual chitchat (e.g. how are you, dating advice)
If the input is invalid, set isValidCivicProblem: false, isSpamOrIrrelevant: true, and provide a clear user-facing validationError and rewriteGuidance.

A valid citizen-reported problem must be intelligently routed through:

1. AUTHORITY / GROUND IMPLEMENTATION TRACK:
- For every physical, civic, municipal, or ground-level issue (e.g. pothole/road damage, water leakage, sewer, transformer/electricity, school building repair, clinic health supply), the authority track is MANDATORY.
- The authority is responsible for physical ground-level resolution.
- Identify the real statutory local authority (e.g., Road Construction Department (RCD) / Urban Local Body (RMC) for roads/potholes, Drinking Water & Sanitation Department (DWSD) for water/sewer, Jharkhand Bijli Vitran Nigam Ltd (JBVNL) for electricity, District Education Office (DEO) for school infra, District Health Society for health clinics, Pollution Control Board for waste/pollution).
- Specify the concrete physical action required (e.g., "Pothole cold-mix asphalt filling, compaction, and clearing side-drain culvert").
- State realistic expected ground resolution timeframe (e.g., "7-14 Days", "48-72 Hours").

2. UNIVERSITY / R&D INNOVATION TRACK:
- Universities, labs, and student innovators design software, hardware, AI, IoT, or engineering models.
- Determine if an R&D solution is useful (isRdSolutionUseful: true/false).
- Provide suggested technology solutions (e.g., AI/IoT/software directions).
- Recommend relevant universities/labs and required academic expertise.

3. VERIFIED SCIENTIST & RESEARCH LAB R&D TRACK:
- If the problem involves complex environmental contamination, mining activities (coal dust, overburden runoff, fly ash, silicosis, respiratory disease clusters, heavy metal/arsenic/lead/uranium exposure, acid mine drainage, water table toxicity), advanced epidemiological patterns, or specialized scientific challenges, classify isScientistRdEligible: true.
- Extract requiredResearchExpertise (e.g. ['Environmental Engineering', 'Pulmonology & Respiratory Health', 'Hydrology & Water Toxicology', 'Heavy Metal Bioremediation']).
- Provide scientistRdRecommendation describing the specialized scientific research track.

${langInstruction}

Citizen text: "${rawText}"

Required JSON structure:
{
  "isValidCivicProblem": boolean,
  "isSpamOrIrrelevant": boolean,
  "validationError": "Clear user-facing explanation if invalid, else null",
  "rewriteGuidance": "Clear rewrite instructions for the citizen if invalid, else null",
  "title": "Clear, citizen-friendly problem title (under 80 chars)",
  "category": "One of: Roads & Transport | Water & Sanitation | Healthcare | Education | Energy | Environment | Agriculture | Digital/Public Services | Livelihood | Accessibility | Women & Child Welfare | Rural Development | Other",
  "subcategory": "Specific descriptive subcategory",
  "department_id": "One of: PWD | TRAFFIC_TRANSPORT | MUNICIPAL | WATER_SUPPLY | DRAINAGE_SEWERAGE | SANITATION_WASTE | ELECTRICAL_STREET_LIGHTING | HORTICULTURE_PARKS | ENVIRONMENT | ANIMAL_CONTROL | BUILDING_TOWN_PLANNING | ENCROACHMENT | POLICE | FIRE_EMERGENCY | HEALTH | PEST_VECTOR_CONTROL | COMMERCIAL_LICENSING | SIGNAGE_ROAD_SAFETY | PROPERTY_REVENUE | CITIZEN_SERVICES | TELECOM_DIGITAL | EDUCATION | HOUSING_COMMUNITY | SPORTS_RECREATION | PARKING | SMART_MOBILITY | DISASTER",
  "zone": "Identified zone/city name (e.g. Noida, Ranchi, Dhanbad) or null",
  "area": "Identified locality, sector, or ward (e.g. Sector 62, Doranda, Bariatu) or null",
  "multiIssue": boolean,
  "secondaryTasks": [{"category": "Secondary category", "subcategory": "Secondary issue", "department_id": "Department Code", "department_name": "Department Name", "priority": "Critical | High | Medium | Low", "title": "Sub-task title", "description": "Sub-task description"}],
  "reason": "Clear 1-sentence explanation of civic classification and routing recommendation",
  "summary": "2-sentence clear citizen-friendly summary describing the problem and how it affects citizens",
  "district": "Identified district name (e.g. Ranchi) or 'Not provided' if unknown",
  "village": "Village, ward, or locality mentioned or 'Not provided'",
  "priority": "Critical | High | Medium | Low",
  "severity": "Critical | High | Medium | Low",
  "impactScore": number between 10 and 99 reflecting severity and human impact,
  "affectedPopulation": estimated integer citizens or 0 if unknown,
  "rootCauses": [{"cause": "Clear probable root cause", "probability": 0.0-1.0}],
  "isPhysicalCivicIssue": boolean (true for road, water, electricity, sanitation, physical school/hospital repairs),
  "assignedAuthority": "Statutory Implementing Authority Name (e.g. 'Road Construction Department (RCD) & Ranchi Municipal Corporation')",
  "authorityDepartment": "Department Name (e.g. 'Engineering & Road Maintenance Wing')",
  "authorityActionRequired": "Specific ground physical repair action",
  "authorityExpectedResolution": "Expected timeframe (e.g. '7-14 Days')",
  "isRdSolutionUseful": boolean (true if AI, IoT, engineering, or software solution is useful),
  "suggestedTechnologySolutions": ["Specific technology/AI/IoT solution 1", "Specific technology/AI/IoT solution 2"],
  "suggestedSolutions": ["Solution direction 1", "Solution direction 2"],
  "relevantDomain": "Primary academic/engineering domain",
  "requiredExpertise": ["Expertise area 1", "Expertise area 2"],
  "suggestedOrganizations": [{"name": "Relevant university or research lab (e.g. BIT Mesra, NIT Jamshedpur, IIT ISM Dhanbad)", "department": "Department", "matchScore": 85-98, "reason": "Why this institution has the technical R&D capability"}],
  "isScientistRdEligible": boolean,
  "requiredResearchExpertise": ["Scientific discipline 1", "Scientific discipline 2"],
  "scientistRdRecommendation": "Explanation of scientific research opportunity",
  "confidence": 0.85-0.99
}`;

        const candidateModels = ['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-2.0-flash'];
        let response: Response | null = null;
        for (const model of candidateModels) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 12000);
            const res = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: {
                    temperature: 0.2,
                    responseMimeType: 'application/json',
                  },
                }),
                signal: controller.signal,
              }
            );
            clearTimeout(timeout);
            if (res.ok) {
              response = res;
              break;
            }
          } catch {
            // try next model
          }
        }

        if (response && response.ok) {
          const data: any = await response.json();
          const candidateText =
            data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            const parsed = JSON.parse(candidateText.trim());

            if (parsed.isValidCivicProblem === false || parsed.isSpamOrIrrelevant === true) {
              return {
                title: 'Invalid or Non-Civic Input',
                category: 'Other',
                subcategory: 'Non-Civic / Irrelevant Submission',
                summary: parsed.validationError || 'The submitted text does not describe an actual public infrastructure or civic issue.',
                district: overrides?.district || 'Not provided',
                village: overrides?.village || 'Not provided',
                priority: 'Low',
                severity: 'Low',
                impactScore: 0,
                affectedPopulation: 0,
                rootCauses: [],
                suggestedSolutions: [],
                relevantDomain: 'Non-Civic Content',
                requiredExpertise: [],
                suggestedOrganizations: [],
                isPhysicalCivicIssue: false,
                assignedAuthority: '',
                authorityDepartment: '',
                authorityActionRequired: '',
                authorityExpectedResolution: '',
                isRdSolutionUseful: false,
                suggestedTechnologySolutions: [],
                isScientistRdEligible: false,
                requiredResearchExpertise: [],
                confidence: 0,
                aiEngineUsed: 'Gemini-LLM',
                isValid: false,
                isComplete: false,
                validationError: parsed.validationError || 'Please describe an actual community infrastructure or civic problem.',
              };
            }

            const deptId = normalizeDepartmentKey(parsed.department_id || parsed.authorityDepartment || parsed.category || '');
            const multiIssue = Boolean(parsed.multiIssue && Array.isArray(parsed.secondaryTasks) && parsed.secondaryTasks.length > 0);

            return {
              title: parsed.title,
              category: parsed.category,
              subcategory: parsed.subcategory,
              summary: parsed.summary,
              district: overrides?.district || parsed.district || 'Not provided',
              village: overrides?.village || parsed.area || parsed.village || 'Not provided',
              priority: parsed.priority || parsed.severity || 'High',
              severity: parsed.severity || parsed.priority || 'High',
              impactScore: parsed.impactScore || 75,
              affectedPopulation: parsed.affectedPopulation || 0,
              rootCauses: parsed.rootCauses || [],
              suggestedSolutions: parsed.suggestedSolutions || [
                'Technical feasibility study',
                'Community consultation and requirements definition',
                'Pilot prototyping and field testing',
              ],
              relevantDomain: parsed.relevantDomain || 'Societal Innovation & Engineering',
              requiredExpertise: parsed.requiredExpertise || [],
              suggestedOrganizations: parsed.suggestedOrganizations || [],
              isPhysicalCivicIssue: parsed.isPhysicalCivicIssue !== undefined ? Boolean(parsed.isPhysicalCivicIssue) : true,
              assignedAuthority: parsed.assignedAuthority || 'Local Implementing Authority & District Administration',
              authorityDepartment: parsed.authorityDepartment || 'Municipal & Civil Works Department',
              authorityActionRequired: parsed.authorityActionRequired || 'Conduct on-site engineering assessment and execute physical repairs.',
              authorityExpectedResolution: parsed.authorityExpectedResolution || '7-14 Days',
              isRdSolutionUseful: parsed.isRdSolutionUseful !== undefined ? Boolean(parsed.isRdSolutionUseful) : true,
              suggestedTechnologySolutions: parsed.suggestedTechnologySolutions || [
                'AI computer-vision damage detection and geospatial mapping',
                'IoT sensory telemetry and automated maintenance alerts',
              ],
              isScientistRdEligible: parsed.isScientistRdEligible !== undefined ? Boolean(parsed.isScientistRdEligible) : false,
              requiredResearchExpertise: parsed.requiredResearchExpertise || [],
              scientistRdRecommendation: parsed.scientistRdRecommendation,
              confidence: parsed.confidence || 0.95,
              departmentId: deptId || 'MUNICIPAL',
              departmentName: parsed.authorityDepartment || 'Municipal Corporation',
              zoneId: parsed.zone || overrides?.district,
              areaId: parsed.area || overrides?.village,
              multiIssue,
              secondaryTasks: multiIssue ? parsed.secondaryTasks.map((t: any) => ({
                category: t.category || 'Civic Infrastructure',
                subcategory: t.subcategory || 'Ground Repair',
                departmentId: normalizeDepartmentKey(t.department_id || t.departmentId || 'MUNICIPAL'),
                departmentName: t.department_name || t.departmentName || 'Responsible Department',
                priority: t.priority || 'High',
                title: t.title || 'Department Sub-Task',
                description: t.description || '',
              })) : undefined,
              reason: parsed.reason || 'Semantic AI classification into civic jurisdiction.',
              aiEngineUsed: 'Gemini-LLM',
              isValid: true,
              isComplete: true,
            };
          }
        }
      } catch {
        // Fallback to deterministic NLP if Gemini network/parsing errors occur
      }
    }

    // Deterministic Multilingual NLP fallback
    const heuristic = parseComplaintText(rawText, undefined, overrides?.district, userLang);
    return {
      title: heuristic.title,
      category: heuristic.category,
      subcategory: heuristic.subcategory,
      summary: heuristic.summary,
      district: overrides?.district || heuristic.district,
      village: overrides?.village || heuristic.village,
      priority: heuristic.priority,
      severity: heuristic.priority,
      impactScore: heuristic.impactScore,
      affectedPopulation: heuristic.affectedPopulation,
      rootCauses: heuristic.rootCauses,
      suggestedSolutions: heuristic.suggestedSolutionAreas || [
        'Drainage & infrastructural improvement',
        'Direct stakeholder engagement',
        'Rapid pilot deployment',
      ],
      relevantDomain: heuristic.domain,
      requiredExpertise: heuristic.required_expertise,
      suggestedOrganizations: heuristic.matchedUniversity
        ? [
            {
              name: heuristic.matchedUniversity.universityName,
              department: heuristic.matchedUniversity.department,
              matchScore: heuristic.matchedUniversity.matchScore,
              reason: heuristic.matchedUniversity.reason,
            },
          ]
        : [],
      isPhysicalCivicIssue: heuristic.isPhysicalCivicIssue,
      assignedAuthority: heuristic.assignedAuthority,
      authorityDepartment: heuristic.authorityDepartment,
      authorityActionRequired: heuristic.authorityActionRequired,
      authorityExpectedResolution: heuristic.authorityExpectedResolution,
      isRdSolutionUseful: heuristic.isRdSolutionUseful,
      suggestedTechnologySolutions: heuristic.suggestedTechnologySolutions,
      isScientistRdEligible: heuristic.isScientistRdEligible,
      requiredResearchExpertise: heuristic.requiredResearchExpertise,
      scientistRdRecommendation: heuristic.scientistRdRecommendation,
      confidence: heuristic.confidence || 0.88,
      departmentId: heuristic.departmentId || normalizeDepartmentKey(heuristic.category),
      departmentName: heuristic.departmentName || heuristic.authorityDepartment || 'Municipal Corporation',
      zoneId: heuristic.zone || overrides?.district,
      areaId: heuristic.area || heuristic.village,
      multiIssue: Boolean(heuristic.multiIssue),
      secondaryTasks: heuristic.secondaryTasks,
      reason: heuristic.reason || 'Heuristic classified civic problem',
      aiEngineUsed: 'Multilingual-NLP-Heuristic',
      isValid: heuristic.isValid !== false,
      isComplete: heuristic.isComplete !== false,
      validationError: heuristic.validationReason,
    };
  }

  // Evaluate Proposed Innovation against Challenge using Gemini AI
  static async evaluateInnovation(
    challenge: Problem,
    innovation: Partial<InnovationSubmission>,
    userLang: 'en' | 'hi' | 'hinglish' = 'en'
  ): Promise<InnovationAiAnalysis> {
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      try {
        const langInstruction =
          userLang === 'hi'
            ? 'All user-facing explanations ("matchExplanation", "similarSolutionAwareness", "prototypeScope") MUST be in natural Hindi (Devanagari script). Keep proper nouns (e.g., CiviNova, BIT Mesra, NIT Jamshedpur, IIT, IoT, AI, GitHub, Python) unchanged.'
            : userLang === 'hinglish'
            ? 'All user-facing explanations ("matchExplanation", "similarSolutionAwareness", "prototypeScope") MUST be in natural conversational Hinglish (Roman script). Keep proper nouns unchanged.'
            : 'All user-facing explanations MUST be in clear English.';

        const prompt = `You are the AI Innovation Evaluator for CiviNova (Independent Societal Challenge and Innovation Platform).
Analyze a student or university researcher's proposed technology/software/AI/IoT innovation for a real civic challenge in Jharkhand, India.

CRITICAL RULES:
- The challenge was reported by a community member.
- The student/innovator is proposing a technical (software, hardware, AI, IoT, engineering, or research) prototype.
- Students are NOT responsible for physical road/pipe repairs (statutory authorities handle physical repairs).
- Calculate an explainable "AI Innovation Match Score" between 60 and 98 based on:
  1. Problem Relevance (60-99)
  2. Technical Feasibility (60-98)
  3. Potential Impact (60-99)
- Do NOT fabricate facts, false citations, or imaginary deployed systems.
- Highlight required academic expertise and complementary technologies.
- Suggest 2-3 relevant premier Indian universities or labs that could mentor or incubate this (e.g. BIT Mesra, NIT Jamshedpur, IIT ISM Dhanbad, IISc Bangalore, IIT Bombay, etc.).

${langInstruction}

CHALLENGE CONTEXT:
- Title: ${challenge.title}
- Category: ${challenge.category}
- District: ${challenge.district}
- Summary: ${challenge.aiAnalysis?.summary || challenge.description}
- Ground Track Authority: ${challenge.assignedAuthority || 'Local Authority'}
- Suggested Tech Directions: ${(challenge.suggestedTechnologySolutions || []).join(', ')}

PROPOSED INNOVATION:
- Title: ${innovation.title || 'Civic Innovation'}
- Problem Understanding: ${innovation.problemUnderstanding || ''}
- Proposed Solution: ${innovation.proposedSolution || ''}
- Technology Used: ${Array.isArray(innovation.technologyUsed) ? innovation.technologyUsed.join(', ') : (innovation.technologyUsed || 'Not specified')}
- Expected Impact: ${innovation.expectedImpact || 'Societal improvement'}
- Author Institution: ${innovation.authorInstitution || 'Student Innovator'}

Return ONLY valid JSON with this exact structure:
{
  "problemRelevance": integer between 65 and 99,
  "technicalFeasibility": integer between 65 and 98,
  "potentialImpact": integer between 65 and 99,
  "aiMatchScore": integer composite between 65 and 98,
  "requiredExpertise": ["Expertise 1", "Expertise 2", "Expertise 3"],
  "suggestedTechnologies": ["Tech 1", "Tech 2", "Tech 3"],
  "possibleUniversityMatches": ["Institution 1", "Institution 2"],
  "similarSolutionAwareness": "1-sentence noting similar open-source or existing technological paradigms",
  "prototypeScope": "1-sentence defining practical scope of the MVP/prototype",
  "matchExplanation": "2-sentence clear explanation of why this innovation is a strong match for this challenge"
}`;

        const candidateModels = ['gemini-3.1-flash-lite', 'gemini-3.6-flash', 'gemini-flash-latest'];
        for (const model of candidateModels) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 12000);
            const res = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: {
                    temperature: 0.2,
                    responseMimeType: 'application/json',
                  },
                }),
                signal: controller.signal,
              }
            );
            clearTimeout(timeout);
            if (res.ok) {
              const data: any = await res.json();
              const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
              if (candidateText) {
                const parsed = JSON.parse(candidateText.trim());
                return {
                  problemRelevance: parsed.problemRelevance || 88,
                  technicalFeasibility: parsed.technicalFeasibility || 84,
                  potentialImpact: parsed.potentialImpact || 90,
                  requiredExpertise: parsed.requiredExpertise || ['Software Engineering', 'Sensors & IoT', 'Civil Tech'],
                  suggestedTechnologies: parsed.suggestedTechnologies || (Array.isArray(innovation.technologyUsed) ? innovation.technologyUsed : ['AI', 'Mobile App', 'Edge Computing']),
                  possibleUniversityMatches: parsed.possibleUniversityMatches || ['BIT Mesra Innovation Lab', 'NIT Jamshedpur'],
                  similarSolutionAwareness: parsed.similarSolutionAwareness || 'Aligns with modern smart civic monitoring and public telemetry paradigms.',
                  prototypeScope: parsed.prototypeScope || 'Functional software prototype with sensor telemetry and citizen feedback dashboard.',
                  aiMatchScore: parsed.aiMatchScore || Math.round(((parsed.problemRelevance || 88) + (parsed.technicalFeasibility || 84) + (parsed.potentialImpact || 90)) / 3),
                  matchExplanation: parsed.matchExplanation || 'Directly addresses the root cause reported in this challenge with an actionable, scalable technological intervention.',
                };
              }
            }
          } catch {
            // try next model
          }
        }
      } catch (err) {
        console.warn('Gemini Innovation Evaluation failed, using deterministic evaluation:', err);
      }
    }

    return this.deterministicInnovationEvaluation(challenge, innovation, userLang);
  }

  // Deterministic Fallback for Innovation Evaluation
  private static deterministicInnovationEvaluation(
    challenge: Problem,
    innovation: Partial<InnovationSubmission>,
    userLang: 'en' | 'hi' | 'hinglish' = 'en'
  ): InnovationAiAnalysis {
    const text = `${innovation.title || ''} ${innovation.proposedSolution || ''} ${innovation.problemUnderstanding || ''}`.toLowerCase();
    const techList = Array.isArray(innovation.technologyUsed) ? innovation.technologyUsed : (typeof innovation.technologyUsed === 'string' ? [innovation.technologyUsed] : []);

    // Calculate domain relevance score
    let relevance = 86;
    if (text.includes('ai') || text.includes('iot') || text.includes('sensor') || text.includes('vision') || text.includes('app') || text.includes('detect')) {
      relevance += 6;
    }
    if (text.includes(challenge.category.toLowerCase().slice(0, 5))) {
      relevance += 4;
    }
    relevance = Math.min(96, Math.max(75, relevance));

    let feasibility = 84;
    if (techList.length > 0) feasibility += 4;
    if (innovation.prototypeUrl) feasibility += 5;
    feasibility = Math.min(94, Math.max(70, feasibility));

    const impact = Math.min(95, Math.max(78, Math.round((challenge.impactScore || 75) * 0.9 + 10)));
    const aiMatchScore = Math.round(relevance * 0.4 + feasibility * 0.35 + impact * 0.25);

    const expertise = challenge.requiredExpertise && challenge.requiredExpertise.length > 0
      ? challenge.requiredExpertise
      : ['AI & Computer Vision', 'Sensors & IoT Telemetry', 'Civic Data Architecture'];

    const suggestedTech = challenge.suggestedTechnologySolutions && challenge.suggestedTechnologySolutions.length > 0
      ? challenge.suggestedTechnologySolutions
      : ['Edge-AI Telemetry', 'Geospatial Web Dashboard', 'Automated Alert Pipeline'];

    const partnerUniv = challenge.assignedUniversity || 'BIT Mesra (Innovation Cell)';

    const matchExplanation =
      userLang === 'hi'
        ? `यह नवाचार ${challenge.district} की इस समस्या के मूल कारणों को लक्षित करता है और स्केलेबल तकनीकी प्रोटोटाइप प्रदान करता है।`
        : userLang === 'hinglish'
        ? `Yeh innovation ${challenge.district} ke is issue ke root cause ko efficiently address karta hai aur scalable tech solution provide karta hai.`
        : `This innovation directly addresses the core operational breakdown of the challenge with a high-feasibility technological intervention.`;

    const similarSolutionAwareness =
      userLang === 'hi'
        ? 'खुले मानक ओपन-सोर्स IoT और स्मार्ट नागरिक निगरानी प्रोटोकॉल के अनुरूप।'
        : userLang === 'hinglish'
        ? 'Open-source IoT aur smart civic telemetry protocols ke sath aligned hai.'
        : 'Aligns with modern open-source civic telemetry and predictive sensing architectures.';

    const prototypeScope =
      userLang === 'hi'
        ? 'सॉफ्टवेयर डैशबोर्ड, मोबाइल डेटा संकलन और वास्तविक समय स्थिति ट्रैकिंग।'
        : userLang === 'hinglish'
        ? 'Working software MVP with simulated sensor feed and stakeholder alert dashboard.'
        : 'Working software MVP with simulated sensor feed and stakeholder alert dashboard.';

    return {
      problemRelevance: relevance,
      technicalFeasibility: feasibility,
      potentialImpact: impact,
      requiredExpertise: expertise,
      suggestedTechnologies: suggestedTech,
      possibleUniversityMatches: [partnerUniv],
      similarSolutionAwareness,
      prototypeScope,
      aiMatchScore,
      matchExplanation,
    };
  }

  // 3. Language Detection Engine & Explicit Switch Recognizer
  static isExplicitLanguageSwitch(text: string): 'hi' | 'hinglish' | 'en' | null {
    if (!text || typeof text !== 'string') return null;
    const lower = text.trim().toLowerCase();

    // Explicit English
    if (
      /\b(speak|talk|reply|write|switch)\s+(in\s+)?english\b/i.test(lower) ||
      /\benglish\s+(please|only|me\s+bolo|me\s+batao|me\s+baat|me\s+samjhao)\b/i.test(lower) ||
      /^english$/i.test(lower) ||
      /^english\s+please$/i.test(lower) ||
      lower.includes('english me bolo') ||
      lower.includes('english me batao') ||
      lower.includes('english me baat')
    ) {
      return 'en';
    }

    // Explicit Hindi (Devanagari)
    if (
      /\b(speak|talk|reply|write|switch)\s+(in\s+)?hindi\b/i.test(lower) ||
      /\bhindi\s+(please|only)\b/i.test(lower) ||
      /हिंदी में/i.test(text) ||
      /^hindi$/i.test(lower) ||
      lower.includes('hindi me bolo') ||
      lower.includes('hindi me batao') ||
      lower.includes('hindi me baat')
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

    return null;
  }

  static detectLanguage(text: string, contextLanguage?: 'hi' | 'hinglish' | 'en'): 'hi' | 'hinglish' | 'en' {
    if (!text || typeof text !== 'string') return contextLanguage || 'en';
    const trimmed = text.trim();
    if (!trimmed) return contextLanguage || 'en';

    // 1. Explicit switch request takes absolute precedence
    const explicit = this.isExplicitLanguageSwitch(trimmed);
    if (explicit) return explicit;

    // 2. Devanagari Script -> Pure Hindi
    if (/[\u0900-\u097F]/.test(trimmed)) {
      return 'hi';
    }

    const lower = trimmed.toLowerCase();

    // 3. Strong Hinglish vocabulary
    const strongHinglish = [
      'kya', 'nahi', 'nahin', 'nhi', 'samasya', 'dikkat', 'madad', 'sahayata',
      'hamare', 'hamara', 'hamari', 'mere', 'mera', 'meri', 'apne', 'apna', 'apni',
      'kaise', 'karo', 'karein', 'karna', 'kariye', 'batao', 'bataiye', 'boliye', 'bolo',
      'kharab', 'tuti', 'toota', 'toot', 'sadak', 'gaddha', 'gaddhe', 'paani', 'pani', 'bijli',
      'peene', 'gao', 'gaon', 'shahar', 'basti', 'tola', 'padhai', 'chhatra', 'bachhe', 'bachho',
      'bachhon', 'chal', 'raha', 'rahi', 'rahe', 'hoga', 'hogi', 'hoge', 'hua', 'hui', 'hue',
      'kisan', 'fasal', 'sinchai', 'khet', 'kheti', 'khad', 'beej', 'dawai', 'aspataal',
      'bhejo', 'aata', 'aati', 'aate', 'jaata', 'jaati', 'jaate', 'mil', 'mila', 'mili', 'mile',
      'dekh', 'dekho', 'dekhein', 'kuch', 'bahut', 'bohot', 'jyada', 'zyada', 'sirf', 'thoda'
    ];

    for (const word of strongHinglish) {
      if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
        return 'hinglish';
      }
    }

    // 4. General Hinglish grammatical particles
    const generalHinglish = [
      'hai', 'hain', 'ho', 'tha', 'thi', 'the', 'gaya', 'gayi', 'gaye', 'aur',
      'par', 'mein', 'me', 'bhi', 'liye', 'wale', 'wali', 'kitna', 'kitne', 'kitni',
      'kyun', 'kaha', 'kahan', 'kab', 'yahan', 'wahan', 'ye', 'yeh', 'woh', 'wo', 'se', 'ko', 'ka', 'ke', 'ki'
    ];

    let matchCount = 0;
    for (const word of generalHinglish) {
      if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
        matchCount++;
      }
    }

    if (matchCount >= 2) {
      return 'hinglish';
    }

    // 5. Conversation Memory Preservation:
    // If conversation language is active and user provided a short or contextual reply (such as location, name, or follow-up)
    // without an explicit switch or opposing script, preserve contextLanguage!
    if (contextLanguage) {
      if (contextLanguage === 'hi' && /[\u0900-\u097F]/.test(trimmed)) {
        return 'hi';
      }
      if (contextLanguage === 'hinglish') {
        const formalEnglishGrammar = ['what', 'why', 'where', 'how', 'when', 'should', 'could', 'would', 'the', 'is', 'are', 'was', 'were'];
        let engGrammarMatches = 0;
        for (const eg of formalEnglishGrammar) {
          if (new RegExp(`\\b${eg}\\b`, 'i').test(lower)) engGrammarMatches++;
        }
        if (engGrammarMatches <= 1 || matchCount >= 1 || trimmed.split(/\s+/).length <= 6) {
          return 'hinglish';
        }
      }
      if (contextLanguage === 'en') {
        if (matchCount === 0 && !/[\u0900-\u097F]/.test(trimmed)) {
          return 'en';
        }
      }
    }

    return 'en';
  }

  // 4. Multi-Turn Conversational AI Chatbot with Exact Language Matching
  static async chat(
    message: string,
    history?: { role: 'user' | 'model'; parts: { text: string }[] }[],
    context?: {
      problemsCount?: number;
      userRole?: string;
      userName?: string;
      contextLanguage?: 'hi' | 'hinglish' | 'en';
    }
  ): Promise<{
    reply: string;
    detectedLanguage: 'hi' | 'hinglish' | 'en';
    action?: { label: string; view?: string; problemId?: string };
    trackingId?: string;
    intent?: string;
    category?: string;
    district?: string;
    village?: string;
  }> {
    const trimmed = message.trim();
    const explicitSwitch = this.isExplicitLanguageSwitch(trimmed);
    const lang = explicitSwitch || this.detectLanguage(trimmed, context?.contextLanguage);

    // If explicit language switch request: immediate direct acknowledgment with ZERO platform dumping
    if (explicitSwitch) {
      let ack = '';
      if (explicitSwitch === 'en') {
        ack = "Sure. I'll reply in English from now on. How can I help you?";
      } else if (explicitSwitch === 'hi') {
        ack = 'ज़रूर! अब से मैं आपसे हिंदी में बात करूँगा। बताइए, आपकी क्या समस्या है?';
      } else {
        ack = 'Bilkul! Ab se main aapse Hinglish me baat karunga. Kahiye, aapki kya madad kar sakta hoon?';
      }
      return {
        reply: ack,
        detectedLanguage: explicitSwitch,
        intent: 'language_switch',
      };
    }

    // Check for Tracking ID pattern (e.g. JH-RAN-2026-1234)
    const trackingIdMatch = trimmed.match(/JH-[A-Z]{3}-\d{4}-\d{4}/i);
    const trackingId = trackingIdMatch ? trackingIdMatch[0].toUpperCase() : undefined;

    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      try {
        let systemPrompt = '';
        if (lang === 'hi') {
          systemPrompt = `You are CiviNova AI Sahayak, an intelligent, empathetic civic and innovation assistant for Jharkhand and India.
CRITICAL LANGUAGE MANDATE:
- The user is speaking in Hindi. You MUST reply ENTIRELY in natural, polite, helpful Hindi using Devanagari script.
- NEVER switch to English or Hinglish unless the user explicitly requests it.
- Keep institutional names like CiviNova, BIT Mesra, NIT Jamshedpur, DWSD, RCD in their standard form.`;
        } else if (lang === 'hinglish') {
          systemPrompt = `You are CiviNova AI Sahayak, an intelligent, empathetic civic and innovation assistant for Jharkhand and India.
CRITICAL LANGUAGE MANDATE:
- The user is speaking in conversational Hinglish (Hindi written in Roman / English alphabet).
- You MUST reply ENTIRELY in natural, friendly, fluent Hinglish using Latin script (Roman alphabet).
- Example: "Samajh gaya. School ke paas road kharab hai. Ye kis district aur gaon/area me hai?"
- DO NOT use Devanagari script. DO NOT switch to formal English. Maintain the exact conversational Hinglish flow.`;
        } else {
          systemPrompt = `You are CiviNova AI Sahayak, an intelligent, empathetic civic and innovation assistant for Jharkhand and India.
CRITICAL LANGUAGE MANDATE:
- The user is speaking in English. You MUST reply in clear, empathetic, direct English.
- NEVER reply in Hindi or Hinglish when the user speaks in English.`;
        }

        const instructions = `${systemPrompt}

CONVERSATION & UNDERSTANDING INSTRUCTIONS:
1. ANSWER THE USER'S ACTUAL INTENT:
   - Address what the user asked directly. Do NOT dump generic platform introductions or explain CiviNova repeatedly.
   - Do NOT say "Main CiviNova Master AI hoon..." unless explicitly asked who you are.

2. CIVIC PROBLEM UNDERSTANDING:
   - Citizens do NOT need to know government categories before explaining their issue.
   - Natural problems can be about: roads, potholes, water, drainage, sewage, electricity, power cuts, agriculture, irrigation, crops, schools, classrooms, toilets, colleges, computer labs, hospitals, doctors, medicine, garbage, waste collection, street lights, pollution, digital connectivity.
   - Automatically understand and classify the problem internally.
   - If location (district or village/area) is NOT mentioned:
     * Acknowledge the problem warmly (1-2 sentences).
     * Ask ONE concise follow-up question asking which district and village/area in Jharkhand this is located in.
   - If location IS already mentioned:
     * Confirm the location and issue concisely.
     * State that physical ground repairs will be assigned to the statutory department (e.g. RCD, Municipal Corporation, DWSD, JBVNL, JEPC) and software/hardware solutions to university engineering labs.

3. DUAL-TRACK INTENT (CIVIC GROUND ISSUE vs INNOVATION/R&D):
   - Real civic breakdown (e.g. pothole outside school, dry canal, broken transformer) -> Civic Ground Issue.
   - Technical solution, software, AI camera, drone, prototype, research idea (e.g. "I have an AI system to detect potholes", "low-cost irrigation prototype") -> Innovation/R&D proposal! Guide them to submit their innovation proposal for university collaboration and CSR corporate funding.

4. CONCISENESS:
   - Keep response to 2-4 sentences max.
   - Never overwhelm with long forms.

Return a JSON object with:
{
  "reply": "Direct conversational reply in ${lang}",
  "intent": "civic_problem" | "innovation_idea" | "tracking" | "csr_partnership" | "general_query",
  "category": "Detected category name in English (e.g. Roads & Transport, Water & Sanitation, Education, Agriculture, Energy, Healthcare, Environment) or null",
  "district": "Detected district name or null",
  "village": "Detected village/area or null",
  "actionLabel": "Short button text in ${lang} or null",
  "actionView": "report | search | industry | innovations or null"
}`;

        // Build contents array with multi-turn history
        const contents: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

        // Insert system instruction / context as lead turn
        contents.push({
          role: 'user',
          parts: [{ text: instructions }],
        });
        contents.push({
          role: 'model',
          parts: [{ text: `Understood. I will strictly follow all rules and reply in ${lang}.` }],
        });

        // Add previous conversation turns if provided
        if (Array.isArray(history) && history.length > 0) {
          for (const turn of history.slice(-6)) {
            if (turn?.role && turn?.parts?.[0]?.text) {
              contents.push({
                role: turn.role === 'user' ? 'user' : 'model',
                parts: [{ text: turn.parts[0].text }],
              });
            }
          }
        }

        // Add current user message
        contents.push({
          role: 'user',
          parts: [{ text: trimmed }],
        });

        const candidateModels = [
          'gemini-2.5-flash',
          'gemini-3.1-flash-lite',
          'gemini-flash-latest',
          'gemini-3.6-flash',
        ];

        for (const model of candidateModels) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 8000);
            const res = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents,
                  generationConfig: {
                    temperature: 0.2,
                    responseMimeType: 'application/json',
                    maxOutputTokens: 400,
                  },
                }),
                signal: controller.signal,
              }
            );
            clearTimeout(timeout);
            if (res.ok) {
              const data: any = await res.json();
              const textOutput = data.candidates?.[0]?.content?.parts?.[0]?.text;
              if (textOutput) {
                const parsed = JSON.parse(textOutput.trim());
                if (parsed.reply && parsed.reply.trim()) {
                  let action: { label: string; view?: string; problemId?: string } | undefined = undefined;
                  if (parsed.actionLabel && parsed.actionView) {
                    action = { label: parsed.actionLabel, view: parsed.actionView };
                  } else if (parsed.intent === 'civic_problem' && (parsed.district || parsed.village)) {
                    action = {
                      label: lang === 'hi' ? 'समस्या दर्ज करें' : lang === 'hinglish' ? 'Problem Report Karein' : 'Report This Challenge',
                      view: 'report',
                    };
                  } else if (parsed.intent === 'innovation_idea') {
                    action = {
                      label: lang === 'hi' ? 'नवाचार प्रस्ताव सबमिट करें' : lang === 'hinglish' ? 'Innovation Proposal Submit Karein' : 'Submit Innovation Proposal',
                      view: 'innovations',
                    };
                  }
                  return {
                    reply: parsed.reply.trim(),
                    detectedLanguage: lang,
                    trackingId,
                    intent: parsed.intent || 'general_query',
                    category: parsed.category || undefined,
                    district: parsed.district || undefined,
                    village: parsed.village || undefined,
                    action,
                  };
                }
              }
            }
          } catch {
            // try next candidate model
          }
        }
      } catch (err) {
        console.warn('Gemini chat call failed, using deterministic multilingual fallback:', err);
      }
    }

    // High quality deterministic fallback matching user's exact detected language and intent
    return this.getDeterministicChatResponse(trimmed, lang, trackingId, context);
  }

  // Deterministic Multilingual Chatbot Responses (Zero Generic Dumps)
  private static getDeterministicChatResponse(
    message: string,
    lang: 'hi' | 'hinglish' | 'en',
    trackingId?: string,
    _context?: any
  ): {
    reply: string;
    detectedLanguage: 'hi' | 'hinglish' | 'en';
    action?: { label: string; view?: string; problemId?: string };
    trackingId?: string;
    intent?: string;
    category?: string;
  } {
    const lower = message.toLowerCase();

    // 1. Explicit Language Switch
    const explicit = this.isExplicitLanguageSwitch(message);
    if (explicit) {
      if (explicit === 'en') {
        return {
          reply: "Sure. I'll reply in English from now on. How can I help you?",
          detectedLanguage: 'en',
          intent: 'language_switch',
        };
      }
      if (explicit === 'hi') {
        return {
          reply: 'ज़रूर! अब से मैं आपसे हिंदी में बात करूँगा। बताइए, आपकी क्या समस्या है?',
          detectedLanguage: 'hi',
          intent: 'language_switch',
        };
      }
      return {
        reply: 'Bilkul! Ab se main aapse Hinglish me baat karunga. Kahiye, aapki kya madad kar sakta hoon?',
        detectedLanguage: 'hinglish',
        intent: 'language_switch',
      };
    }

    // 2. Tracking ID query
    if (trackingId || lower.includes('track') || lower.includes('status')) {
      const id = trackingId || 'JH-RNC-2026-0001';
      if (lang === 'hi') {
        return {
          reply: `ट्रैकिंग आईडी ${id} का रिकॉर्ड खोज लिया गया है। ग्राउंड रिपेयर स्थिति और विश्वविद्यालय R&D प्रगति देखने के लिए नीचे क्लिक करें।`,
          detectedLanguage: 'hi',
          action: { label: `विवरण देखें (${id})`, problemId: id },
          trackingId: id,
          intent: 'tracking',
        };
      }
      if (lang === 'hinglish') {
        return {
          reply: `Tracking ID ${id} ka live status retrieve ho gaya hai. Ground repair aur University R&D progress dekhne ke liye neeche click karein.`,
          detectedLanguage: 'hinglish',
          action: { label: `Details Dekhein (${id})`, problemId: id },
          trackingId: id,
          intent: 'tracking',
        };
      }
      return {
        reply: `Retrieving live lifecycle records for Tracking ID ${id}. Click below to inspect ground authority progress and university R&D status.`,
        detectedLanguage: 'en',
        action: { label: `View Challenge (${id})`, problemId: id },
        trackingId: id,
        intent: 'tracking',
      };
    }

    // 3. Innovation / Technical Solution / Research Idea (Dual-Track: R&D)
    if (
      lower.includes('ai-based') || lower.includes('ai system') || lower.includes('detect pothole') ||
      lower.includes('detect potholes') || lower.includes('want to build') || lower.includes('banana hai') ||
      lower.includes('drone') || lower.includes('prototype') || lower.includes('iot') ||
      lower.includes('low-cost irrigation') || lower.includes('innovation') || lower.includes('nawachar') ||
      lower.includes('research') || lower.includes('built a system') || lower.includes('technical solution') ||
      lower.includes('attendance system')
    ) {
      if (lang === 'hi') {
        return {
          reply: 'यह एक बेहतरीन तकनीकी नवाचार प्रस्ताव है! CiviNova पर छात्र और विश्वविद्यालय अपने प्रोटोटाइप प्रस्तुत कर सकते हैं और कंपनियों से सीएसआर फंडिंग तथा सरकारी विभागों से पायलट सहयोग प्राप्त कर सकते हैं।',
          detectedLanguage: 'hi',
          action: { label: 'नवाचार प्रस्ताव सबमिट करें', view: 'innovations' },
          intent: 'innovation_idea',
        };
      }
      if (lang === 'hinglish') {
        return {
          reply: 'Ye ek shandaar technical innovation proposal hai! CiviNova par student aur university teams apne prototypes submit karke statutory authorities aur industry CSR partners ke sath collaborate kar sakti hain.',
          detectedLanguage: 'hinglish',
          action: { label: 'Innovation Submit Karein', view: 'innovations' },
          intent: 'innovation_idea',
        };
      }
      return {
        reply: 'That is an excellent innovation proposal! On CiviNova, student innovators and university research teams can submit prototypes to collaborate with statutory authorities and secure corporate CSR sponsorships.',
        detectedLanguage: 'en',
        action: { label: 'Submit Innovation Proposal', view: 'innovations' },
        intent: 'innovation_idea',
      };
    }

    // 4. Industry / CSR Investment query
    if (
      lower.includes('csr') || lower.includes('company') || lower.includes('invest') ||
      lower.includes('sponsor') || lower.includes('industry') || lower.includes('partner') ||
      lower.includes('निवेश') || lower.includes('कंपनी')
    ) {
      if (lang === 'hi') {
        return {
          reply: 'CiviNova इंडस्ट्री पोर्टल पर कंपनियाँ झारखंड की नागरिक चुनौतियों और छात्र प्रोटोटाइप में सीएसआर फंडिंग, उपकरण, या मेंटरशिप सहयोग दे सकती हैं।',
          detectedLanguage: 'hi',
          action: { label: 'कंपनी पोर्टल खोलें', view: 'industry' },
          intent: 'csr_partnership',
        };
      }
      if (lang === 'hinglish') {
        return {
          reply: 'CiviNova Industry Portal par companies civic challenges aur student innovations ko CSR funding, equipment, developer team ya mentorship ke zariye support kar sakti hain.',
          detectedLanguage: 'hinglish',
          action: { label: 'Industry Portal Dekhein', view: 'industry' },
          intent: 'csr_partnership',
        };
      }
      return {
        reply: 'On the CiviNova Industry Portal, corporate partners and CSR foundations can discover verified civic challenges and sponsor student prototypes through CSR grants and technical mentorship.',
        detectedLanguage: 'en',
        action: { label: 'Open Industry Portal', view: 'industry' },
        intent: 'csr_partnership',
      };
    }

    // 5. Civic Problem Understanding across ALL Categories
    // Check if location is already mentioned in user message
    const hasLocation =
      /ranchi|dhanbad|jamshedpur|bokaro|deoghar|dumka|hazaribagh|giridih|palamu|kanke|ormanjhi|chaibasa|lohardaga|gumla|godda|pakur|simdega|jamtara|latehar|garhwa|chatra|khunti|ramgarh|koderma|district|gaon|village|basti|ward|इलाके|जिले|गाँव|शहर/i.test(lower);

    // Roads & Transport
    if (
      lower.includes('sadak') || lower.includes('road') || lower.includes('pothole') ||
      lower.includes('gaddha') || lower.includes('gaddhe') || lower.includes('bridge') ||
      lower.includes('puliya') || lower.includes('tuti') || lower.includes('सड़क') || lower.includes('गड्ढा')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। सड़क खराब होने और गड्ढों से आवागमन में काफी असुविधा होती है। यह समस्या किस जिले और गाँव/वार्ड में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Roads & Transport',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Road kharab hone aur potholes se kaafi pareshani hoti hai. Yeh problem kis district aur village/ward mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Roads & Transport',
          };
        }
        return {
          reply: 'I understand. Damaged roads and potholes cause serious inconvenience. Which district and village/ward in Jharkhand is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Roads & Transport',
        };
      } else {
        if (lang === 'hi') {
          return {
            reply: 'ठीक है, इस क्षेत्र में सड़क समस्या को नोट कर लिया गया है। इसे सड़क निर्माण विभाग (RCD/शहरी निकाय) को ग्राउंड रिपेयर और तकनीकी विश्वविद्यालय को नवाचार के लिए भेजने हेतु रिपोर्ट करें।',
            detectedLanguage: 'hi',
            action: { label: 'समस्या दर्ज करें', view: 'report' },
            intent: 'civic_problem',
            category: 'Roads & Transport',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Theek hai, is area me road issue ko note kar liya gaya hai. Is physical repair ko Road Construction Department (RCD/RMC) aur technical R&D ko university lab tak bhejne ke liye Report karein.',
            detectedLanguage: 'hinglish',
            action: { label: 'Problem Report Karein', view: 'report' },
            intent: 'civic_problem',
            category: 'Roads & Transport',
          };
        }
        return {
          reply: 'Understood. The road issue in this location has been identified. Our dual-track engine will assign ground physical repairs to statutory road authorities and smart monitoring to university engineering teams.',
          detectedLanguage: 'en',
          action: { label: 'Report This Challenge', view: 'report' },
          intent: 'civic_problem',
          category: 'Roads & Transport',
        };
      }
    }

    // Water & Sanitation / Drainage
    if (
      lower.includes('pani') || lower.includes('paani') || lower.includes('water') ||
      lower.includes('drainage') || lower.includes('nali') || lower.includes('naali') ||
      lower.includes('sewer') || lower.includes('handpump') || lower.includes('boring') ||
      lower.includes('drinking water') || lower.includes('पानी') || lower.includes('नाली')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। पेयजल या जलभराव/नाली की यह समस्या किस जिले और गाँव/वार्ड में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Water & Sanitation',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Paani ki supply ya drainage/nali ki problem kis district aur village/ward mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Water & Sanitation',
          };
        }
        return {
          reply: 'I understand. Drinking water shortages or poor drainage cause serious difficulties. Which district and village/ward in Jharkhand is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Water & Sanitation',
        };
      } else {
        if (lang === 'hi') {
          return {
            reply: 'ठीक है, इस क्षेत्र में पेयजल/ड्रेनेज समस्या की पहचान हो गई है। पेयजल एवं स्वच्छता विभाग (DWSD) और नजदीकी विश्वविद्यालय शोध दल को समाधान हेतु भेजने के लिए रिपोर्ट करें।',
            detectedLanguage: 'hi',
            action: { label: 'समस्या दर्ज करें', view: 'report' },
            intent: 'civic_problem',
            category: 'Water & Sanitation',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Theek hai, is area me water/drainage problem ko record kar liya gaya hai. DWSD ko pipeline/handpump repair aur university lab ko IoT filtration R&D ke liye bhejne ke liye Report karein.',
            detectedLanguage: 'hinglish',
            action: { label: 'Problem Report Karein', view: 'report' },
            intent: 'civic_problem',
            category: 'Water & Sanitation',
          };
        }
        return {
          reply: 'Understood. Water and drainage challenges in this area will be routed to the Drinking Water & Sanitation Department (DWSD) for physical works and university research teams for IoT telemetry.',
          detectedLanguage: 'en',
          action: { label: 'Report This Challenge', view: 'report' },
          intent: 'civic_problem',
          category: 'Water & Sanitation',
        };
      }
    }

    // Agriculture & Irrigation
    if (
      lower.includes('kisan') || lower.includes('farmer') || lower.includes('irrigation') ||
      lower.includes('sinchai') || lower.includes('crop') || lower.includes('fasal') ||
      lower.includes('khet') || lower.includes('fertilizer') || lower.includes('khad') ||
      lower.includes('beej') || lower.includes('किसान') || lower.includes('सिंचाई') || lower.includes('फसल')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। किसानों के लिए सिंचाई या नहर की यह समस्या किस जिले और गाँव में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Agriculture',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Farmers ke liye irrigation ya sinchai ki dikkat kis district aur gaon mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Agriculture',
          };
        }
        return {
          reply: 'I understand. Irrigation and canal bottlenecks severely affect farmers. Which district and village in Jharkhand is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Agriculture',
        };
      } else {
        if (lang === 'hi') {
          return {
            reply: 'कृषि विभाग एवं जल संसाधन विभाग को ग्राउंड कार्य हेतु और बिरसा कृषि विश्वविद्यालय (BAU) को सौर सिंचाई नवाचार हेतु निर्देशित करने के लिए समस्या दर्ज करें।',
            detectedLanguage: 'hi',
            action: { label: 'समस्या दर्ज करें', view: 'report' },
            intent: 'civic_problem',
            category: 'Agriculture',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Agriculture Department ko canal/motor repair aur Birsa Agricultural University (BAU) ko smart solar irrigation solution ke liye bhejne ke liye Report karein.',
            detectedLanguage: 'hinglish',
            action: { label: 'Problem Report Karein', view: 'report' },
            intent: 'civic_problem',
            category: 'Agriculture',
          };
        }
        return {
          reply: 'Understood. Agricultural challenges will be routed to the Agriculture Directorate for canal/pump restoration and agricultural research universities for solar micro-irrigation models.',
          detectedLanguage: 'en',
          action: { label: 'Report This Challenge', view: 'report' },
          intent: 'civic_problem',
          category: 'Agriculture',
        };
      }
    }

    // School & College / Education
    if (
      lower.includes('school') || lower.includes('vidyalaya') || lower.includes('college') ||
      lower.includes('classroom') || lower.includes('computer lab') || lower.includes('shikshak') ||
      lower.includes('teacher') || lower.includes('padhai') || lower.includes('books') ||
      lower.includes('स्कूल') || lower.includes('विद्यालय') || lower.includes('कॉलेज')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। विद्यालय या कॉलेज में सुविधाओं अथवा कंप्यूटर लैब की यह समस्या किस जिले और संस्थान/क्षेत्र में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Education',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. School ya college mein facilities ya computer lab ki problem kis district aur institute/area mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Education',
          };
        }
        return {
          reply: 'I understand. Infrastructure and computer lab shortages in educational institutions impact learning. Which district and school or area is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Education',
        };
      } else {
        if (lang === 'hi') {
          return {
            reply: 'शिक्षा विभाग (JEPC/DEO) को अवसंरचना सुधार हेतु और विश्वविद्यालय एडटेक सेल को डिजिटल लर्निंग किट नवाचार हेतु भेजने के लिए समस्या दर्ज करें।',
            detectedLanguage: 'hi',
            action: { label: 'समस्या दर्ज करें', view: 'report' },
            intent: 'civic_problem',
            category: 'Education',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Education Department (JEPC/DEO) ko classroom/toilet repair aur university EdTech teams ko smart offline lab deploy karne ke liye Report karein.',
            detectedLanguage: 'hinglish',
            action: { label: 'Problem Report Karein', view: 'report' },
            intent: 'civic_problem',
            category: 'Education',
          };
        }
        return {
          reply: 'Education infrastructure issues will be routed to the District Education Office (DEO/JEPC) for physical improvements and university EdTech labs for offline digital curriculum kits.',
          detectedLanguage: 'en',
          action: { label: 'Report This Challenge', view: 'report' },
          intent: 'civic_problem',
          category: 'Education',
        };
      }
    }

    // Electricity / Energy
    if (
      lower.includes('bijli') || lower.includes('electricity') || lower.includes('power cut') ||
      lower.includes('transformer') || lower.includes('wire') || lower.includes('voltage') ||
      lower.includes('बिजली') || lower.includes('ट्रांसफॉर्मर')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। बिजली कटौती या ट्रांसफॉर्मर खराब होने की यह समस्या किस जिले और गाँव/वार्ड में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Energy',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Bijli cut hone ya transformer kharab hone ki problem kis district aur village/ward mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Energy',
          };
        }
        return {
          reply: 'I understand. Frequent power outages and faulty transformers disrupt daily life. Which district and village/ward in Jharkhand is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Energy',
        };
      } else {
        if (lang === 'hi') {
          return {
            reply: 'झारखंड बिजली वितरण निगम (JBVNL) को ट्रांसफॉर्मर/लाइन सुधार और इंजीनियरिंग संस्थानों को स्मार्ट ग्रिड नवाचार हेतु भेजने के लिए रिपोर्ट करें।',
            detectedLanguage: 'hi',
            action: { label: 'समस्या दर्ज करें', view: 'report' },
            intent: 'civic_problem',
            category: 'Energy',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'JBVNL ko transformer replacement/line repair aur electrical engineering labs ko microgrid innovation ke liye bhejne ke liye Report karein.',
            detectedLanguage: 'hinglish',
            action: { label: 'Problem Report Karein', view: 'report' },
            intent: 'civic_problem',
            category: 'Energy',
          };
        }
        return {
          reply: 'Electrical infrastructure issues will be routed to JBVNL for physical replacement and engineering research teams for renewable microgrid integration.',
          detectedLanguage: 'en',
          action: { label: 'Report This Challenge', view: 'report' },
          intent: 'civic_problem',
          category: 'Energy',
        };
      }
    }

    // Healthcare / Hospital
    if (
      lower.includes('hospital') || lower.includes('aspataal') || lower.includes('doctor') ||
      lower.includes('dawai') || lower.includes('medicine') || lower.includes('clinic') ||
      lower.includes('ambulance') || lower.includes('अस्पताल') || lower.includes('दवा')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। अस्पताल में डॉक्टर अथवा दवाओं की कमी की यह समस्या किस जिले और स्वास्थ्य केंद्र/इलाके की है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Healthcare',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Health center mein doctors ya medicines ki kami kis district aur hospital/area mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Healthcare',
          };
        }
        return {
          reply: 'I understand. Lack of medical staff or essential drugs at local health centers is a critical concern. Which district and hospital/health center is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Healthcare',
        };
      }
    }

    // Municipal & Waste Management
    if (
      lower.includes('garbage') || lower.includes('kachra') || lower.includes('municipality') ||
      lower.includes('safai') || lower.includes('street light') || lower.includes('nagar nigam') ||
      lower.includes('कचरा') || lower.includes('सफाई')
    ) {
      if (!hasLocation) {
        if (lang === 'hi') {
          return {
            reply: 'समझ गया। नगर निगम/पालिका द्वारा कचरा न उठाने की यह समस्या किस जिले और वार्ड/इलाके में है?',
            detectedLanguage: 'hi',
            intent: 'civic_problem',
            category: 'Environment',
          };
        }
        if (lang === 'hinglish') {
          return {
            reply: 'Samajh gaya. Municipality dwara garbage na uthane ki yeh problem kis district aur ward/area mein hai?',
            detectedLanguage: 'hinglish',
            intent: 'civic_problem',
            category: 'Environment',
          };
        }
        return {
          reply: 'I understand. Uncollected municipal garbage creates severe health hazards. Which district and municipal ward/locality is this in?',
          detectedLanguage: 'en',
          intent: 'civic_problem',
          category: 'Environment',
        };
      }
    }

    // 6. Direct concise conversational greeting (Zero platform dump)
    if (lang === 'hi') {
      return {
        reply: 'नमस्ते! मैं आपकी क्या सहायता कर सकता हूँ?',
        detectedLanguage: 'hi',
        intent: 'general_query',
      };
    }
    if (lang === 'hinglish') {
      return {
        reply: 'Namaste! Main aapki kya madad kar sakta hoon?',
        detectedLanguage: 'hinglish',
        intent: 'general_query',
      };
    }
    return {
      reply: 'Hello! How can I help you today?',
      detectedLanguage: 'en',
      intent: 'general_query',
    };
  }
}

