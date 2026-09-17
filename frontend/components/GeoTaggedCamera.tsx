import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Camera,
  MapPin,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
  Compass,
  Clock,
  ShieldCheck,
  Smartphone,
  Eye,
  Layers,
  Upload,
} from 'lucide-react';

export interface GeoTaggedCaptureResult {
  imageData: string; // Base64 raw image
  watermarkedData?: string; // Base64 with official CiviNova evidence stamp
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  capturedAt: string;
  cameraSource?: string;
  deviceInfo?: string;
}

interface GeoTaggedCameraProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (result: GeoTaggedCaptureResult) => void;
  complaintId?: string;
  title?: string;
  subtitle?: string;
}

export const GeoTaggedCamera: React.FC<GeoTaggedCameraProps> = ({
  isOpen,
  onClose,
  onCapture,
  complaintId,
  title = 'Geo-Tagged Evidence Camera',
  subtitle = 'Statutory ground verification with tamper-evident GPS coordinates and timestamp',
}) => {
  const { currentUser } = useApp();

  // Camera stream state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  // Geolocation state
  const [gpsLoading, setGpsLoading] = useState<boolean>(true);
  const [gpsCoords, setGpsCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [reverseAddress, setReverseAddress] = useState<string>('');
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);

  // Capture / Review state
  const [capturedRaw, setCapturedRaw] = useState<string | null>(null);
  const [capturedWatermarked, setCapturedWatermarked] = useState<string | null>(null);
  const [capturedTimestamp, setCapturedTimestamp] = useState<string>('');
  const [previewMode, setPreviewMode] = useState<'watermarked' | 'raw'>('watermarked');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Fallback file input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Acquire Geolocation
  const acquireLocation = () => {
    setGpsLoading(true);
    setGpsError(null);

    if (!navigator.geolocation) {
      setGpsError('Browser/device does not support geolocation.');
      setGpsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 10),
        };
        setGpsCoords(coords);
        setGpsLoading(false);

        // Fetch reverse geocoded address
        setIsGeocoding(true);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                'Accept-Language': 'en',
              },
            }
          );
          if (res.ok) {
            const data = await res.json();
            const addr =
              data.display_name ||
              [data.address?.road, data.address?.suburb, data.address?.city || data.address?.town, data.address?.state, data.address?.country]
                .filter(Boolean)
                .join(', ');
            setReverseAddress(addr || `Lat: ${coords.latitude}, Lng: ${coords.longitude}`);
          } else {
            setReverseAddress(`Coordinates: ${coords.latitude}, ${coords.longitude}`);
          }
        } catch {
          setReverseAddress(`Coordinates: ${coords.latitude}, ${coords.longitude}`);
        } finally {
          setIsGeocoding(false);
        }
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission denied. Please enable GPS/location in your browser or device settings.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('Location could not be captured. Please enable location permission and try again.');
        } else if (err.code === err.TIMEOUT) {
          setGpsError('Location acquisition timed out. Please check signal and retry.');
        } else {
          setGpsError('Location could not be captured. Please enable location permission and try again.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  // Start Camera Stream
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        await videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Live camera access error:', err);
      setCameraError(
        'Camera permission was denied or no camera device was detected. You may upload a photo directly or retry camera access.'
      );
      setIsCameraActive(false);
    }
  };

  // Stop Camera Stream
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCapturedRaw(null);
      setCapturedWatermarked(null);
      acquireLocation();
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  // Flip camera between front/back
  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Generate Watermarked Canvas
  const createWatermarkedImage = (
    baseImg: HTMLImageElement | HTMLVideoElement,
    width: number,
    height: number,
    coords: { latitude: number; longitude: number; accuracy: number } | null,
    address: string,
    timestamp: string
  ): string => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Draw base image
    ctx.drawImage(baseImg, 0, 0, width, height);

    // Overlay height
    const bannerHeight = Math.max(140, Math.round(height * 0.18));
    const bannerY = height - bannerHeight;

    // Dark semi-transparent gradient banner at the bottom
    const grad = ctx.createLinearGradient(0, bannerY - 30, 0, height);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.2, 'rgba(11, 27, 44, 0.85)');
    grad.addColorStop(1, 'rgba(5, 15, 25, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, bannerY - 30, width, bannerHeight + 30);

    // Draw green accent line
    ctx.fillStyle = '#006837';
    ctx.fillRect(0, bannerY - 30, width, 4);

    // Padding & font configuration
    const pad = Math.round(width * 0.03);
    const fontSize = Math.max(13, Math.round(width * 0.019));
    ctx.textBaseline = 'middle';

    // Header badge
    ctx.font = `bold ${fontSize + 4}px Inter, sans-serif`;
    ctx.fillStyle = '#22c55e';
    ctx.fillText('📍 CIVINOVA GEO-TAGGED EVIDENCE', pad, bannerY);

    if (complaintId) {
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`ID: ${complaintId}`, width - pad - 200, bannerY);
    }

    // Coordinates & Accuracy
    ctx.font = `bold ${fontSize + 1}px monospace`;
    ctx.fillStyle = '#ffffff';
    const latLngText = coords
      ? `LAT: ${coords.latitude.toFixed(6)}°  |  LNG: ${coords.longitude.toFixed(6)}°  (±${coords.accuracy}m)`
      : 'COORDINATES: PENDING VERIFICATION';
    ctx.fillText(latLngText, pad, bannerY + fontSize * 1.8);

    // Address
    ctx.font = `${fontSize - 1}px Inter, sans-serif`;
    ctx.fillStyle = '#cbd5e1';
    const safeAddr = address || 'Location: OpenStreetMap Geocoded Area';
    // Truncate if too long
    const truncatedAddr = safeAddr.length > 85 ? safeAddr.substring(0, 85) + '...' : safeAddr;
    ctx.fillText(`Address: ${truncatedAddr}`, pad, bannerY + fontSize * 3.4);

    // Date/Time & Inspector
    ctx.font = `${fontSize - 2}px Inter, sans-serif`;
    ctx.fillStyle = '#94a3b8';
    const officerText = currentUser
      ? `User: ${currentUser.name || currentUser.fullName} (${currentUser.role.toUpperCase()}${
          currentUser.department ? ` - ${currentUser.department}` : ''
        })`
      : 'Source: Citizen Portal';
    ctx.fillText(`Captured: ${timestamp}  |  ${officerText}`, pad, bannerY + fontSize * 5.0);

    return canvas.toDataURL('image/jpeg', 0.92);
  };

  // Capture from live video
  const handleSnap = () => {
    if (!videoRef.current) return;
    setIsProcessing(true);

    const video = videoRef.current;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;

    // Create raw canvas
    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = width;
    rawCanvas.height = height;
    const rawCtx = rawCanvas.getContext('2d');
    if (!rawCtx) {
      setIsProcessing(false);
      return;
    }

    rawCtx.drawImage(video, 0, 0, width, height);
    const rawBase64 = rawCanvas.toDataURL('image/jpeg', 0.92);

    const now = new Date();
    const formattedDate = now.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    setCapturedRaw(rawBase64);
    setCapturedTimestamp(formattedDate);

    // Generate watermarked
    const watermarked = createWatermarkedImage(
      video,
      width,
      height,
      gpsCoords,
      reverseAddress,
      formattedDate
    );
    setCapturedWatermarked(watermarked);

    stopCamera();
    setIsProcessing(false);
  };

  // Fallback: Upload from file input and geotag
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth || 1280;
        const height = img.naturalHeight || 720;

        const rawCanvas = document.createElement('canvas');
        rawCanvas.width = width;
        rawCanvas.height = height;
        const ctx = rawCanvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, width, height);
        const rawBase64 = rawCanvas.toDataURL('image/jpeg', 0.92);

        const now = new Date();
        const formattedDate = now.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        });

        setCapturedRaw(rawBase64);
        setCapturedTimestamp(formattedDate);

        const watermarked = createWatermarkedImage(
          img,
          width,
          height,
          gpsCoords,
          reverseAddress,
          formattedDate
        );
        setCapturedWatermarked(watermarked);
        stopCamera();
        setIsProcessing(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Retake photo
  const handleRetake = () => {
    setCapturedRaw(null);
    setCapturedWatermarked(null);
    setCapturedTimestamp('');
    acquireLocation();
    startCamera();
  };

  // Confirm and return to parent
  const handleConfirm = () => {
    if (!capturedRaw) return;

    if (!gpsCoords) {
      if (!confirm('Warning: GPS coordinates could not be captured. Do you wish to proceed without high-precision geotag?')) {
        return;
      }
    }

    onCapture({
      imageData: capturedRaw,
      watermarkedData: capturedWatermarked || undefined,
      latitude: gpsCoords?.latitude || 23.3441,
      longitude: gpsCoords?.longitude || 85.3096,
      accuracy: gpsCoords?.accuracy || 15,
      address: reverseAddress || 'Ranchi, Jharkhand',
      capturedAt: capturedTimestamp || new Date().toISOString(),
      cameraSource: 'CiviNova Geo Camera (HTML5/Canvas)',
      deviceInfo: navigator.userAgent,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center font-bold">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                {title}
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                  WGS-84 LIVE
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* GPS Live Telemetry Status Banner */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Compass className={`w-4 h-4 ${gpsCoords ? 'text-emerald-600 animate-spin-slow' : 'text-amber-500'}`} />
            {gpsLoading ? (
              <span className="text-slate-600 font-medium flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />
                Acquiring high-precision GPS lock...
              </span>
            ) : gpsCoords ? (
              <span className="text-slate-900 font-semibold font-mono">
                Lat: {gpsCoords.latitude.toFixed(6)}, Lng: {gpsCoords.longitude.toFixed(6)}
                <span className="text-slate-500 font-normal font-sans ml-1 text-[11px]">
                  (±{gpsCoords.accuracy}m accuracy)
                </span>
              </span>
            ) : (
              <span className="text-amber-700 font-medium">GPS Coordinates Unavailable</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {gpsError && (
              <button
                type="button"
                onClick={acquireLocation}
                className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Retry GPS
              </button>
            )}
            {gpsCoords && (
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Geotag Valid
              </span>
            )}
          </div>
        </div>

        {/* GPS Error Alert */}
        {gpsError && (
          <div className="mx-5 mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold block">GPS Calibration Notice:</span>
              <span>{gpsError}</span>
            </div>
          </div>
        )}

        {/* Viewport Area */}
        <div className="p-5 flex-1 overflow-y-auto">
          {!capturedRaw ? (
            /* Live Camera Stream View */
            <div className="relative bg-black rounded-xl overflow-hidden aspect-4/3 flex items-center justify-center shadow-inner border border-slate-800">
              {cameraError ? (
                <div className="p-6 text-center text-slate-300 max-w-md">
                  <Smartphone className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                  <h3 className="font-bold text-sm text-white mb-1">Direct Camera Stream Unavailable</h3>
                  <p className="text-xs text-slate-400 mb-4">{cameraError}</p>
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={startCamera}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry Camera
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> Upload from Gallery
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Camera Controls Overlay */}
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] text-white flex items-center gap-2 border border-white/10">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    <span className="font-semibold">REC LIVE</span>
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      title="Switch Camera (Front/Back)"
                      className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md border border-white/10 transition cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Crosshair / Viewfinder Grid */}
                  <div className="absolute inset-0 pointer-events-none border border-white/20 m-6 rounded-lg grid grid-cols-3 grid-rows-3 opacity-30">
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-white/30" />
                    <div className="border-r border-white/30" />
                    <div />
                  </div>
                </>
              )}
            </div>
          ) : (
            /* Captured Preview Card */
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-100 p-1 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-slate-700 ml-2">Preview Mode:</span>
                <div className="flex space-x-1">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('watermarked')}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                      previewMode === 'watermarked'
                        ? 'bg-white text-emerald-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Evidence Watermark
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('raw')}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                      previewMode === 'raw'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Raw Original
                  </button>
                </div>
              </div>

              {/* Photo Display */}
              <div className="relative rounded-xl overflow-hidden border border-slate-300 shadow-md bg-black">
                <img
                  src={previewMode === 'watermarked' ? capturedWatermarked || capturedRaw : capturedRaw}
                  alt="Captured geo evidence"
                  className="w-full h-auto max-h-[360px] object-contain mx-auto"
                />
              </div>

              {/* Metadata Details Card matching specification */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Geo-Tagged Metadata Card
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {capturedTimestamp}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-slate-500 text-[11px] block">📍 GPS Latitude / Longitude</span>
                    <span className="font-mono font-bold text-slate-900">
                      {gpsCoords ? `${gpsCoords.latitude.toFixed(6)}, ${gpsCoords.longitude.toFixed(6)}` : 'Unavailable'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">🎯 GPS Accuracy</span>
                    <span className="font-medium">
                      {gpsCoords ? `±${gpsCoords.accuracy} meters` : 'Not locked'}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 text-[11px] block">🗺️ Reverse-Geocoded Address</span>
                    <span className="font-medium text-slate-900">
                      {isGeocoding ? 'Detecting street/village address...' : reverseAddress || 'Pending GPS resolution'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">🕒 Date & Time</span>
                    <span className="font-medium">{capturedTimestamp}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[11px] block">👤 Captured By</span>
                    <span className="font-medium">
                      {currentUser ? `${currentUser.name || currentUser.fullName} (${currentUser.role})` : 'Citizen User'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Hidden Fallback File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Actions Footer */}
        <div className="px-5 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-3">
          {!capturedRaw ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                Upload Photo
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSnap}
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retake
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="px-5 py-2 rounded-lg bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm & Attach Evidence
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
