import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Upload,
  VideoOff,
} from 'lucide-react';
import type { OcrExtractionResult } from '../types.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

export const CameraSolverPage: React.FC = () => {
  const { sendToAISolver, notify } = useWorkspace();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/png');
  const [extracting, setExtracting] = useState(false);
  const [extraction, setExtraction] = useState<OcrExtractionResult | null>(null);

  // Editable confirmed fields (mandatory review before solving)
  const [editedText, setEditedText] = useState('');
  const [editedLatex, setEditedLatex] = useState('');
  const [userConfirmed, setUserConfirmed] = useState(false);

  // Webcam state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Upload an image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera permission denied or unavailable (${err.message}). You can upload a photo below.`
          : 'Camera permission unavailable. Upload a photo instead.'
      );
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setImagePreview(dataUrl);
    setMimeType('image/jpeg');
    setExtraction(null);
    setUserConfirmed(false);
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      notify('Please upload a PNG, JPEG, or WebP image.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify('Image must be under 10 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        stopCamera();
        setImagePreview(reader.result);
        setMimeType(file.type);
        setExtraction(null);
        setUserConfirmed(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExtract = async () => {
    if (!imagePreview || extracting) return;
    setExtracting(true);
    setUserConfirmed(false);
    try {
      const res = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Data: imagePreview, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image OCR failed.');
      const ext = data.extraction as OcrExtractionResult;
      setExtraction(ext);
      setEditedText(ext.extractedText || '');
      setEditedLatex(ext.extractedLatex || '');
      notify('Math extracted — please review and confirm before solving.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'OCR extraction failed', 'error');
    } finally {
      setExtracting(false);
    }
  };

  const handleConfirmAndSolve = () => {
    const finalPrompt = editedText.trim() || editedLatex.trim();
    if (!finalPrompt) {
      notify('Please enter or edit the extracted question before solving.', 'error');
      return;
    }
    const combined =
      editedLatex.trim() && editedText.trim() && editedLatex.trim() !== editedText.trim()
        ? `${editedText.trim()}\nExpression (LaTeX): ${editedLatex.trim()}`
        : finalPrompt;
    sendToAISolver(combined);
  };

  const resetAll = () => {
    stopCamera();
    setImagePreview(null);
    setExtraction(null);
    setEditedText('');
    setEditedLatex('');
    setUserConfirmed(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
            Camera &amp; Image Question Solver
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Capture or upload printed, handwritten, or textbook equations. Review and verify the extracted expression before solving.
          </p>
        </div>
        {(imagePreview || extraction) && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500/60 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Capture / Upload Zone */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">1. Capture or Upload Photo</h2>
            <div className="flex items-center gap-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Use Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  <VideoOff className="w-3.5 h-3.5" />
                  Stop Camera
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>
          </div>

          {cameraError && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-200">
              {cameraError}
            </div>
          )}

          {cameraActive ? (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-black border border-[#242D40] aspect-video">
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              </div>
              <button
                type="button"
                onClick={captureFromCamera}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <Camera className="w-4 h-4" />
                Capture Frame
              </button>
            </div>
          ) : imagePreview ? (
            <div className="space-y-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#090B10] max-h-80 flex items-center justify-center">
                <img src={imagePreview} alt="Uploaded math problem" className="max-h-80 w-auto object-contain" />
              </div>
              <button
                type="button"
                onClick={handleExtract}
                disabled={extracting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                {extracting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Extracting Math &amp; LaTeX...
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4" />
                    Extract Mathematical Expression
                  </>
                )}
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileChange(e.dataTransfer.files?.[0] ?? null);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              className="rounded-xl border-2 border-dashed border-slate-300 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] hover:border-indigo-500/60 p-10 text-center cursor-pointer transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                Drop an equation photo here, or click to browse
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Supports PNG, JPEG, WebP (max 10 MB) · Printed textbooks, handwritten notes, whiteboards, matrices, graphs
              </p>
            </div>
          )}
        </div>

        {/* Right: Mandatory Review & Confirmation Step */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              2. Review &amp; Confirm Extracted Math
            </h2>
            {extraction && (
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${
                  extraction.confidence === 'high'
                    ? 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : extraction.confidence === 'medium'
                    ? 'border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                    : 'border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                }`}
              >
                OCR Confidence: {extraction.confidence}
              </span>
            )}
          </div>

          {!extraction ? (
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-8 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                After extracting an image, CALCIFY AI will display the recognized text, LaTeX preview, and any ambiguous symbols here for your approval before computing a solution.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {extraction.uncertainSegments.length > 0 && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Please verify uncertain symbols:
                  </div>
                  <ul className="list-disc list-inside space-y-0.5">
                    {extraction.uncertainSegments.map((seg, idx) => (
                      <li key={idx}>{seg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {extraction.detectedElements.length > 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Detected elements: <span className="text-slate-800 dark:text-slate-200">{extraction.detectedElements.join(', ')}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Extracted Problem Text (editable)
                </label>
                <textarea
                  rows={3}
                  value={editedText}
                  onChange={(e) => {
                    setEditedText(e.target.value);
                    setUserConfirmed(false);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Extracted LaTeX Notation (editable)
                </label>
                <input
                  value={editedLatex}
                  onChange={(e) => {
                    setEditedLatex(e.target.value);
                    setUserConfirmed(false);
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {editedLatex.trim() && (
                <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#090B10] px-4 py-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Rendered KaTeX Preview</div>
                  <div className="text-slate-950 dark:text-white">
                    <MathTex tex={editedLatex} block />
                  </div>
                </div>
              )}

              {extraction.notes && (
                <p className="text-xs text-slate-500 dark:text-slate-400">OCR Note: {extraction.notes}</p>
              )}

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userConfirmed}
                  onChange={(e) => setUserConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  I have reviewed the extracted equation and confirmed there are no OCR symbol errors.
                </span>
              </label>

              <button
                type="button"
                disabled={!userConfirmed || (!editedText.trim() && !editedLatex.trim())}
                onClick={handleConfirmAndSolve}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 px-4 py-2.5 text-sm font-medium text-white transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm &amp; Solve Step-by-Step
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
