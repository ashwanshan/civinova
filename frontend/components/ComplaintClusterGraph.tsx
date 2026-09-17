import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Layers,
  MapPin,
  CheckCircle,
  Wrench,
  AlertTriangle,
  Eye,
  Building2,
  ExternalLink,
  ShieldCheck,
  Clock,
  Sparkles,
  ChevronRight,
  Filter,
  Check,
  Send,
  Lightbulb,
  Copy,
  Users,
  GitMerge,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Share2,
  Activity,
  ArrowRight
} from 'lucide-react';
import { ComplaintCluster, ClusterStatus, Problem } from '../types';

export interface ComplaintClusterGraphProps {
  clusters: ComplaintCluster[];
  selectedCluster: (ComplaintCluster & { memberComplaints?: Problem[] }) | null;
  onSelectCluster: (cluster: ComplaintCluster) => void;
  onOpenAssignModal: (cluster: ComplaintCluster, mode: 'response_team' | 'work_order') => void;
  onVerifyCluster: (clusterId: string) => void;
  onRejectCluster: (clusterId: string) => void;
  onPromoteCluster: (clusterId: string) => void;
  onInspectCluster: (cluster: ComplaintCluster) => void;
  onOpenProblem?: (problemId: string) => void;
  isGovernmentOfficer?: boolean;
}

interface GraphNode {
  id: string;
  type: 'cluster' | 'complaint' | 'team';
  label: string;
  sublabel?: string;
  clusterId: string;
  clusterRef: ComplaintCluster;
  complaintRef?: Problem;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  radius: number;
  color: string;
  glowColor: string;
  severity?: string;
  status?: string;
  category?: string;
  isDuplicate?: boolean;
  isAssigned?: boolean;
  complaintCount?: number;
}

interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'member' | 'team' | 'synergy';
  label?: string;
  color: string;
  dashed?: boolean;
  animated?: boolean;
}

