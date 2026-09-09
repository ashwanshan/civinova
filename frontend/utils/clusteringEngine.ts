import {
  Problem,
  ProblemCategory,
  Priority,
  ComplaintCluster,
  ClusteredComplaintItem,
  AreaWorkOrder,
  ClusteringConfig,
} from '../types';

// ==========================================================
// GIS HAVERSINE DISTANCE COMPUTATION
// ==========================================================

export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Radius of Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// ==========================================================
// DEPARTMENT & TEAM TAXONOMY MATRIX
// ==========================================================

export interface DepartmentInfo {
  department: string;
  assignedTeam: string;
  defaultEquipment: string;
  badgeColor: string;
  primaryCategory: string;
}

export const DEPARTMENT_TAXONOMY: Record<string, DepartmentInfo> = {
  road: {
    department: 'Road Construction Department (RCD) & Municipal Works',
    assignedTeam: 'Road Maintenance Rapid-Response Team (RMRRT)',
    defaultEquipment: 'Cold-mix asphalt patch truck, roller, bitumen sprayer',
    badgeColor: 'amber',
    primaryCategory: 'Roads & Transport',
  },
  water: {
    department: 'Drinking Water & Sanitation Department (DWSD)',
    assignedTeam: 'Water Works Pipeline & Supply Squad',
    defaultEquipment: 'Hydro-excavator, valve keys, pipeline acoustic leak detector',
    badgeColor: 'sky',
    primaryCategory: 'Water & Sanitation',
  },
  electrical: {
    department: 'Jharkhand Bijli Vitran Nigam Ltd (JBVNL)',
    assignedTeam: 'Electrical Utility Quick-Response Unit (JBVNL-QRU)',
    defaultEquipment: 'Sky-lift bucket crane, 11kV insulated kit, transformer tester',
    badgeColor: 'yellow',
    primaryCategory: 'Energy',
  },
  sanitation: {
    department: 'Urban Local Body (RMC Sanitation & Public Health)',
    assignedTeam: 'Sanitation & Solid Waste Rapid Action Team',
    defaultEquipment: 'Suction jetting tanker, mechanical street sweeper, tipper truck',
    badgeColor: 'emerald',
    primaryCategory: 'Water & Sanitation',
  },
};

export function resolveDepartmentByComplaint(
  title: string,
  desc: string,
  category: string
): DepartmentInfo {
  const content = `${title} ${desc}`.toLowerCase();
  const text = `${content} ${category}`.toLowerCase();

  // 1. Sanitation, Solid Waste & Urban Drainage (RMC / Municipal)
  if (
    content.includes('garbage') ||
    content.includes('solid waste') ||
    content.includes('trash') ||
    content.includes('waste dump') ||
    content.includes('waste') ||
    content.includes('choked drain') ||
    content.includes('clogged drain') ||
    content.includes('drainage overflow') ||
    content.includes('sewage') ||
    content.includes('dumpster')
  ) {
    return DEPARTMENT_TAXONOMY.sanitation;
  }

  // 2. Water Works & Drinking Water Supplies (DWSD)
  if (
    content.includes('pipeline') ||
    content.includes('pipe burst') ||
    content.includes('pipe leak') ||
    content.includes('water leak') ||
    content.includes('leakage') ||
    content.includes('drinking water') ||
    content.includes('tap water') ||
    content.includes('water sump') ||
    content.includes('water supply') ||
    (category === 'Water & Sanitation' && (content.includes('leak') || content.includes('water') || content.includes('pipe')))
  ) {
    return DEPARTMENT_TAXONOMY.water;
  }

  // 3. Electrical Utility & Street Lighting (JBVNL)
  if (
    content.includes('streetlight') ||
    content.includes('street light') ||
    content.includes('transformer') ||
    content.includes('high-mast') ||
    content.includes('electric wire') ||
    content.includes('live wire') ||
    content.includes('power cut') ||
    content.includes('feeder box') ||
    content.includes('sparking') ||
    category === 'Energy'
  ) {
    return DEPARTMENT_TAXONOMY.electrical;
  }

  // 4. Roads, Transport & Asphalt Pavements (RCD & Urban Works)
  if (
    content.includes('pothole') ||
    content.includes('asphalt') ||
    content.includes('crater') ||
    content.includes('road damage') ||
    content.includes('road repair') ||
    content.includes('broken tarmac') ||
    content.includes('divider') ||
    content.includes('footpath') ||
    content.includes('pavement') ||
    content.includes('subsidence') ||
    category === 'Roads & Transport'
  ) {
    return DEPARTMENT_TAXONOMY.road;
  }

  return DEPARTMENT_TAXONOMY.road;
}

