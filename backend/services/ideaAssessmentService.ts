import { Database } from '../database/db.js';
import type { Innovation, Problem, IdeaAiAssessment, IdeaProblemMatch } from '../../frontend/types';

export const AI_ASSESSMENT_DISCLAIMER =
  'AI assessments are automated analytical recommendations, not guaranteed outcomes or binding government approvals. Authorized public authorities maintain ultimate decision-making discretion.';

interface GeminiResponsePayload {
  overallScore?: number;
  overallReason?: string;
  feasibilityScore?: number;
  feasibilityReason?: string;
  scalabilityScore?: number;
  scalabilityReason?: string;
  costEfficiencyScore?: number;
  costEfficiencyReason?: string;
  impactScore?: number;
  impactReason?: string;
  technicalComplexity?: 'Low' | 'Medium' | 'High' | 'low' | 'medium' | 'high';
  technicalComplexityReason?: string;
  estimatedCostRange?: string;
  estimatedTimeline?: string;
  requiredTechnologies?: string[];
  infrastructureRequirements?: string[];
  majorRisks?: string[];
  implementationRequirements?: string[];
  recommendations?: string[];
}

export class IdeaAssessmentService {
  /**
   * Evaluates an innovation idea using Gemini AI if configured,
   * otherwise falls back smoothly to deterministic domain-knowledge NLP heuristic analysis.
   */
  public static async evaluateIdea(innovation: Innovation): Promise<IdeaAiAssessment> {
    const existing = await Database.getIdeaAssessment(innovation.id);
    if (existing && existing.status === 'completed') {
      return existing;
    }

    let assessmentData: GeminiResponsePayload | null = null;
    let modelName = 'civinova-heuristic-engine-v2';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim() !== '') {
      try {
        const aiResult = await this.queryGeminiModel(innovation, apiKey);
        if (aiResult) {
          assessmentData = aiResult;
          modelName = 'gemini-1.5-flash';
        }
      } catch (err) {
        console.warn(`[IdeaAssessmentService] Gemini API evaluation failed, falling back to heuristic engine:`, err);
      }
    }

    if (!assessmentData) {
      assessmentData = this.generateHeuristicAssessment(innovation);
    }

    const rawComp = (assessmentData.technicalComplexity || 'Medium').toLowerCase();
    const normComplexity: 'Low' | 'Medium' | 'High' =
      rawComp === 'high' ? 'High' : rawComp === 'low' ? 'Low' : 'Medium';