export const ComplaintClusterGraph: React.FC<ComplaintClusterGraphProps> = ({
  clusters,
  selectedCluster,
  onSelectCluster,
  onOpenAssignModal,
  onVerifyCluster,
  onRejectCluster,
  onPromoteCluster,
  onInspectCluster,
  onOpenProblem,
  isGovernmentOfficer = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Pan and Zoom State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 30 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Dragging Node State
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Hovered Node for Tooltip
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Active Selected Node inside Graph
  const [activeNodeId, setActiveNodeId] = useState<string | null>(
    selectedCluster ? `cluster-${selectedCluster.id}` : null
  );

  // Sync selectedCluster prop with activeNodeId
  useEffect(() => {
    if (selectedCluster) {
      setActiveNodeId(`cluster-${selectedCluster.id}`);
    }
  }, [selectedCluster]);

  // Color helper based on Category / Type
  const getCategoryColor = (cat?: string, isDup?: boolean) => {
    if (isDup) return { main: '#f59e0b', glow: 'rgba(245, 158, 11, 0.4)', bg: '#78350f' };
    const lower = (cat || '').toLowerCase();
    if (lower.includes('road') || lower.includes('transport') || lower.includes('pwd')) {
      return { main: '#3b82f6', glow: 'rgba(59, 130, 246, 0.4)', bg: '#1e3a8a' };
    }
    if (lower.includes('water') || lower.includes('drainage') || lower.includes('phed')) {
      return { main: '#06b6d4', glow: 'rgba(6, 182, 212, 0.4)', bg: '#164e63' };
    }
    if (lower.includes('garbage') || lower.includes('sanitation') || lower.includes('waste')) {
      return { main: '#10b981', glow: 'rgba(16, 185, 129, 0.4)', bg: '#064e3b' };
    }
    if (lower.includes('electric') || lower.includes('energy') || lower.includes('light')) {
      return { main: '#eab308', glow: 'rgba(234, 179, 8, 0.4)', bg: '#713f12' };
    }
    return { main: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.4)', bg: '#4c1d95' };
  };

  // Filter clusters
  const filteredClusters = useMemo(() => {
    return clusters.filter(c => {
      if (categoryFilter !== 'all' && !c.category.toLowerCase().includes(categoryFilter.toLowerCase())) {
        return false;
      }
      if (typeFilter === 'duplicate' && !(c.isDuplicateCluster || c.clusterType === 'duplicate')) {
        return false;
      }
      if (typeFilter === 'related' && (c.isDuplicateCluster || c.clusterType === 'duplicate')) {
        return false;
      }
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchArea = (c.areaName || c.area || '').toLowerCase().includes(q);
        const matchCat = c.category.toLowerCase().includes(q);
        const matchId = c.id.toLowerCase().includes(q);
        return matchTitle || matchArea || matchCat || matchId;
      }
      return true;
    });
  }, [clusters, categoryFilter, typeFilter, statusFilter, searchQuery]);

  // Build Graph Nodes and Edges
  const { nodes, edges } = useMemo(() => {
    const nList: GraphNode[] = [];
    const eList: GraphEdge[] = [];

    const totalClusters = filteredClusters.length;
    if (totalClusters === 0) return { nodes: nList, edges: eList };

    // Grid / Ring layout for clusters
    const cols = Math.ceil(Math.sqrt(totalClusters * 1.5));
    const spacingX = 360;
    const spacingY = 320;

    filteredClusters.forEach((cluster, idx) => {
      const isDup = Boolean(cluster.isDuplicateCluster || cluster.clusterType === 'duplicate');
      const catColors = getCategoryColor(cluster.category, isDup);

      const col = idx % cols;
      const row = Math.floor(idx / cols);

      // Default position
      const defaultX = 220 + col * spacingX + (row % 2 === 1 ? 50 : 0);
      const defaultY = 180 + row * spacingY;

      const clusterNodeId = `cluster-${cluster.id}`;
      const cPos = nodePositions[clusterNodeId] || { x: defaultX, y: defaultY };

      // 1. Central Cluster Hub Node
      nList.push({
        id: clusterNodeId,
        type: 'cluster',
        label: isDup ? `${cluster.category} #${cluster.id.slice(-4)}` : `${cluster.areaName || 'Sector Area'} Cluster`,
        sublabel: `${cluster.complaintCount} Complaints • ${cluster.aiSimilarityScore || 88}% Match`,
        clusterId: cluster.id,
        clusterRef: cluster,
        x: cPos.x,
        y: cPos.y,
        radius: 36,
        color: catColors.main,
        glowColor: catColors.glow,
        severity: cluster.severity,
        status: cluster.status,
        category: cluster.category,
        isDuplicate: isDup,
        complaintCount: cluster.complaintCount,
      });

      // 2. Member Complaint Nodes (Orbiting Satellite Nodes)
      const complaintIds = cluster.complaintIds && cluster.complaintIds.length > 0
        ? cluster.complaintIds.slice(0, 6) // Display up to 6 satellite nodes per cluster
        : [`comp-${cluster.id}-1`, `comp-${cluster.id}-2`];

      const k = complaintIds.length;
      complaintIds.forEach((compId, cIdx) => {
        const angle = (2 * Math.PI * cIdx) / k - 0.4;
        const orbitRadius = 90;
        const defaultCompX = cPos.x + orbitRadius * Math.cos(angle);
        const defaultCompY = cPos.y + orbitRadius * Math.sin(angle);

        const compNodeId = `comp-${cluster.id}-${compId}`;
        const compPos = nodePositions[compNodeId] || { x: defaultCompX, y: defaultCompY };

        const isRep = compId === cluster.primaryComplaintId;

        nList.push({
          id: compNodeId,
          type: 'complaint',
          label: `#${compId.slice(-6).toUpperCase()}`,
          sublabel: isRep ? 'Representative' : cluster.category,
          clusterId: cluster.id,
          clusterRef: cluster,
          complaintRef: cluster.memberComplaints?.find(m => m.id === compId),
          x: compPos.x,
          y: compPos.y,
          radius: isRep ? 22 : 18,
          color: isRep ? '#f59e0b' : '#64748b',
          glowColor: isRep ? 'rgba(245, 158, 11, 0.4)' : 'rgba(100, 116, 139, 0.3)',
          category: cluster.category,
        });

        // Edge: Cluster Hub -> Complaint
        eList.push({
          id: `edge-${clusterNodeId}-${compNodeId}`,
          sourceId: clusterNodeId,
          targetId: compNodeId,
          type: 'member',
          label: isRep ? 'Primary (96%)' : `${cluster.aiSimilarityScore || 90}% Match`,
          color: isRep ? '#f59e0b' : catColors.main,
          dashed: !isRep,
          animated: true,
        });
      });

      // 3. Operational Field Team / Department Node
      const hasAssignedTeam = Boolean(cluster.assignedTeam);
      const teamLabel = cluster.assignedTeam || cluster.suggestedTeam || cluster.department || 'Field Response Squad';
      const teamAngle = -Math.PI / 2; // Position at the top of cluster
      const teamDistance = 115;
      const defaultTeamX = cPos.x + teamDistance * Math.cos(teamAngle);
      const defaultTeamY = cPos.y + teamDistance * Math.sin(teamAngle);

      const teamNodeId = `team-${cluster.id}`;
      const teamPos = nodePositions[teamNodeId] || { x: defaultTeamX, y: defaultTeamY };

      nList.push({
        id: teamNodeId,
        type: 'team',
        label: teamLabel,
        sublabel: hasAssignedTeam ? '✓ Work Order Active' : 'Suggested Team',
        clusterId: cluster.id,
        clusterRef: cluster,
        x: teamPos.x,
        y: teamPos.y,
        radius: 26,
        color: hasAssignedTeam ? '#10b981' : '#0d9488',
        glowColor: hasAssignedTeam ? 'rgba(16, 185, 129, 0.5)' : 'rgba(13, 148, 136, 0.3)',
        isAssigned: hasAssignedTeam,
      });

      // Edge: Cluster Hub -> Field Team
      eList.push({
        id: `edge-${clusterNodeId}-${teamNodeId}`,
        sourceId: clusterNodeId,
        targetId: teamNodeId,
        type: 'team',
        label: hasAssignedTeam ? 'Dispatched' : 'Assignable',
        color: hasAssignedTeam ? '#10b981' : '#0d9488',
        dashed: !hasAssignedTeam,
        animated: hasAssignedTeam,
      });
    });

    // 4. Synergy Inter-Cluster Links (Connect clusters in same area/district)
    for (let i = 0; i < filteredClusters.length; i++) {
      for (let j = i + 1; j < filteredClusters.length; j++) {
        const c1 = filteredClusters[i];
        const c2 = filteredClusters[j];
        if (c1.areaName && c2.areaName && c1.areaName.toLowerCase() === c2.areaName.toLowerCase()) {
          eList.push({
            id: `synergy-${c1.id}-${c2.id}`,
            sourceId: `cluster-${c1.id}`,
            targetId: `cluster-${c2.id}`,
            type: 'synergy',
            label: `Area Synergy: ${c1.areaName}`,
            color: '#14b8a6',
            dashed: true,
            animated: false,
          });
        }
      }
    }

    return { nodes: nList, edges: eList };
  }, [filteredClusters, nodePositions]);

  // Find currently selected cluster from activeNodeId
  const activeCluster = useMemo(() => {
    if (!activeNodeId) return null;
    const found = nodes.find(n => n.id === activeNodeId);
    if (!found) return null;
    return found.clusterRef;
  }, [activeNodeId, nodes]);

  // Mouse Handlers for Pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as HTMLElement).tagName === 'rect') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    } else if (draggedNodeId) {
      // Dragging a specific node
      const svgRect = svgRef.current?.getBoundingClientRect();
      if (!svgRect) return;

      const mouseCanvasX = (e.clientX - svgRect.left - pan.x) / zoom;
      const mouseCanvasY = (e.clientY - svgRect.top - pan.y) / zoom;

      setNodePositions(prev => ({
        ...prev,
        [draggedNodeId]: { x: mouseCanvasX, y: mouseCanvasY },
      }));
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggedNodeId(null);
  };

  // Zoom Controls
  const handleZoomIn = () => setZoom(z => Math.min(z * 1.25, 2.5));
  const handleZoomOut = () => setZoom(z => Math.max(z / 1.25, 0.4));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 40, y: 30 });
    setNodePositions({});
  };

  // Click on a node
  const handleNodeClick = (node: GraphNode, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveNodeId(node.id);
    onSelectCluster(node.clusterRef);
  };

  // Helper to get Node Coordinates for edges
  const getNodePos = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    return { x: node.x, y: node.y };
  };

  return (
    <div className="space-y-4">
      {/* Control & Statistics Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4">
        {/* Search & Quick Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search area, cluster, or ID..."
              className="pl-8 pr-3 py-1.5 bg-slate-800/90 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 w-44 sm:w-56"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Graph Types</option>
            <option value="duplicate">Duplicates (Amber)</option>
            <option value="related">Related Problems (Teal)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 focus:outline-hidden cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="detected">Pending Officer Verification</option>
            <option value="verified">Verified</option>
            <option value="assigned">Work Order Dispatched</option>
          </select>
        </div>

        {/* Live Topology Stats & View Controls */}
        <div className="flex items-center space-x-3">
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-[11px] font-mono text-slate-300">
            <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
            <span>{filteredClusters.length} Clusters</span>
            <span className="text-slate-500">•</span>
            <span>{nodes.filter(n => n.type === 'complaint').length} Complaints</span>
            <span className="text-slate-500">•</span>
            <span className="text-emerald-400">{filteredClusters.filter(c => c.assignedTeam).length} Dispatched</span>
          </div>

          <div className="flex items-center space-x-1 bg-slate-800 border border-slate-700 rounded-xl p-1">
            <button
              onClick={handleZoomIn}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleResetView}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition cursor-pointer"
              title="Reset View & Layout"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Canvas Area */}
      <div
        ref={containerRef}
        className="relative w-full h-[620px] bg-slate-950 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        {/* SVG Interactive Canvas */}
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          style={{ transform: 'translateZ(0)' }}
        >
          <defs>
            {/* Dot Matrix Pattern */}
            <pattern id="grid-dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#334155" opacity="0.35" />
            </pattern>

            {/* Glowing Filters */}
            <filter id="glow-neon" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="glow-strong" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="12" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background Grid */}
          <rect width="100%" height="100%" fill="#090d16" />
          <rect width="100%" height="100%" fill="url(#grid-dots)" />

          {/* Main Transformed Canvas Container */}
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* 1. EDGES / RELATIONSHIP LINKS */}
            {edges.map((edge) => {
              const src = getNodePos(edge.sourceId);
              const tgt = getNodePos(edge.targetId);

              const isHighlighted =
                activeNodeId === edge.sourceId || activeNodeId === edge.targetId;

              // Curved path for synergy links, straight for direct parent-child
              const isSynergy = edge.type === 'synergy';
              const midX = (src.x + tgt.x) / 2;
              const midY = (src.y + tgt.y) / 2 - (isSynergy ? 40 : 0);
              const d = isSynergy
                ? `M ${src.x} ${src.y} Q ${midX} ${midY} ${tgt.x} ${tgt.y}`
                : `M ${src.x} ${src.y} L ${tgt.x} ${tgt.y}`;

              return (
                <g key={edge.id} className="transition-opacity duration-300">
                  <path
                    d={d}
                    fill="none"
                    stroke={edge.color}
                    strokeWidth={isHighlighted ? 2.5 : edge.type === 'team' ? 2 : 1.5}
                    strokeDasharray={edge.dashed ? '5,5' : 'none'}
                    opacity={isHighlighted ? 0.9 : 0.45}
                    strokeLinecap="round"
                  />

                  {/* Animated Flow Pulse for Active / Dispatched Edges */}
                  {edge.animated && (
                    <circle r="3" fill={edge.color} opacity="0.85">
                      <animateMotion path={d} dur="3.5s" repeatCount="indefinite" />
                    </circle>
                  )}

                  {/* Edge Label (e.g. 92% Match or Dispatched) */}
                  {edge.label && (
                    <text
                      x={midX}
                      y={midY - 4}
                      fill={edge.color}
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                      opacity={isHighlighted ? 0.95 : 0.6}
                      className="pointer-events-none select-none"
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}

            {/* 2. NODES */}
            {nodes.map((node) => {
              const isActive = activeNodeId === node.id;
              const isHovered = hoveredNode?.id === node.id;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    setDraggedNodeId(node.id);
                  }}
                  onClick={(e) => handleNodeClick(node, e)}
                  onMouseEnter={(e) => {
                    setHoveredNode(node);
                    setTooltipPos({ x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => setHoveredNode(null)}
                  className="cursor-pointer group"
                >
                  {/* Outer Pulsing Aura for High-Priority or Active Nodes */}
                  {(isActive || node.severity === 'Critical' || node.severity === 'High') && (
                    <circle
                      r={node.radius + 12}
                      fill="none"
                      stroke={node.color}
                      strokeWidth="1.5"
                      opacity="0.35"
                      className="animate-pulse"
                    />
                  )}

                  {/* Active Highlight Ring */}
                  {isActive && (
                    <circle
                      r={node.radius + 6}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      strokeDasharray="4,4"
                      className="animate-[spin_8s_linear_infinite]"
                    />
                  )}

                  {/* Main Node Body Circle */}
                  <circle
                    r={node.radius}
                    fill={node.type === 'cluster' ? '#0f172a' : node.type === 'team' ? '#064e3b' : '#1e293b'}
                    stroke={node.color}
                    strokeWidth={isActive ? 3 : 2}
                    filter={isActive ? 'url(#glow-strong)' : isHovered ? 'url(#glow-neon)' : 'none'}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />

                  {/* Node Content / Icon */}
                  {node.type === 'cluster' && (
                    <>
                      {node.isDuplicate ? (
                        <text
                          y="-6"
                          textAnchor="middle"
                          fill="#f59e0b"
                          fontSize="13"
                          fontWeight="black"
                          className="pointer-events-none"
                        >
                          DUP
                        </text>
                      ) : (
                        <text
                          y="-6"
                          textAnchor="middle"
                          fill="#14b8a6"
                          fontSize="13"
                          fontWeight="black"
                          className="pointer-events-none"
                        >
                          AREA
                        </text>
                      )}
                      <text
                        y="12"
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="black"
                        className="pointer-events-none"
                      >
                        {node.complaintCount} issues
                      </text>
                    </>
                  )}

                  {node.type === 'team' && (
                    <text
                      y="4"
                      textAnchor="middle"
                      fill={node.isAssigned ? '#34d399' : '#5eead4'}
                      fontSize="9"
                      fontWeight="bold"
                      className="pointer-events-none"
                    >
                      {node.isAssigned ? '✓ TEAM' : 'SQUAD'}
                    </text>
                  )}

                  {node.type === 'complaint' && (
                    <text
                      y="3"
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="9"
                      fontFamily="monospace"
                      fontWeight="bold"
                      className="pointer-events-none"
                    >
                      {node.label}
                    </text>
                  )}

                  {/* Node Text Label Underneath */}
                  <text
                    y={node.radius + 14}
                    textAnchor="middle"
                    fill={isActive ? '#ffffff' : '#94a3b8'}
                    fontSize="10"
                    fontWeight={isActive ? 'bold' : 'normal'}
                    className="pointer-events-none select-none drop-shadow-sm"
                  >
                    {node.label.length > 22 ? `${node.label.slice(0, 20)}...` : node.label}
                  </text>

                  {/* Sublabel for Work Order Status */}
                  {node.sublabel && (
                    <text
                      y={node.radius + 26}
                      textAnchor="middle"
                      fill={node.isAssigned ? '#10b981' : '#64748b'}
                      fontSize="8"
                      fontFamily="monospace"
                      className="pointer-events-none select-none"
                    >
                      {node.sublabel}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Quick Operations & Work Order Assignment Drawer */}
        {activeCluster && (
          <div className="absolute top-4 right-4 w-80 sm:w-96 max-h-[580px] overflow-y-auto bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-3xl p-5 shadow-2xl text-slate-200 space-y-4 animate-in fade-in slide-in-from-right-4 duration-200 z-10">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  {activeCluster.isDuplicateCluster || activeCluster.clusterType === 'duplicate' ? (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-950 text-amber-300 border border-amber-800">
                      <Copy className="w-3 h-3 text-amber-400" />
                      <span>Duplicate Cluster</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-950 text-teal-300 border border-teal-800">
                      <Users className="w-3 h-3 text-teal-400" />
                      <span>Related Area Problems</span>
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-slate-400">
                    #{activeCluster.id.slice(-6).toUpperCase()}
                  </span>
                </div>
                <h3 className="text-base font-black text-white leading-tight">
                  {activeCluster.title}
                </h3>
                <div className="flex items-center space-x-1 text-xs text-slate-400 mt-1">
                  <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>{activeCluster.areaName || activeCluster.area}</span>
                  <span>• Within {activeCluster.radiusMeters}m</span>
                </div>
              </div>

              <button
                onClick={() => setActiveNodeId(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Metrics Chips */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Complaints</span>
                <span className="text-sm font-black text-indigo-400">{activeCluster.complaintCount} Total</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">AI Match</span>
                <span className="text-sm font-black text-teal-400">{activeCluster.aiSimilarityScore || 88}%</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Severity</span>
                <span className="text-sm font-black text-rose-400">{activeCluster.severity || 'High'}</span>
              </div>
            </div>

            {/* Operational Work Order Status Box */}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-semibold flex items-center space-x-1">
                  <Wrench className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Assigned Field Squad:</span>
                </span>
                {activeCluster.assignedTeam ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                    Dispatched
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-800">
                    Not Assigned
                  </span>
                )}
              </div>

              {activeCluster.assignedTeam ? (
                <div className="text-xs font-bold text-emerald-300">
                  {activeCluster.assignedTeam}
                  {activeCluster.assignedWorkerName && (
                    <span className="text-[11px] font-normal text-slate-400 block">
                      Lead: {activeCluster.assignedWorkerName}
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Suggested: <span className="text-slate-300 font-medium">{activeCluster.suggestedTeam || activeCluster.department}</span>
                </div>
              )}
            </div>

            {/* Member Complaints Preview */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">
                Clustered Complaints ({activeCluster.complaintIds.length})
              </span>
              <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                {activeCluster.complaintIds.map((cId) => (
                  <div
                    key={cId}
                    className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center justify-between text-xs hover:border-slate-600 transition"
                  >
                    <span className="font-mono text-indigo-300 font-bold">#{cId}</span>
                    {onOpenProblem && (
                      <button
                        onClick={() => onOpenProblem(cId)}
                        className="text-[11px] text-teal-400 hover:underline flex items-center space-x-0.5 cursor-pointer"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* CRITICAL ACTIONS: Work Order Assignment & Verification */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              {isGovernmentOfficer && (
                <>
                  <button
                    onClick={() => {
                      const mode = (activeCluster.clusterType === 'related' || activeCluster.isRelatedAreaCluster)
                        ? 'response_team'
                        : 'work_order';
                      onOpenAssignModal(activeCluster, mode);
                    }}
                    className={`w-full py-2.5 px-4 ${
                      (activeCluster.clusterType === 'related' || activeCluster.isRelatedAreaCluster)
                        ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-900/50'
                        : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-900/50'
                    } text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 shadow-lg cursor-pointer`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>
                      {activeCluster.assignedTeam
                        ? 'Re-assign / Update Work Order'
                        : (activeCluster.clusterType === 'related' || activeCluster.isRelatedAreaCluster)
                        ? 'Form Area Response Team'
                        : 'Dispatch Area Work Order'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    {activeCluster.status === 'detected' && (
                      <button
                        onClick={() => onVerifyCluster(activeCluster.id)}
                        className="flex-1 py-1.5 px-3 bg-blue-600/90 hover:bg-blue-600 text-white rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Verify Cluster</span>
                      </button>
                    )}

                    {!activeCluster.isInnovationChallenge && activeCluster.complaintCount >= 2 && (
                      <button
                        onClick={() => onPromoteCluster(activeCluster.id)}
                        className="flex-1 py-1.5 px-3 border border-purple-500/50 hover:bg-purple-950/50 text-purple-300 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Lightbulb className="w-3 h-3 text-purple-400" />
                        <span>Promote to SIH</span>
                      </button>
                    )}

                    <button
                      onClick={() => onInspectCluster(activeCluster)}
                      className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                      title="Inspect Full Details"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Details</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Canvas Legend */}
        <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-xs border border-slate-800 rounded-xl px-3 py-2 text-[10px] text-slate-400 flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span>Duplicate Cluster</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block" />
            <span>Related Area Cluster</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>Field Team Dispatched</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
            <span>Citizen Complaint</span>
          </div>
          <div className="text-slate-500 hidden sm:inline">
            Drag canvas to pan • Drag nodes to reposition • Click cluster to assign work
          </div>
        </div>
      </div>
    </div>
  );
};