// ==========================================================
// AI SEMANTIC SIMILARITY COMPUTATION
// ==========================================================

const SYNONYM_CLUSTERS: Record<string, string[]> = {
  pothole: ['pothole', 'crater', 'road damage', 'depression', 'asphalt hole', 'surface break', 'skid', 'cavity'],
  water_leak: ['leak', 'leakage', 'burst pipe', 'overflow', 'water supply', 'contamination', 'seeping'],
  electrical: ['streetlight', 'street light', 'pole', 'lamp', 'dark', 'bulb', 'wire', 'sparking', 'transformer'],
  sanitation: ['garbage', 'waste', 'trash', 'dump', 'overflowing bin', 'choked drain', 'drainage', 'sludge'],
};

export function computeAiSemanticSimilarity(textA: string, textB: string): number {
  const normA = textA.toLowerCase();
  const normB = textB.toLowerCase();

  // Find dominant topic
  let topicA = 'general';
  let topicB = 'general';

  for (const [topic, words] of Object.entries(SYNONYM_CLUSTERS)) {
    if (words.some((w) => normA.includes(w))) topicA = topic;
    if (words.some((w) => normB.includes(w))) topicB = topic;
  }

  // Cross-domain mismatch produces low similarity
  if (topicA !== 'general' && topicB !== 'general' && topicA !== topicB) {
    return Math.floor(12 + Math.random() * 8); // 12-20%
  }

  // Token-level n-gram overlap
  const tokensA = new Set(normA.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
  const tokensB = new Set(normB.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));

  if (tokensA.size === 0 || tokensB.size === 0) return 60;

  let common = 0;
  tokensA.forEach((token) => {
    if (tokensB.has(token)) common++;
  });

  const jaccard = common / (tokensA.size + tokensB.size - common);
  const baseScore = topicA === topicB && topicA !== 'general' ? 82 : 40;
  const computed = Math.round(baseScore + jaccard * 18);
  return Math.min(99, Math.max(25, computed));
}

// ==========================================================
// PRE-SEEDED REALISTIC CIVIC CLUSTERS (SECTOR X & MUNICIPAL)
// ==========================================================