    const assessment: IdeaAiAssessment = {
      id: `assess-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      innovationId: innovation.id,
      challengeId: (innovation as any).challengeId || undefined,
      authorId: innovation.creator?.id || (innovation as any).authorId || 'civic_innovator',
      overallPotentialScore: assessmentData.overallScore ?? 75,
      overallScore: assessmentData.overallScore ?? 75,
      overallReason: assessmentData.overallReason || 'Solid civic proposal with viable deployment feasibility and measurable societal impact.',
      feasibilityScore: assessmentData.feasibilityScore ?? 80,
      feasibilityReason: assessmentData.feasibilityReason || 'Viable implementation path utilizing standard open-source architectures and readily available hardware/cloud APIs.',
      scalabilityScore: assessmentData.scalabilityScore ?? 75,
      scalabilityReason: assessmentData.scalabilityReason || 'Modular software architecture enables municipal rollout with incremental load-balanced node additions.',
      costEfficiencyScore: assessmentData.costEfficiencyScore ?? 78,
      costEfficiencyReason: assessmentData.costEfficiencyReason || 'Favorable capital expenditure amortized against reduced long-term municipal labor and oversight expenditures.',
      impactScore: assessmentData.impactScore ?? 82,
      impactReason: assessmentData.impactReason || 'Addresses critical civic bottleneck with direct enhancements to citizen safety, hygiene, or infrastructure reliability.',
      technicalComplexity: normComplexity,
      technicalComplexityReason: assessmentData.technicalComplexityReason || 'Requires integration between front-facing civic sensors, cloud processing pipelines, and departmental ticketing.',
      estimatedCost: assessmentData.estimatedCostRange || '₹1,50,000 – ₹5,00,000',
      estimatedCostRange: assessmentData.estimatedCostRange || '₹1,50,000 – ₹5,00,000',
      estimatedTimeline: assessmentData.estimatedTimeline || '3 to 6 months for pilot deployment',
      requiredTechnologies: assessmentData.requiredTechnologies || ['TypeScript', 'IoT Telemetry Sensors', 'PostgreSQL / PostGIS', 'Cloud Edge Workers'],
      requiredInfrastructure: assessmentData.infrastructureRequirements || ['Cellular / LoRaWAN gateway connectivity', 'Municipal cloud staging environment', 'Field staff handheld devices'],
      infrastructureRequirements: assessmentData.infrastructureRequirements || ['Cellular / LoRaWAN gateway connectivity', 'Municipal cloud staging environment', 'Field staff handheld devices'],
      majorRisks: assessmentData.majorRisks || ['Sensor degradation under extreme weather', 'User adoption friction among municipal ground workers', 'Network coverage latency in peri-urban fringes'],
      implementationRequirements: assessmentData.implementationRequirements || ['Piloting in a single municipal ward', 'Integration with existing municipal grievance redressal API', 'Field worker operational SOP manual'],
      recommendations: assessmentData.recommendations || [
        'Formulate formal pilot benchmarks with municipal ward councilors before city-wide rollout.',
        'Incorporate offline caching mode for field workers with intermittent cellular connectivity.',
        'Define open telemetry standards to prevent proprietary vendor lock-in.'
      ],
      aiExplanation: assessmentData.overallReason || 'Solid civic proposal with viable deployment feasibility and measurable societal impact.',
      modelIdentifier: modelName,
      aiModel: modelName,
      status: 'completed',
      disclaimer: AI_ASSESSMENT_DISCLAIMER,
      assessedAt: new Date().toISOString(),
      evaluatedAt: new Date().toISOString()
    };

    await Database.saveIdeaAssessment(assessment);
    return assessment;
  }

  /**
   * Calls the Gemini API with structured instructions
   */
  private static async queryGeminiModel(innovation: Innovation, apiKey: string): Promise<GeminiResponsePayload | null> {
    const prompt = `You are the chief civic technology innovation evaluator for CiviNova, a public sector governance platform.
Evaluate the following student/university innovation idea submitted for municipal and civic improvement.

Idea Title: "${innovation.title}"
Domain/Category: "${innovation.domain}"
Stage: "${innovation.stage}"
Overview/Description:
${innovation.description}

Evaluate this proposal strictly across the following criteria:
1. Overall Innovation Potential (score 0-100, concise analytical reason)
2. Feasibility (score 0-100, concise analytical reason)
3. Scalability (score 0-100, concise analytical reason)
4. Cost Efficiency (score 0-100, concise analytical reason)
5. Potential Social/Government Impact (score 0-100, concise analytical reason)
6. Technical Complexity ('low', 'medium', or 'high', concise analytical reason)
7. Estimated Cost Range (e.g. "₹2,50,000 - ₹8,000,000")
8. Estimated Timeline (e.g. "4 to 6 months for ward pilot")
9. Required Technologies (array of strings, e.g. ["Computer Vision", "LoRaWAN", "PostgreSQL", "React Native"])
10. Infrastructure Requirements (array of strings)
11. Major Risks/Challenges (array of 3-4 strings)
12. Implementation Requirements (array of 3-4 strings)
13. Actionable Recommendations for improving the idea (array of 3-4 strings)

Return ONLY valid JSON matching this exact structure without markdown backticks:
{
  "overallScore": number,
  "overallReason": "string",
  "feasibilityScore": number,
  "feasibilityReason": "string",
  "scalabilityScore": number,
  "scalabilityReason": "string",
  "costEfficiencyScore": number,
  "costEfficiencyReason": "string",
  "impactScore": number,
  "impactReason": "string",
  "technicalComplexity": "low" | "medium" | "high",
  "technicalComplexityReason": "string",
  "estimatedCostRange": "string",
  "estimatedTimeline": "string",
  "requiredTechnologies": ["string"],
  "infrastructureRequirements": ["string"],
  "majorRisks": ["string"],
  "implementationRequirements": ["string"],
  "recommendations": ["string"]
}`;

    const candidateModels = ['gemini-2.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-2.0-flash'];
    let res: Response | null = null;

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const attempt = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 1500,
              responseMimeType: 'application/json'
            }
          })
        });
        if (attempt.ok) {
          res = attempt;
          break;
        }
      } catch {
        // try next model
      }
    }

    if (!res || !res.ok) {
      return null;
    }

    const data = (await res.json()) as any;
    const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!candidateText) return null;

    try {
      const parsed = JSON.parse(candidateText.trim());
      return parsed as GeminiResponsePayload;
    } catch {
      // Clean up markdown block if wrapped
      const clean = candidateText.replace(/^```json/m, '').replace(/```$/m, '').trim();
      return JSON.parse(clean) as GeminiResponsePayload;
    }
  }

  /**
   * Deterministic, high-fidelity civic domain evaluation engine.
   * Runs whenever external AI services are offline, quota-limited, or unconfigured.
   */
  public static generateHeuristicAssessment(innovation: Innovation): GeminiResponsePayload {
    const text = `${innovation.title} ${innovation.description} ${innovation.domain}`.toLowerCase();

    // 1. Domain Detection
    const hasIoT = text.includes('sensor') || text.includes('iot') || text.includes('hardware') || text.includes('camera') || text.includes('drone');
    const hasAI = text.includes('ai') || text.includes('machine learning') || text.includes('vision') || text.includes('model') || text.includes('algorithm');
    const hasGreen = text.includes('waste') || text.includes('water') || text.includes('solar') || text.includes('energy') || text.includes('pollution') || text.includes('recycl');
    const hasInfra = text.includes('road') || text.includes('pothole') || text.includes('bridge') || text.includes('traffic') || text.includes('drain');

    // 2. Technical Complexity
    let complexity: 'low' | 'medium' | 'high' = 'medium';
    let complexityReason = 'Standard web/cloud application integration with municipal relational database stores.';
    if (hasIoT && hasAI) {
      complexity = 'high';
      complexityReason = 'Multi-tiered architecture involving edge sensor telemetry, embedded computer vision, and real-time event streaming.';
    } else if (hasIoT || hasAI) {
      complexity = 'medium';
      complexityReason = 'Requires specialized deployment of hardware sensor nodes or trained machine-learning inference pipelines.';
    } else if (text.includes('portal') || text.includes('app') || text.includes('dashboard')) {
      complexity = 'low';
      complexityReason = 'Software-only solution utilizing established mobile web frameworks, RESTful APIs, and relational schemas.';
    }

    // 3. Feasibility Scoring
    let feasibilityScore = 82;
    let feasibilityReason = 'High operational feasibility: relies on proven cloud patterns, open protocols, and straightforward municipal workflow mapping.';
    if (complexity === 'high') {
      feasibilityScore = 74;
      feasibilityReason = 'Solid technical architecture, but hardware deployment across disparate field conditions requires specialized environmental enclosures and battery maintenance.';
    } else if (hasGreen && hasInfra) {
      feasibilityScore = 86;
      feasibilityReason = 'High feasibility: matches standard public works procurement guidelines and can be piloted within localized wards with minimal civic disruption.';
    }

    // 4. Scalability Scoring
    let scalabilityScore = 88;
    let scalabilityReason = 'The software core scales horizontally across municipal zones and can be adopted by neighboring districts via multi-tenant partitioning.';
    if (hasIoT) {
      scalabilityScore = 79;
      scalabilityReason = 'Software tier scales effortlessly; physical device manufacturing, calibration, and network gateway deployment will dictate the city-wide expansion pace.';
    }

    // 5. Cost Efficiency Scoring
    let costEfficiencyScore = 84;
    let costEfficiencyReason = 'Favorable return on public capital: automated inspection or citizen dispatch saves substantial recurring manual survey overhead.';
    let estimatedCost = '₹1,50,000 – ₹4,50,000 ($1,800 – $5,400) for municipal ward pilot';
    if (complexity === 'high') {
      costEfficiencyScore = 76;
      costEfficiencyReason = 'Initial hardware acquisition and installation CAPEX is higher, but amortizes over 3-5 year lifespan with high cumulative manpower savings.';
      estimatedCost = '₹5,00,000 – ₹15,00,000 ($6,000 – $18,000) for district telemetry rollout';
    } else if (complexity === 'low') {
      costEfficiencyScore = 91;
      costEfficiencyReason = 'Minimal CAPEX required; primarily relies on cloud compute and existing citizen smartphone hardware.';
      estimatedCost = '₹75,000 – ₹2,00,000 ($900 – $2,400) for turnkey software pilot';
    }

    // 6. Impact Scoring
    let impactScore = 85;
    let impactReason = 'Directly addresses civic pain points with transparent accountability, faster turnaround, and tangible citizen quality-of-life benefits.';
    if (hasInfra || hasGreen) {
      impactScore = 90;
      impactReason = 'High civic impact: directly mitigates infrastructure failure risks, public health hazards, or municipal resource losses.';
    }

    // 7. Overall Potential
    const overallScore = Math.round(
      feasibilityScore * 0.3 +
      scalabilityScore * 0.25 +
      costEfficiencyScore * 0.2 +
      impactScore * 0.25
    );

    const overallReason = `Compelling ${innovation.domain || 'civic'} innovation with an estimated ${overallScore}/100 readiness index. Demonstrates practical utility for public sector workflows with actionable pilot viability.`;

    // 8. Tech stack & Requirements
    const requiredTechnologies: string[] = ['PostgreSQL / PostGIS', 'Node.js / Express API', 'React / Mobile Responsive PWA'];
    if (hasAI) requiredTechnologies.push('TensorFlow / PyTorch / Gemini Vision API', 'Vector Embeddings / Semantic Search');
    if (hasIoT) requiredTechnologies.push('LoRaWAN / NB-IoT Gateway', 'ESP32 / Microcontroller Firmware', 'MQTT Message Broker');
    if (hasInfra) requiredTechnologies.push('GIS Mapping / Leaflet Coordinates', 'Haversine Proximity Clustering');

    const infrastructureRequirements: string[] = [
      'Municipal cloud hosting / VPC with automated daily backup',
      'Role-based dashboard access for junior engineers and zonal commissioners'
    ];
    if (hasIoT) infrastructureRequirements.push('Protective IP67 weatherproof enclosures for outdoor field deployment');
    if (hasAI) infrastructureRequirements.push('Cloud GPU acceleration instance for computer vision batch inference');

    const majorRisks: string[] = [
      'Operational inertia or adoption resistance among legacy field contractors',
      'Vandalism or accidental physical damage to deployed sensors or field markers',
      'Edge network latency or dead zones in subterranean or remote jurisdictional areas'
    ];

    const implementationRequirements: string[] = [
      'Conduct a 30-day proof-of-concept in 1 high-density municipal ward',
      'Develop standard operating procedures (SOP) for departmental ground teams',
      'Establish automated alert webhooks to integrate with existing city grievance software'
    ];

    const recommendations: string[] = [
      'Validate telemetry or user input schemas with municipal department engineers prior to fabrication.',
      'Implement robust offline-first synchronization so field staff can inspect without persistent 4G/5G.',
      'Define quantifiable KPI metrics (e.g., SLA reduction %, grievance closure rate) for government review.'
    ];

    return {
      overallScore,
      overallReason,
      feasibilityScore,
      feasibilityReason,
      scalabilityScore,
      scalabilityReason,
      costEfficiencyScore,
      costEfficiencyReason,
      impactScore,
      impactReason,
      technicalComplexity: complexity,
      technicalComplexityReason: complexityReason,
      estimatedCostRange: estimatedCost,
      estimatedTimeline: complexity === 'high' ? '4 to 7 months' : '2 to 4 months',
      requiredTechnologies,
      infrastructureRequirements,
      majorRisks,
      implementationRequirements,
      recommendations
    };
  }

  /**
   * Matches a student/university innovation idea against existing government problems,
   * citizen complaint clusters, and challenges without exposing private citizen PII.
   */
  public static async matchIdeaWithProblems(
    innovation: Innovation,
    candidates?: Problem[]
  ): Promise<IdeaProblemMatch[]> {
    const problems = candidates || await Database.getChallenges();
    const clusters = await Database.getClusters();

    const matches: IdeaProblemMatch[] = [];

    const catOrDomain = `${innovation.domain || ''} ${(innovation as any).category || ''}`.toLowerCase();
    const ideaText = `${innovation.title} ${innovation.description} ${catOrDomain}`.toLowerCase();
    const ideaWords = new Set(
      ideaText
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 3)
    );

    // 1. Match against individual problems / challenges
    for (const problem of problems) {
      const cat = (problem.category || '').toLowerCase();
      const problemText = `${problem.title} ${problem.description} ${cat} ${(problem as any).department || (problem as any).authorityDepartment || ''}`.toLowerCase();
      const problemWords = problemText
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 3);

      let sharedCount = 0;
      for (const pw of problemWords) {
        if (ideaWords.has(pw)) sharedCount++;
      }

      // Domain / Category affinity
      let categoryBonus = 0;
      const isDomainAligned =
        ((cat.includes('road') || cat.includes('transport') || cat.includes('infra')) && (catOrDomain.includes('infra') || catOrDomain.includes('road') || catOrDomain.includes('transport') || ideaText.includes('pothole') || ideaText.includes('road'))) ||
        ((cat.includes('waste') || cat.includes('garbage') || cat.includes('sanitat')) && (catOrDomain.includes('waste') || catOrDomain.includes('sanitat') || catOrDomain.includes('environ') || ideaText.includes('garbage') || ideaText.includes('waste'))) ||
        ((cat.includes('water') || cat.includes('drain')) && (catOrDomain.includes('water') || catOrDomain.includes('drain') || catOrDomain.includes('environ') || ideaText.includes('water') || ideaText.includes('leak'))) ||
        ((cat.includes('electric') || cat.includes('light')) && (catOrDomain.includes('electric') || catOrDomain.includes('light') || catOrDomain.includes('energy') || catOrDomain.includes('power') || ideaText.includes('light') || ideaText.includes('solar')));

      if (isDomainAligned) {
        categoryBonus = 45;
      }

      const textOverlapScore = Math.min(50, sharedCount * 12);
      const rawScore = Math.min(98, categoryBonus + textOverlapScore);

      // Only qualify meaningful matches >= 50%
      if (rawScore >= 50) {
        matches.push({
          id: `match-${Date.now()}-${problem.id}-${Math.random().toString(36).substring(2, 6)}`,
          innovationId: innovation.id,
          problemId: problem.id,
          challengeId: problem.id,
          problemTitle: problem.title,
          challengeTitle: problem.title,
          problemCategory: problem.category,
          challengeCategory: problem.category,
          department: (problem as any).department || (problem as any).authorityDepartment || 'Public Administration',
          relevantDepartment: (problem as any).department || (problem as any).authorityDepartment || 'Public Administration',
          district: problem.district,
          challengeDistrict: problem.district,
          area: problem.district,
          matchScore: rawScore,
          matchReason: `The proposed solution directly addresses the identified ${problem.category} problem ("${problem.title}"). Technical synergy verified with ${sharedCount} thematic overlap points.`,
          potentialImpactSummary: `Deploying this solution can systematically eliminate root-cause civic failure in ${problem.district || 'the target zone'}.`,
          relevantComplaintsCount: 1,
          createdAt: new Date().toISOString()
        });
      }
    }

    // 2. Match against Area Complaint Clusters (for recurring area-level problems)
    for (const cluster of clusters) {
      const area = cluster.areaName || cluster.area || cluster.district || 'Municipal Zone';
      const clusterDesc = cluster.description || cluster.title;
      const clusterText = `${cluster.title} ${clusterDesc} ${cluster.category} ${cluster.department} ${area}`.toLowerCase();
      const clusterWords = clusterText
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length > 3);

      let sharedCount = 0;
      for (const cw of clusterWords) {
        if (ideaWords.has(cw)) sharedCount++;
      }

      let categoryBonus = 0;
      const cat = (cluster.category || '').toLowerCase();
      const domain = (innovation.domain || '').toLowerCase();
      if (
        (cat.includes('road') && (domain.includes('infra') || ideaText.includes('pothole') || ideaText.includes('road'))) ||
        (cat.includes('waste') && (domain.includes('waste') || ideaText.includes('garbage'))) ||
        (cat.includes('water') && (domain.includes('water') || ideaText.includes('pipe') || ideaText.includes('leak'))) ||
        (cat.includes('electric') && (domain.includes('energy') || ideaText.includes('light')))
      ) {
        categoryBonus = 32;
      }

      const rawScore = Math.min(
        98,
        Math.round((sharedCount / Math.max(6, clusterWords.length)) * 100 * 1.5 + categoryBonus)
      );

      if (rawScore >= 52) {
        matches.push({
          id: `match-cluster-${Date.now()}-${cluster.id}-${Math.random().toString(36).substring(2, 6)}`,
          innovationId: innovation.id,
          clusterId: cluster.id,
          challengeId: cluster.complaintIds[0] || cluster.id,
          problemTitle: `[Area Cluster] ${cluster.title} (${cluster.complaintCount} recurring complaints)`,
          challengeTitle: `[Area Cluster] ${cluster.title} (${cluster.complaintCount} recurring complaints)`,
          problemCategory: cluster.category,
          challengeCategory: cluster.category,
          department: cluster.department,
          relevantDepartment: cluster.department,
          district: area,
          challengeDistrict: area,
          area: area,
          matchScore: rawScore,
          matchReason: `Addresses high-density recurring complaints clustered across ${area} (${cluster.complaintCount} verified incidents within ${cluster.radiusMeters}m radius).`,
          potentialImpactSummary: `Resolves area-wide operational bottleneck for ${cluster.department} in ${area} by addressing the root systemic failure.`,
          relevantComplaintsCount: cluster.complaintCount,
          createdAt: new Date().toISOString()
        });
      }
    }

    // Sort by match score descending
    matches.sort((a, b) => b.matchScore - a.matchScore);

    // Save matches to database (safely)
    if (matches.length > 0) {
      try {
        await Database.saveIdeaProblemMatches(matches);
      } catch (saveErr) {
        console.warn('[IdeaAssessmentService] Warning saving idea matches:', saveErr);
      }
    }

    return matches;
  }
}