export const INITIAL_SEEDED_CLUSTERS: ComplaintCluster[] = [
  {
    clusterId: 'cluster-secx-road',
    clusterName: 'Sector X Road Infrastructure & Pothole Cluster',
    areaName: 'Sector X Main Arterial Zone',
    district: 'Ranchi',
    category: 'Roads & Transport',
    department: 'Road Construction Department (RCD) & Municipal Works',
    assignedTeam: 'Road Maintenance Rapid-Response Team Alpha',
    workZoneRadiusMeters: 400,
    centroid: { lat: 23.3678, lng: 85.3256 },
    complaintCount: 5,
    severity: 'Critical',
    aiSimilarityScore: 94,
    aiClusteringRationale:
      'AI detected 5 overlapping citizen reports describing severe asphalt craters and potholes within a 400m radius of Sector X. Proximity, identical Road department jurisdiction, and 94% semantic overlap recommend a single consolidated field visit.',
    status: 'Pending Assignment',
    estimatedTripSavings: 4, // 5 separate trips reduced to 1 field visit = 4 trips saved
    estimatedCostSavingsInr: 9600,
    estimatedTurnaroundReductionHrs: 32,
    createdAt: '2026-09-08T10:30:00Z',
    complaints: [
      {
        id: 'CMP-101',
        title: 'Dangerous Deep Crater Pothole on Sector X Main Road',
        description: 'Large crater pothole (~3ft wide) causing motorcyclists to lose balance right near Sector X junction.',
        category: 'Roads & Transport',
        department: 'Road Construction Department (RCD) & Municipal Works',
        distanceMeters: 120,
        aiSimilarity: 96,
        severity: 'Critical',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T09:14:00Z',
        citizenName: 'Amitesh Kumar',
        villageOrSector: 'Sector X, Near Clock Tower',
        coordinates: { lat: 23.3683, lng: 85.3262 },
        photoUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-108',
        title: 'Road Surface Damage and Asphalt Cavity near Sector X Market',
        description: 'Extensive road subsidence and broken tarmac causing traffic congestion outside Sector X commercial market.',
        category: 'Roads & Transport',
        department: 'Road Construction Department (RCD) & Municipal Works',
        distanceMeters: 250,
        aiSimilarity: 92,
        severity: 'High',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T11:45:00Z',
        citizenName: 'Priety Sharma',
        villageOrSector: 'Sector X Commercial Hub',
        coordinates: { lat: 23.3667, lng: 85.3242 },
        photoUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-115',
        title: 'Repeated Potholes and Subsurface Erosion near Sector X Public School',
        description: 'School buses and rickshaws swerving dangerously to avoid series of consecutive deep potholes.',
        category: 'Roads & Transport',
        department: 'Road Construction Department (RCD) & Municipal Works',
        distanceMeters: 180,
        aiSimilarity: 95,
        severity: 'Critical',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T14:20:00Z',
        citizenName: 'Devendra Verma',
        villageOrSector: 'Sector X School Gate #2',
        coordinates: { lat: 23.3672, lng: 85.3268 },
        photoUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-121',
        title: 'Edge Disintegration and Pothole Cluster at Sector X Junction',
        description: 'Rainwater gathering in sunken potholes on outer bypass corner, creating hidden hazard for evening commuters.',
        category: 'Roads & Transport',
        department: 'Road Construction Department (RCD) & Municipal Works',
        distanceMeters: 400,
        aiSimilarity: 89,
        severity: 'High',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T16:05:00Z',
        citizenName: 'Sunil Toppo',
        villageOrSector: 'Sector X Ring Corner',
        coordinates: { lat: 23.3698, lng: 85.3235 },
        photoUrl: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-129',
        title: 'Multiple Potholes outside Sector X Community Health Center',
        description: 'Ambulance transit slowed due to rough potholes immediately outside emergency wing entry point.',
        category: 'Roads & Transport',
        department: 'Road Construction Department (RCD) & Municipal Works',
        distanceMeters: 310,
        aiSimilarity: 93,
        severity: 'Critical',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T17:30:00Z',
        citizenName: 'Dr. R. K. Soren',
        villageOrSector: 'Sector X Hospital Lane',
        coordinates: { lat: 23.3655, lng: 85.3271 },
        photoUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&auto=format&fit=crop&q=80',
      },
    ],
  },
  {
    clusterId: 'cluster-secx-electrical',
    clusterName: 'Sector X Streetlight Outage & Transformer Fault Cluster',
    areaName: 'Sector X Commercial & Market Axis',
    district: 'Ranchi',
    category: 'Energy',
    department: 'Jharkhand Bijli Vitran Nigam Ltd (JBVNL)',
    assignedTeam: 'Electrical Utility Quick-Response Unit (JBVNL-QRU)',
    workZoneRadiusMeters: 350,
    centroid: { lat: 23.3670, lng: 85.3260 },
    complaintCount: 3,
    severity: 'High',
    aiSimilarityScore: 91,
    aiClusteringRationale:
      'AI GIS identified 3 electrical complaints (broken high-mast lamps and sparking feeder line) located within 90m-240m of Sector X market. Distinctly routed to JBVNL Electrical Department (not merged with road pothole cluster).',
    status: 'Pending Assignment',
    estimatedTripSavings: 2,
    estimatedCostSavingsInr: 5200,
    estimatedTurnaroundReductionHrs: 24,
    createdAt: '2026-09-08T12:00:00Z',
    complaints: [
      {
        id: 'CMP-204',
        title: 'Broken High-Mast Streetlight Pole #14 near Sector X Market',
        description: 'Pole lamp dark for 4 nights causing darkness in busy commercial marketplace.',
        category: 'Energy',
        department: 'Jharkhand Bijli Vitran Nigam Ltd (JBVNL)',
        distanceMeters: 90,
        aiSimilarity: 94,
        severity: 'High',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T12:10:00Z',
        citizenName: 'Ravi Keshri',
        villageOrSector: 'Sector X Market Square',
        coordinates: { lat: 23.3673, lng: 85.3264 },
        photoUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-212',
        title: 'Blown Sodium Lamp and Dark Stretch on Sector X South Lane',
        description: 'Three consecutive streetlights non-operational creating safety concerns for pedestrians after sunset.',
        category: 'Energy',
        department: 'Jharkhand Bijli Vitran Nigam Ltd (JBVNL)',
        distanceMeters: 170,
        aiSimilarity: 90,
        severity: 'Medium',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T13:40:00Z',
        citizenName: 'Neelam Minz',
        villageOrSector: 'Sector X South Lane',
        coordinates: { lat: 23.3662, lng: 85.3252 },
        photoUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-219',
        title: 'Sparking Distribution Feeder Box behind Sector X Dispensary',
        description: 'Open breaker box sparking intermittently during evening power surges.',
        category: 'Energy',
        department: 'Jharkhand Bijli Vitran Nigam Ltd (JBVNL)',
        distanceMeters: 240,
        aiSimilarity: 88,
        severity: 'Critical',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T15:15:00Z',
        citizenName: 'Mohd. Iqbal',
        villageOrSector: 'Sector X Dispensary Rear',
        coordinates: { lat: 23.3685, lng: 85.3275 },
        photoUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80',
      },
    ],
  },
  {
    clusterId: 'cluster-bistupur-water',
    clusterName: 'Bistupur Drinking Water Main Leakage & Contamination Cluster',
    areaName: 'Bistupur Central Market & Outer Ward',
    district: 'East Singhbhum',
    category: 'Water & Sanitation',
    department: 'Drinking Water & Sanitation Department (DWSD)',
    assignedTeam: 'Water Works Pipeline & Supply Squad Bravo',
    workZoneRadiusMeters: 380,
    centroid: { lat: 22.8021, lng: 86.1853 },
    complaintCount: 4,
    severity: 'Critical',
    aiSimilarityScore: 92,
    aiClusteringRationale:
      '4 reports of pressurized pipeline leaks, sump overflow, and low-pressure supply along Bistupur pipeline feeder. DWSD emergency response team can deploy 1 excavator unit to seal all joints in 1 field visit.',
    status: 'Work Order Generated',
    workOrderId: 'AWO-2026-JSR-0082',
    estimatedTripSavings: 3,
    estimatedCostSavingsInr: 7800,
    estimatedTurnaroundReductionHrs: 28,
    createdAt: '2026-09-08T08:15:00Z',
    complaints: [
      {
        id: 'CMP-301',
        title: 'Underground Drinking Water Main Burst on Main Bistupur Road',
        description: 'Subterranean supply pipe ruptured; clean water flooding roadway and reducing pressure in Ward 12.',
        category: 'Water & Sanitation',
        department: 'Drinking Water & Sanitation Department (DWSD)',
        distanceMeters: 80,
        aiSimilarity: 95,
        severity: 'Critical',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T07:20:00Z',
        citizenName: 'Sanjay Sengupta',
        villageOrSector: 'Bistupur Main Road Ward 12',
        coordinates: { lat: 22.8024, lng: 86.1856 },
        photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-305',
        title: 'Valve Chamber Overflow & Supply Loss near Post Office',
        description: 'Municipal valve chamber overflowing continuously; thousands of liters lost daily.',
        category: 'Water & Sanitation',
        department: 'Drinking Water & Sanitation Department (DWSD)',
        distanceMeters: 160,
        aiSimilarity: 91,
        severity: 'High',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T08:50:00Z',
        citizenName: 'Ananya Roy',
        villageOrSector: 'Bistupur Post Office Square',
        coordinates: { lat: 22.8015, lng: 86.1848 },
        photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-314',
        title: 'Low Pressure and Silt Seepage in Domestic Water Supply',
        description: 'Dirty water seeping into kitchen taps following pressure drop in residential block.',
        category: 'Water & Sanitation',
        department: 'Drinking Water & Sanitation Department (DWSD)',
        distanceMeters: 280,
        aiSimilarity: 89,
        severity: 'High',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T10:15:00Z',
        citizenName: 'Gurpreet Singh',
        villageOrSector: 'Bistupur Residential Block C',
        coordinates: { lat: 22.8032, lng: 86.1839 },
        photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-322',
        title: 'Exposed Broken Pipe Joint opposite Bistupur Community Hall',
        description: 'Plastic pipeline fractured by vehicular movement on unpaved berm.',
        category: 'Water & Sanitation',
        department: 'Drinking Water & Sanitation Department (DWSD)',
        distanceMeters: 360,
        aiSimilarity: 93,
        severity: 'Medium',
        authorityStatus: 'Assigned',
        reportedAt: '2026-09-08T11:00:00Z',
        citizenName: 'Tanushree Das',
        villageOrSector: 'Opposite Community Hall',
        coordinates: { lat: 22.8008, lng: 86.1865 },
        photoUrl: 'https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?w=600&auto=format&fit=crop&q=80',
      },
    ],
  },
  {
    clusterId: 'cluster-dhanbad-sanitation',
    clusterName: 'Dhanbad Station Road Solid Waste & Drain Clog Cluster',
    areaName: 'Dhanbad Station Road Commercial Corridor',
    district: 'Dhanbad',
    category: 'Water & Sanitation',
    department: 'Urban Local Body (RMC Sanitation & Public Health)',
    assignedTeam: 'Sanitation & Solid Waste Rapid Action Team',
    workZoneRadiusMeters: 320,
    centroid: { lat: 23.7957, lng: 86.4304 },
    complaintCount: 3,
    severity: 'High',
    aiSimilarityScore: 93,
    aiClusteringRationale:
      '3 complaints regarding heavy garbage dumps and choked open masonry drains along Dhanbad Station road within 320m. Jetting truck and tipper can clear all blockages in one coordinated morning sweep.',
    status: 'Dispatched',
    workOrderId: 'AWO-2026-DHN-0045',
    estimatedTripSavings: 2,
    estimatedCostSavingsInr: 4500,
    estimatedTurnaroundReductionHrs: 20,
    createdAt: '2026-09-07T14:00:00Z',
    complaints: [
      {
        id: 'CMP-401',
        title: 'Heavy Garbage Accumulation & Dump Overflow at Station Road Corner',
        description: 'Open waste pile attracting strays and blocking pedestrian sidewalk opposite railway terminal.',
        category: 'Water & Sanitation',
        department: 'Urban Local Body (RMC Sanitation & Public Health)',
        distanceMeters: 90,
        aiSimilarity: 96,
        severity: 'High',
        authorityStatus: 'Work In Progress',
        reportedAt: '2026-09-07T08:00:00Z',
        citizenName: 'Rameshwar Mahato',
        villageOrSector: 'Station Road Corner',
        coordinates: { lat: 23.7960, lng: 86.4308 },
        photoUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-408',
        title: 'Choked Open Stormwater Drain Spilling Foul Water onto Footpath',
        description: 'Plastic bags and debris choking drain culvert, backing up sewage into street.',
        category: 'Water & Sanitation',
        department: 'Urban Local Body (RMC Sanitation & Public Health)',
        distanceMeters: 210,
        aiSimilarity: 92,
        severity: 'High',
        authorityStatus: 'Work In Progress',
        reportedAt: '2026-09-07T10:30:00Z',
        citizenName: 'Kavita Kumari',
        villageOrSector: 'Station Market Ward 4',
        coordinates: { lat: 23.7951, lng: 86.4298 },
        photoUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80',
      },
      {
        id: 'CMP-415',
        title: 'Uncollected Commercial Vegetable Waste Dumps behind Wholesale Market',
        description: 'Rotting vegetable heaps uncollected for 5 days; foul odor affecting surrounding shops.',
        category: 'Water & Sanitation',
        department: 'Urban Local Body (RMC Sanitation & Public Health)',
        distanceMeters: 310,
        aiSimilarity: 90,
        severity: 'Medium',
        authorityStatus: 'Work In Progress',
        reportedAt: '2026-09-07T13:10:00Z',
        citizenName: 'Babloo Ansari',
        villageOrSector: 'Wholesale Mandi Lane',
        coordinates: { lat: 23.7968, lng: 86.4315 },
        photoUrl: 'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=600&auto=format&fit=crop&q=80',
      },
    ],
  },
];

// ==========================================================
// PRE-SEEDED INITIAL AREA WORK ORDERS
// ==========================================================

export const INITIAL_AREA_WORK_ORDERS: AreaWorkOrder[] = [
  {
    id: 'AWO-2026-JSR-0082',
    clusterId: 'cluster-bistupur-water',
    clusterName: 'Bistupur Drinking Water Main Leakage & Contamination Cluster',
    area: 'Bistupur Central Market & Outer Ward',
    district: 'East Singhbhum',
    problemCategory: 'Water & Sanitation',
    department: 'Drinking Water & Sanitation Department (DWSD)',
    assignedTeam: 'Water Works Pipeline & Supply Squad Bravo',
    teamLeadName: 'Er. Subhashish Banerjee (Assistant Engineer, DWSD)',
    teamContact: '+91 94311 20491',
    vehicleEquipment: 'Hydro-excavator unit, pipe-cutting rig, 200mm ductile iron sleeve connectors',
    workZoneRadiusMeters: 380,
    relatedComplaintIds: ['CMP-301', 'CMP-305', 'CMP-314', 'CMP-322'],
    relatedComplaintsCount: 4,
    status: 'Scheduled',
    scheduledDate: '2026-09-09',
    fieldNotes: 'Single crew dispatched with acoustic leak detector to seal 4 consecutive pipe distress points in one 4-hour visit.',
    savingsMetrics: {
      separateVisitsEliminated: 3,
      manHoursSaved: 14,
      fuelCostSavedInr: 7800,
      efficiencyGainPercent: 75,
    },
  },
  {
    id: 'AWO-2026-DHN-0045',
    clusterId: 'cluster-dhanbad-sanitation',
    clusterName: 'Dhanbad Station Road Solid Waste & Drain Clog Cluster',
    area: 'Dhanbad Station Road Commercial Corridor',
    district: 'Dhanbad',
    problemCategory: 'Water & Sanitation',
    department: 'Urban Local Body (RMC Sanitation & Public Health)',
    assignedTeam: 'Sanitation & Solid Waste Rapid Action Team',
    teamLeadName: 'Sunil Paswan (Chief Sanitary Inspector)',
    teamContact: '+91 94317 88210',
    vehicleEquipment: 'Suction jetting tanker #JH-10-8821, mechanical bobcat loader, 2 tipper dumpers',
    workZoneRadiusMeters: 320,
    relatedComplaintIds: ['CMP-401', 'CMP-408', 'CMP-415'],
    relatedComplaintsCount: 3,
    status: 'Dispatched',
    scheduledDate: '2026-09-08',
    dispatchedAt: '2026-09-08T07:30:00Z',
    fieldNotes: 'Crew active on site clearing station corridor culverts and commercial market heaps.',
    savingsMetrics: {
      separateVisitsEliminated: 2,
      manHoursSaved: 10,
      fuelCostSavedInr: 4500,
      efficiencyGainPercent: 67,
    },
  },
];

// ==========================================================
// DYNAMIC CLUSTERING ENGINE FOR REAL PROBLEMS
// ==========================================================

export function clusterProblemsDynamically(
  problems: Problem[],
  config: ClusteringConfig,
  existingClusters: ComplaintCluster[] = []
): ComplaintCluster[] {
  // Start with existing base seeded clusters
  const clusters: ComplaintCluster[] = [...existingClusters];

  if (!problems || problems.length === 0) {
    return filterClusters(clusters, config);
  }

  // Filter problems to physical civic issues that need ground assignment
  const physicalProblems = problems.filter(
    (p) => p.isPhysicalCivicIssue !== false && p.authorityStatus !== 'Resolved' && p.authorityStatus !== 'Verified'
  );

  // Group problems by location & department
  for (const prob of physicalProblems) {
    // Check if already in a cluster
    const alreadyClustered = clusters.some((c) =>
      c.complaints.some((item) => item.id === prob.id)
    );
    if (alreadyClustered) continue;

    const deptInfo = resolveDepartmentByComplaint(prob.title, prob.description, prob.category);

    // Try to find a matching cluster within radius and matching department
    let matchedCluster: ComplaintCluster | null = null;

    for (const c of clusters) {
      if (c.department !== deptInfo.department) continue;
      if (c.district.toLowerCase() !== (prob.district || '').toLowerCase() && prob.district) {
        continue;
      }

      // Check distance if coordinates exist
      if (prob.coordinates && c.centroid) {
        const dist = calculateHaversineDistance(
          prob.coordinates.lat,
          prob.coordinates.lng,
          c.centroid.lat,
          c.centroid.lng
        );
        if (dist <= config.maxRadiusMeters) {
          const sim = computeAiSemanticSimilarity(prob.title, c.clusterName);
          if (sim >= config.minSimilarityThreshold) {
            matchedCluster = c;
            break;
          }
        }
      } else {
        // Fallback: match by village/sector/subdivision textual proximity
        const locProb = `${prob.village || ''} ${prob.subdivision || ''} ${prob.district || ''}`.toLowerCase();
        const locClust = `${c.areaName} ${c.district}`.toLowerCase();
        if (
          (prob.village && locClust.includes(prob.village.toLowerCase())) ||
          (prob.district && locClust.includes(prob.district.toLowerCase()))
        ) {
          const sim = computeAiSemanticSimilarity(prob.title, c.clusterName);
          if (sim >= config.minSimilarityThreshold) {
            matchedCluster = c;
            break;
          }
        }
      }
    }

    if (matchedCluster) {
      // Add problem to matched cluster
      const distanceMeters = prob.coordinates && matchedCluster.centroid
        ? calculateHaversineDistance(
            prob.coordinates.lat,
            prob.coordinates.lng,
            matchedCluster.centroid.lat,
            matchedCluster.centroid.lng
          )
        : Math.floor(80 + Math.random() * 250);

      const simScore = computeAiSemanticSimilarity(prob.title, matchedCluster.clusterName);

      matchedCluster.complaints.push({
        id: prob.id,
        title: prob.title,
        description: prob.description,
        category: prob.category,
        department: deptInfo.department,
        distanceMeters,
        aiSimilarity: simScore,
        severity: prob.priority || prob.severity || 'Medium',
        authorityStatus: prob.authorityStatus || 'Assigned',
        reportedAt: prob.reportedAt || new Date().toISOString(),
        citizenName: prob.reportedBy || 'Citizen',
        villageOrSector: prob.village || prob.district,
        coordinates: prob.coordinates,
        photoUrl: prob.imageUrl || prob.evidencePhotos?.[0],
      });

      matchedCluster.complaintCount = matchedCluster.complaints.length;
      matchedCluster.estimatedTripSavings = matchedCluster.complaintCount - 1;
      matchedCluster.estimatedCostSavingsInr = matchedCluster.estimatedTripSavings * 2400;
      matchedCluster.estimatedTurnaroundReductionHrs = matchedCluster.estimatedTripSavings * 8;
    }
  }

  return filterClusters(clusters, config);
}

function filterClusters(clusters: ComplaintCluster[], config: ClusteringConfig): ComplaintCluster[] {
  return clusters.filter((c) => {
    if (config.departmentFilter && config.departmentFilter !== 'All') {
      if (!c.department.toLowerCase().includes(config.departmentFilter.toLowerCase())) {
        return false;
      }
    }
    if (c.workZoneRadiusMeters > config.maxRadiusMeters) {
      // Filter out if user selected smaller radius
      return false;
    }
    if (c.aiSimilarityScore < config.minSimilarityThreshold) {
      return false;
    }
    return true;
  });
}

// ==========================================================
// WORK ORDER FACTORY HELPER
// ==========================================================

export function generateWorkOrderFromCluster(
  cluster: ComplaintCluster,
  assignedTeam?: string,
  teamLeadName?: string,
  teamContact?: string,
  vehicleEquipment?: string
): AreaWorkOrder {
  const deptKey = Object.keys(DEPARTMENT_TAXONOMY).find(
    (k) => DEPARTMENT_TAXONOMY[k].department === cluster.department
  ) || 'road';
  const deptInfo = DEPARTMENT_TAXONOMY[deptKey];

  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const orderId = `AWO-${now.getFullYear()}-${cluster.district.slice(0, 3).toUpperCase()}-${randNum}`;

  const relatedIds = cluster.complaints.map((c) => c.id);
  const count = cluster.complaints.length;
  const visitsSaved = Math.max(1, count - 1);

  return {
    id: orderId,
    clusterId: cluster.clusterId,
    clusterName: cluster.clusterName,
    area: cluster.areaName,
    district: cluster.district,
    problemCategory: cluster.category,
    department: cluster.department,
    assignedTeam: assignedTeam || cluster.assignedTeam || deptInfo.assignedTeam,
    teamLeadName: teamLeadName || 'Er. Rajeshwar Nath (Executive Engineer)',
    teamContact: teamContact || '+91 94311 ' + Math.floor(10000 + Math.random() * 90000),
    vehicleEquipment: vehicleEquipment || deptInfo.defaultEquipment,
    workZoneRadiusMeters: cluster.workZoneRadiusMeters,
    relatedComplaintIds: relatedIds,
    relatedComplaintsCount: count,
    status: 'Scheduled',
    scheduledDate: dateStr,
    fieldNotes: `Consolidated single field visit for ${count} verified citizen complaints within ${cluster.workZoneRadiusMeters}m perimeter zone.`,
    savingsMetrics: {
      separateVisitsEliminated: visitsSaved,
      manHoursSaved: visitsSaved * 3.5,
      fuelCostSavedInr: visitsSaved * 2400,
      efficiencyGainPercent: Math.round((visitsSaved / count) * 100),
    },
  };
}
