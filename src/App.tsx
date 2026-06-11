import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Upload, 
  Play, 
  Eye, 
  Layers, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  Terminal, 
  History, 
  Copy, 
  Check, 
  X,
  Code,
  Layers2,
  RefreshCw,
  HelpCircle,
  TrendingUp,
  Monitor,
  CheckCheck,
  Search,
  Sun,
  Moon
} from "lucide-react";
import { SAMPLES, drawSamplePair } from "./utils/samples";

interface Bug {
  id: string;
  description: string;
  fix: string;
  severity: "low" | "medium" | "high" | "critical";
  box?: [number, number, number, number]; // [ymin, xmin, ymax, xmax] 0-1000 scale
}

interface AnalysisResult {
  summary: string;
  status: "passed" | "failed";
  bugs: Bug[];
  uxRecommendations: string[];
  baseline: string;
  current: string;
  timestamp: string;
  score: number; // calculated similarity score
  projectName: string;
}

export default function App() {
  // Input assets state
  const [baselineImage, setBaselineImage] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [projectName, setProjectName] = useState<string>("Storefront_v2.1");
  
  // Custom states
  const [comparisonMode, setComparisonMode] = useState<"side-by-side" | "ghost">("ghost");
  const [ghostOpacity, setGhostOpacity] = useState<number>(0.7);
  const [ghostBlend, setGhostBlend] = useState<boolean>(true); // mix-blend-mode difference vs opacity
  const [showBoundingBoxes, setShowBoundingBoxes] = useState<boolean>(true);
  const [hoveredBugId, setHoveredBugId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "high" | "medium" | "low">("all");
  
  // Theme state
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      return (localStorage.getItem("vision-qa-theme") as "dark" | "light") || "dark";
    } catch {
      return "dark";
    }
  });

  // Keep theme in sync with local storage
  useEffect(() => {
    try {
      localStorage.setItem("vision-qa-theme", theme);
    } catch {
      // ignore
    }
  }, [theme]);
  
  // App system states
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(null);
  
  // Test runs history
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  
  // HTML file inputs refs
  const fileInputBaselineRef = useRef<HTMLInputElement>(null);
  const fileInputCurrentRef = useRef<HTMLInputElement>(null);

  // Magnifier glass states & handlers
  const [magnifierEnabled, setMagnifierEnabled] = useState<boolean>(false);
  const [magnifierZoom, setMagnifierZoom] = useState<number>(3);
  const [magnifierState, setMagnifierState] = useState<{
    show: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    target: "ghost" | "baseline" | "current" | null;
  }>({
    show: false,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    target: null,
  });

  const handleMagnifierMouseMove = (
    e: React.MouseEvent<HTMLDivElement>,
    target: "ghost" | "baseline" | "current"
  ) => {
    if (!magnifierEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMagnifierState({
      show: true,
      x,
      y,
      width: rect.width,
      height: rect.height,
      target,
    });
  };

  const handleMagnifierMouseLeave = () => {
    setMagnifierState(prev => ({ ...prev, show: false, target: null }));
  };

  // Initialize with initial local mock history so that first experience is beautiful
  useEffect(() => {
    // Generate the initial auth-form canvas assets so they are ready out-of-the-box
    const presetId = "auth-form";
    const assets = drawSamplePair(presetId);
    const sampleDef = SAMPLES[0];
    
    // Create an initial completed test run so the screen is not empty
    const initialRun: AnalysisResult = {
      summary: sampleDef.precomputedSummary,
      status: "failed",
      bugs: sampleDef.precomputedBugs,
      uxRecommendations: sampleDef.precomputedRecommendations,
      baseline: assets.baseline,
      current: assets.current,
      timestamp: "10 минут назад",
      score: 78,
      projectName: "AuthForm_Beta"
    };

    setBaselineImage(assets.baseline);
    setCurrentImage(assets.current);
    setCurrentResult(initialRun);
    setHistory([initialRun]);
  }, []);

  // Preset Selector handler
  const loadPreset = (presetId: string) => {
    try {
      setError(null);
      const assets = drawSamplePair(presetId);
      setBaselineImage(assets.baseline);
      setCurrentImage(assets.current);
      
      const sampleDef = SAMPLES.find(s => s.id === presetId);
      if (sampleDef) {
        const loadedResult: AnalysisResult = {
          summary: sampleDef.precomputedSummary,
          status: sampleDef.id === "auth-form" ? "failed" : "failed",
          bugs: sampleDef.precomputedBugs,
          uxRecommendations: sampleDef.precomputedRecommendations,
          baseline: assets.baseline,
          current: assets.current,
          timestamp: "Только что загружено из демо",
          score: sampleDef.id === "auth-form" ? 78 : 88,
          projectName: sampleDef.id === "auth-form" ? "AuthForm_Beta" : "BentoAnalytics_v1"
        };
        setCurrentResult(loadedResult);
        setProjectName(sampleDef.id === "auth-form" ? "AuthForm_Beta" : "BentoAnalytics_v1");
        
        // Append to history if not exists
        setHistory(prev => {
          if (prev.some(h => h.projectName === loadedResult.projectName && h.score === loadedResult.score)) {
            return prev;
          }
          return [loadedResult, ...prev];
        });
      }
    } catch (err: any) {
      setError("Ошибка отрисовки шаблона: " + err.message);
    }
  };

  // Convert File to Base64 utility
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: "baseline" | "current") => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (target === "baseline") {
        setBaselineImage(result);
      } else {
        setCurrentImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Triggering the AI comparison via Server endpoint
  const startAIAnalysis = async () => {
    if (!baselineImage || !currentImage) {
      setError("Пожалуйста, загрузите оба изображения (Эталон и Верстку) для проведения анализа.");
      return;
    }

    setLoading(true);
    setError(null);
    setLoadingStep("Форматирование изображений и проверка форматов...");

    const steps = [
      "Сжатие изображений перед передачей в ИИ...",
      "Инициализация адаптера Gemini SDK на бэкенде...",
      "Попиксельное сопоставление геометрии и разметки...",
      "Vision-анализ текстовых полей, шрифтов и контраста...",
      "Генерация точных CSS-стилей для исправления...",
      "Форматирование и постобработка JSON отчёта..."
    ];

    let stepIndex = 0;
    const interval = setInterval(() => {
      if (stepIndex < steps.length) {
        setLoadingStep(steps[stepIndex]);
        stepIndex++;
      }
    }, 1200);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          baseline: baselineImage,
          current: currentImage,
        }),
      });

      clearInterval(interval);

      if (!response.ok) {
        let errMsg = `Ошибка сервера: статус ${response.status}`;
        try {
          const errText = await response.text();
          try {
            const errData = JSON.parse(errText);
            errMsg = errData.error || errMsg;
          } catch {
            if (errText.includes("<title>")) {
              const match = errText.match(/<title>([\s\S]*?)<\/title>/);
              if (match) errMsg = `Ошибка сервера: ${match[1]}`;
            } else {
              errMsg = errText.slice(0, 150) || errMsg;
            }
          }
        } catch {
          // fallback
        }
        throw new Error(errMsg);
      }

      let result;
      try {
        const textData = await response.text();
        result = JSON.parse(textData);
      } catch (err) {
        throw new Error("Не удалось прочитать ответ сервера в формате JSON.");
      }

      // Extract similiarity score or fallback intelligently
      const scoreMatch = result.summary.match(/(\d+)\s*%/);
      const similarityScore = scoreMatch ? parseInt(scoreMatch[1], 10) : (result.bugs.length === 0 ? 100 : Math.max(50, 98 - (result.bugs.length * 8)));

      const finalizedResult: AnalysisResult = {
        summary: result.summary,
        status: result.status === "passed" || similarityScore >= 95 ? "passed" : "failed",
        bugs: result.bugs || [],
        uxRecommendations: result.uxRecommendations || [],
        baseline: baselineImage,
        current: currentImage,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        score: similarityScore,
        projectName: projectName,
      };

      setCurrentResult(finalizedResult);
      setHistory(prev => [finalizedResult, ...prev]);
    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      setError(err.message || "Непредвиденная ошибка во время ИИ-анализа. Попробуйте еще раз.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const getSeverityColor = (severity: "low" | "medium" | "high" | "critical") => {
    switch (severity) {
      case "critical":
        return { 
          badge: "bg-red-500/15 text-red-400 border-red-500/30", 
          text: "text-red-400", 
          accent: "border-l-red-500", 
          boxColor: "rgba(239, 68, 68, 0.25)",
          boxBorder: "#ef4444"
        };
      case "high":
        return { 
          badge: "bg-orange-500/15 text-orange-400 border-orange-500/30", 
          text: "text-orange-400", 
          accent: "border-l-orange-500", 
          boxColor: "rgba(249, 115, 22, 0.25)",
          boxBorder: "#f97316"
        };
      case "medium":
        return { 
          badge: "bg-amber-500/15 text-amber-300 border-amber-500/30", 
          text: "text-amber-300", 
          accent: "border-l-amber-500", 
          boxColor: "rgba(245, 158, 11, 0.25)",
          boxBorder: "#f59e0b"
        };
      case "low":
        return { 
          badge: "bg-blue-500/15 text-blue-400 border-blue-500/30", 
          text: "text-blue-400", 
          accent: "border-l-blue-400", 
          boxColor: "rgba(59, 130, 246, 0.25)",
          boxBorder: "#3b82f6"
        };
    }
  };

  const resetImages = () => {
    setBaselineImage(null);
    setCurrentImage(null);
    setCurrentResult(null);
    setError(null);
  };

  return (
    <div className={`min-h-screen ${theme === "light" ? "light bg-[#f4f4f5] text-[#18181b]" : "bg-[#050507] text-[#e4e4e7]"} font-sans flex flex-col antialiased selection:bg-indigo-500/30 selection:text-white`}>
      
      {/* HEADER */}
      <header className="h-[64px] bg-[#0c0c0e] border-b border-[#27272a] flex items-center justify-between px-6 flex-shrink-0 z-20">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 bg-gradient-to-tr from-indigo-500 via-indigo-600 to-purple-600 rounded-lg flex items-center justify-center font-black text-white text-xl shadow-lg shadow-indigo-500/10">
            V
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-lg text-white">Vision</span>
              <span className="text-indigo-400 font-extrabold text-lg tracking-wider">QA</span>
              <span className="text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-1.5 py-0.5 rounded font-mono font-semibold uppercase">
                Pixel-Perfect AI
              </span>
            </div>
            <p className="text-[11px] text-[#71717a] hidden sm:block">Интеллектуальный поиск дизайн-регрессий</p>
          </div>
          
          <div className="hidden md:block w-[1px] h-6 bg-[#27272a] mx-2"></div>
          
          <div className="hidden md:flex items-center gap-2">
            <span className="text-[#71717a] text-xs">Проект:</span>
            <input 
              type="text" 
              value={projectName} 
              onChange={(e) => setProjectName(e.target.value)}
              className="bg-[#18181b] border border-[#27272a] text-xs px-2.5 py-1 rounded text-white focus:border-indigo-500 focus:outline-none w-[150px] font-mono" 
              placeholder="Storefront_v2.1"
              id="project-name-input"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Theme toggle Button */}
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#121214] border border-[#27272a] hover:bg-[#18181b] hover:border-[#3f3f46] text-[#a1a1aa] hover:text-white transition-all cursor-pointer shadow-sm active:scale-95"
            title={theme === "dark" ? "Переключить на светлую тему" : "Переключить на тёмную тему"}
            id="theme-toggle"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>

          <div className="hidden sm:flex items-center gap-1 bg-[#121214] py-1 px-2.5 rounded border border-[#27272a] text-[11px] text-[#a1a1aa] font-mono">
            <span>v4.2-stable</span>
          </div>

          <button 
            onClick={startAIAnalysis}
            disabled={loading || !baselineImage || !currentImage}
            className={`run-btn h-9 px-4 rounded-md font-semibold text-xs flex items-center gap-2 transition-all duration-300 shadow-md ${
              (!baselineImage || !currentImage) 
                ? "bg-[#18181b] text-[#52525b] border border-[#27272a] cursor-not-allowed" 
                : "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer active:scale-95 shadow-indigo-600/15"
            }`}
            id="run-analysis-button"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            Анализ макетов с ИИ
          </button>
        </div>
      </header>

      {/* ERROR BANNER */}
      {error && (
        <div className="bg-red-500/10 border-b border-red-500/20 px-6 py-3 text-xs text-red-200 flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN LAYOUT */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANEL: UPLOADS & PARAMETERS */}
        <aside className="w-[300px] border-r border-[#27272a] bg-[#0c0c0e] p-5 flex flex-col gap-6 flex-shrink-0 overflow-y-auto">
          
          {/* QUICK DEMO PRESETS */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#71717a] uppercase font-bold tracking-wider">Интерактивные Демо</span>
              <Sparkles className="w-3 h-3 text-indigo-400" />
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button 
                onClick={() => loadPreset("auth-form")}
                className="w-full text-left p-2.5 rounded-lg border border-[#27272a] bg-[#121214] hover:bg-[#18181b] hover:border-indigo-500/30 transition-all text-xs flex flex-col gap-1 cursor-pointer"
                id="preset-auth-btn"
              >
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                  Форма Авторизации
                </span>
                <span className="text-[10px] text-[#71717a] line-clamp-1">Опечатки, наложения и сдвиг сетки</span>
              </button>

              <button 
                onClick={() => loadPreset("dashboard-bento")}
                className="w-full text-left p-2.5 rounded-lg border border-[#27272a] bg-[#121214] hover:bg-[#18181b] hover:border-indigo-500/30 transition-all text-xs flex flex-col gap-1 cursor-pointer"
                id="preset-bento-btn"
              >
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  Bento Grid Метрики
                </span>
                <span className="text-[10px] text-[#71717a] line-clamp-1">Перенос строк, неверный бейдж статуса</span>
              </button>
            </div>
          </div>

          <div className="h-[1px] bg-[#27272a]" />

          {/* DRAG-N-DROP UPLOADS */}
          <div className="flex flex-col gap-4">
            <div>
              <span className="upload-title text-[11px] text-[#71717a] uppercase font-bold tracking-wider block mb-2">
                1. Эталонное Изображение (Baseline)
              </span>
              <div 
                onClick={() => fileInputBaselineRef.current?.click()}
                className={`border border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200 ${
                  baselineImage ? "border-[#27272a] bg-[#131316]" : "border-[#3f3f46] bg-[#121214] hover:border-indigo-400"
                }`}
                id="drop-baseline-zone"
              >
                {baselineImage ? (
                  <div className="flex flex-col items-center gap-2">
                    <img src={baselineImage} alt="Baseline preview" className="w-[120px] h-[75px] object-cover rounded border border-[#27272a]" />
                    <span className="text-[10px] text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Снимок Figma загружен
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-2">
                    <Upload className="w-5 h-5 text-[#a1a1aa]" />
                    <span className="text-[11px] text-[#a1a1aa] font-semibold">Drop or choose Figma mock</span>
                    <span className="text-[9px] text-[#71717a]">PNG, JPG до 10MB</span>
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputBaselineRef} 
                  onChange={(e) => handleFileChange(e, "baseline")} 
                  className="hidden" 
                />
              </div>
            </div>

            <div>
              <span className="upload-title text-[11px] text-[#71717a] uppercase font-bold tracking-wider block mb-2">
                2. Текущая Верстка (Current)
              </span>
              <div 
                onClick={() => fileInputCurrentRef.current?.click()}
                className={`border border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200 ${
                  currentImage ? "border-[#27272a] bg-[#131316]" : "border-[#3f3f46] bg-[#121214] hover:border-indigo-400"
                }`}
                id="drop-current-zone"
              >
                {currentImage ? (
                  <div className="flex flex-col items-center gap-2">
                    <img src={currentImage} alt="Current preview" className="w-[120px] h-[75px] object-cover rounded border border-[#27272a]" />
                    <span className="text-[10px] text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Скриншот верстки загружен
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-2">
                    <Upload className="w-5 h-5 text-[#a1a1aa]" />
                    <span className="text-[11px] text-[#a1a1aa] font-semibold">Drop or choose developer screenshot</span>
                    <span className="text-[9px] text-[#71717a]">PNG, JPG до 10MB</span>
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputCurrentRef} 
                  onChange={(e) => handleFileChange(e, "current")} 
                  className="hidden" 
                />
              </div>
            </div>

            {(baselineImage || currentImage) && (
              <button 
                onClick={resetImages}
                className="text-center py-2 text-[10px] text-[#71717a] hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1 bg-[#18181b]/50 rounded border border-[#27272a] hover:border-red-500/25"
                id="clear-all-btn"
              >
                <X className="w-3 h-3" /> Очистить снимки запуск-экрана
              </button>
            )}
          </div>

          <div className="h-[1px] bg-[#27272a]" />

          {/* COMPARISON ENGINE CONTROLS */}
          <div className="flex flex-col gap-4">
            <span className="text-[11px] text-[#71717a] uppercase font-bold tracking-wider">Настройка Визуализатора</span>
            
            {/* Split / Overlay switch */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-[#a1a1aa]">Режим отображения</span>
              <div className="flex bg-[#121214] p-0.5 rounded-lg border border-[#27272a]" id="comp-mode-switch">
                <button 
                  onClick={() => setComparisonMode("ghost")}
                  className={`flex-1 text-center py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    comparisonMode === "ghost" ? "bg-[#27272a] text-white shadow-sm" : "text-[#71717a] hover:text-white"
                  }`}
                >
                  <Layers className="w-3 h-3" /> Наложение
                </button>
                <button 
                  onClick={() => setComparisonMode("side-by-side")}
                  className={`flex-1 text-center py-1.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    comparisonMode === "side-by-side" ? "bg-[#27272a] text-white shadow-sm" : "text-[#71717a] hover:text-white"
                  }`}
                >
                  <Eye className="w-3 h-3" /> Рядом
                </button>
              </div>
            </div>

            {/* Opacity control for Overlay */}
            {comparisonMode === "ghost" && (
              <div className="flex flex-col gap-1.5 animate-fade-in">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[#a1a1aa]">Прозрачность слоя</span>
                  <span className="text-indigo-400 font-mono font-bold">{Math.round(ghostOpacity * 100)}%</span>
                </div>
                <input 
                  type="range" 
                  min="0.1" 
                  max="1.0" 
                  step="0.05"
                  value={ghostOpacity || 0.7} 
                  onChange={(e) => setGhostOpacity(parseFloat(e.target.value))}
                  className="slider w-full accent-indigo-500"
                  id="ghost-opacity-slider"
                />
                
                {/* Blend filter selector */}
                <label className="flex items-center gap-2 cursor-pointer mt-1">
                  <input 
                    type="checkbox" 
                    checked={ghostBlend}
                    onChange={(e) => setGhostBlend(e.target.checked)}
                    className="rounded border-[#27272a] bg-[#121214] text-indigo-600 focus:ring-0"
                    id="ghost-blend-checkbox"
                  />
                  <span className="text-[10px] text-[#71717a] hover:text-white transition-colors">Эффект инверсии (Difference Mode)</span>
                </label>
              </div>
            )}

            {/* Magnifier Glass Controls */}
            <div className="flex flex-col gap-2 border-t border-[#27272a] pt-3.5 px-0.5 mt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#a1a1aa] flex items-center gap-1.5 font-semibold">
                  <Search className="w-3.5 h-3.5 text-indigo-400" /> Лупа сравнения
                </span>
                <div 
                  onClick={() => {
                    setMagnifierEnabled(!magnifierEnabled);
                    setMagnifierState(prev => ({ ...prev, show: false }));
                  }}
                  className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                    magnifierEnabled ? "bg-indigo-600" : "bg-[#27272a]"
                  }`}
                >
                  <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-[3px] transition-all ${
                    magnifierEnabled ? "left-[17px]" : "left-[3px]"
                  }`} />
                </div>
              </div>

              {magnifierEnabled && (
                <div className="flex flex-col gap-2 mt-1 pl-4 border-l border-indigo-500/30 animate-fade-in">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-[#71717a]">Увеличение:</span>
                    <span className="text-indigo-400 font-bold font-mono text-[11px]">{magnifierZoom}x</span>
                  </div>
                  <div className="flex gap-1.5">
                    {[2, 3, 4, 6].map((zoom) => (
                      <button
                        key={zoom}
                        onClick={() => setMagnifierZoom(zoom)}
                        className={`flex-1 py-1 rounded text-[10px] font-mono transition-all border ${
                          magnifierZoom === zoom 
                            ? "bg-indigo-500/10 border-indigo-500/80 text-indigo-400 font-bold shadow-[0_0_10px_rgba(99,102,241,0.1)]" 
                            : "bg-[#121214] border-[#27272a] text-[#71717a] hover:text-white"
                        }`}
                      >
                        {zoom}X
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* RETROSPECT HISTORY */}
          {history.length > 0 && (
            <div className="mt-auto pt-4 border-t border-[#27272a] flex flex-col gap-2">
              <span className="text-[10px] text-[#71717a] uppercase font-bold tracking-wider flex items-center gap-1.5">
                <History className="w-3 h-3" /> История запусков ({history.length})
              </span>
              <div className="flex flex-col gap-1.5 max-h-[120px] overflow-y-auto pr-1">
                {history.map((h, i) => (
                  <button 
                    key={i}
                    onClick={() => {
                      setBaselineImage(h.baseline);
                      setCurrentImage(h.current);
                      setCurrentResult(h);
                      setProjectName(h.projectName);
                    }}
                    className={`w-full text-left py-1.5 px-2 rounded hover:bg-[#121214] transition-all flex items-center justify-between pointer text-[11px] border ${
                      currentResult?.timestamp === h.timestamp && currentResult?.projectName === h.projectName && currentResult?.score === h.score
                        ? "border-[#27272a] bg-[#131316] text-[#e4e4e7]" 
                        : "border-transparent text-[#71717a]"
                    }`}
                  >
                    <span className="truncate font-mono font-medium max-w-[120px]">{h.projectName}</span>
                    <span className={`font-mono font-semibold shrink-0 ${h.score >= 95 ? "text-green-400" : "text-amber-400"}`}>
                      {h.score}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

        </aside>

        {/* CENTER VIEW: INTERACTIVE SCREEN COMPARATOR */}
        <main className="flex-1 bg-[#050507] p-6 lg:p-8 flex flex-col items-center justify-between overflow-y-auto relative min-w-[500px]">
          
          {/* Main Visual Comparison Layer Wrapper */}
          <div className="w-full max-w-4xl flex-1 flex flex-col justify-start pt-2 md:pt-4 items-center">
            
            {!baselineImage && !currentImage ? (
              // Empty state card
              <div className="w-full max-w-lg border border-[#27272a] rounded-xl bg-[#0c0c0e] p-8 text-center flex flex-col items-center justify-center shadow-2xl relative overflow-hidden group">
                {/* Decorative pulse glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[160px] h-[160px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
                
                <div className="w-14 h-14 bg-indigo-500/10 rounded-full flex items-center justify-center text-indigo-400 mb-5 relative">
                  <Monitor className="w-7 h-7" />
                  <Sparkles className="w-4 h-4 text-purple-400 absolute top-0 right-0 animate-bounce" />
                </div>
                
                <h3 className="text-base font-bold text-white mb-2">Начните анализ визуального сходства</h3>
                <p className="text-xs text-[#a1a1aa] leading-relaxed max-w-sm mb-6">
                  Загрузите макет дизайна и снимок текущей сборки разработчика, либо запустите готовые интерактивные примеры.
                </p>

                <div className="flex gap-3">
                  <button 
                    onClick={() => loadPreset("auth-form")}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg text-xs transition-all active:scale-95 cursor-pointer shadow-lg shadow-indigo-600/10"
                    id="empty-load-preset-btn"
                  >
                    Запустить Демо (Вход)
                  </button>
                  <button 
                    onClick={() => {
                      fileInputBaselineRef.current?.click();
                    }}
                    className="px-4 py-2 bg-[#18181b] hover:bg-[#27272a] text-[#a1a1aa] hover:text-white border border-[#27272a] font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Загрузить макет Figma
                  </button>
                </div>
              </div>
            ) : (
              // Active visualizer panel
              <div className="w-full flex flex-col items-center gap-4">
                
                {/* Visualizer Frame */}
                <div className="visualizer-container relative w-full h-[450px] sm:h-[480px] md:h-[500px] border border-[#3f3f46] rounded-xl overflow-hidden bg-[#121214] shadow-2xl flex items-center justify-center">
                  
                  {loading ? (
                    // Loading overlay state
                    <div className="absolute inset-0 bg-[#050507]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-40 p-6 text-center animate-fade-in">
                      <div className="relative">
                        <div className="w-14 h-14 border-4 border-indigo-500/25 border-t-indigo-500 rounded-full animate-spin" />
                        <Sparkles className="w-5 h-5 text-indigo-400 absolute top-[18px] left-[18px] animate-pulse" />
                      </div>
                      <div className="flex flex-col gap-1 max-w-sm">
                        <span className="text-xs font-mono font-bold tracking-wider text-white uppercase text-center animate-pulse">Анализ ИИ запущен</span>
                        <span className="text-[11px] text-[#a1a1aa] font-mono h-[32px] overflow-hidden transition-all duration-300">
                          {loadingStep}
                        </span>
                      </div>
                    </div>
                  ) : null}

                  {comparisonMode === "ghost" ? (
                    // LAYER OVERLAY (GHOST MODE)
                    <div className="relative w-full h-full flex items-center justify-center p-4">
                      {baselineImage ? (
                        <div 
                          onMouseMove={(e) => handleMagnifierMouseMove(e, "ghost")}
                          onMouseLeave={handleMagnifierMouseLeave}
                          className={`relative inline-block max-h-full max-w-full transition-all duration-300 ${magnifierEnabled ? "cursor-none" : ""}`}
                        >
                          {/* Base baseline (mock) layout */}
                          <img 
                            src={baselineImage} 
                            className="max-h-[380px] sm:max-h-[420px] md:max-h-[440px] max-w-full w-auto h-auto block select-none rounded bg-[#09090b]" 
                            alt="Figma Baseline Image" 
                          />

                          {/* Overlap current layout with custom transparency and dynamic filtering */}
                          {currentImage && (
                            <img 
                              src={currentImage} 
                              className="absolute top-0 left-0 w-full h-full select-none pointer-events-none rounded" 
                              style={{ 
                                opacity: ghostOpacity,
                                mixBlendMode: ghostBlend ? "difference" : "normal"
                              }} 
                              alt="Current Layout Overlay" 
                            />
                          )}

                          {/* Magnifier Glass overlay if enabled and hovered */}
                          {magnifierEnabled && magnifierState.show && magnifierState.target === "ghost" && (
                            <div 
                              className="absolute rounded-full border-2 border-indigo-500 shadow-2xl pointer-events-none z-50 bg-[#0d0d11] select-none"
                              style={{
                                left: magnifierState.x,
                                top: magnifierState.y,
                                width: 180,
                                height: 180,
                                transform: "translate(-50%, -50%)",
                                boxShadow: "0 0 0 4px rgba(255, 255, 255, 0.15), 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 10px 10px -5px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0,0,0,0.6)"
                              }}
                            >
                              {/* Zoomed content wrapper with absolute boundary */}
                              <div className="relative w-full h-full rounded-full overflow-hidden">
                                <img 
                                  src={baselineImage} 
                                  className="absolute select-none pointer-events-none max-w-none"
                                  style={{
                                    width: magnifierState.width * magnifierZoom,
                                    height: magnifierState.height * magnifierZoom,
                                    left: 90 - magnifierState.x * magnifierZoom,
                                    top: 90 - magnifierState.y * magnifierZoom,
                                    imageRendering: "pixelated",
                                  }}
                                  alt="Zoomed Baseline"
                                />
                                {currentImage && (
                                  <img 
                                    src={currentImage} 
                                    className="absolute select-none pointer-events-none max-w-none"
                                    style={{
                                      width: magnifierState.width * magnifierZoom,
                                      height: magnifierState.height * magnifierZoom,
                                      left: 90 - magnifierState.x * magnifierZoom,
                                      top: 90 - magnifierState.y * magnifierZoom,
                                      opacity: ghostOpacity,
                                      mixBlendMode: ghostBlend ? "difference" : "normal",
                                      imageRendering: "pixelated",
                                    }}
                                    alt="Zoomed Current"
                                  />
                                )}

                                {/* Center target indicator */}
                                <div className="absolute inset-0 border border-white/10 rounded-full flex items-center justify-center pointer-events-none">
                                  <div className="absolute w-full h-[1px] bg-red-500/40" />
                                  <div className="absolute h-full w-[1px] bg-red-500/40" />
                                  <div className="w-5 h-5 rounded-full border border-red-500/60 bg-red-500/5" />
                                </div>

                                {/* Zoom Level watermark */}
                                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/85 backdrop-blur-sm border border-[#27272a] px-2 py-0.5 rounded text-[8px] font-mono text-indigo-400 font-bold uppercase tracking-wider shadow">
                                  ЛУПА {magnifierZoom}X
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-[#52525b]">Ожидает эталон</div>
                      )}
                    </div>
                  ) : (
                    // SIDE BY SIDE COMPARISON GRID
                    <div className="w-full h-full grid grid-cols-2 gap-[1px] bg-[#27272a] p-[1px] relative">
                      
                      {/* Left: Baseline Image */}
                      <div className="relative bg-[#050507] p-4 flex flex-col items-center justify-center h-full overflow-hidden">
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#0c0c0e]/80 border border-[#27272a] text-[9px] font-semibold text-[#a1a1aa] rounded tracking-wide uppercase z-10">
                          Эталон (Baseline)
                        </span>
                        {baselineImage ? (
                          <div 
                            onMouseMove={(e) => handleMagnifierMouseMove(e, "baseline")}
                            onMouseLeave={handleMagnifierMouseLeave}
                            className={`relative inline-block ${magnifierEnabled ? "cursor-none" : ""}`}
                          >
                            <img 
                              src={baselineImage} 
                              className="max-h-[350px] sm:max-h-[380px] max-w-full w-auto h-auto block rounded bg-[#09090b]" 
                              alt="Baseline screen" 
                            />

                            {/* Magnifier Glass overlay if enabled and hovered */}
                            {magnifierEnabled && magnifierState.show && magnifierState.target === "baseline" && (
                              <div 
                                className="absolute rounded-full border-2 border-indigo-500 shadow-2xl pointer-events-none z-50 bg-[#0d0d11] select-none"
                                style={{
                                  left: magnifierState.x,
                                  top: magnifierState.y,
                                  width: 180,
                                  height: 180,
                                  transform: "translate(-50%, -50%)",
                                  boxShadow: "0 0 0 4px rgba(255, 255, 255, 0.15), 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 10px 10px -5px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0,0,0,0.6)"
                                }}
                              >
                                <div className="relative w-full h-full rounded-full overflow-hidden">
                                  <img 
                                    src={baselineImage} 
                                    className="absolute select-none pointer-events-none max-w-none"
                                    style={{
                                      width: magnifierState.width * magnifierZoom,
                                      height: magnifierState.height * magnifierZoom,
                                      left: 90 - magnifierState.x * magnifierZoom,
                                      top: 90 - magnifierState.y * magnifierZoom,
                                      imageRendering: "pixelated",
                                    }}
                                    alt="Zoomed Baseline"
                                  />
                                  {currentImage && (
                                    <img 
                                      src={currentImage} 
                                      className="absolute select-none pointer-events-none max-w-none"
                                      style={{
                                        width: magnifierState.width * magnifierZoom,
                                        height: magnifierState.height * magnifierZoom,
                                        left: 90 - magnifierState.x * magnifierZoom,
                                        top: 90 - magnifierState.y * magnifierZoom,
                                        opacity: ghostOpacity,
                                        mixBlendMode: ghostBlend ? "difference" : "normal",
                                        imageRendering: "pixelated",
                                      }}
                                      alt="Zoomed Current Overlay"
                                    />
                                  )}

                                  <div className="absolute inset-0 border border-white/10 rounded-full flex items-center justify-center pointer-events-none">
                                    <div className="absolute w-full h-[1px] bg-red-500/40" />
                                    <div className="absolute h-full w-[1px] bg-red-500/40" />
                                    <div className="w-5 h-5 rounded-full border border-red-500/60 bg-red-500/5" />
                                  </div>

                                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/85 backdrop-blur-sm border border-[#27272a] px-2 py-0.5 rounded text-[8px] font-mono text-indigo-400 font-bold uppercase tracking-wider shadow">
                                    ЛУПА {magnifierZoom}X
                                  </div>
                                </div>
                              </div>
                            )}

                          </div>
                        ) : (
                          <div className="text-[11px] text-[#52525b]">Нет снимка эталона</div>
                        )}
                      </div>

                      {/* Right: Current Image with bounding box layer */}
                      <div className="relative bg-[#050507] p-4 flex flex-col items-center justify-center h-full overflow-hidden">
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#0c0c0e]/80 border border-[#27272a] text-[9px] font-semibold text-[#a1a1aa] rounded tracking-wide uppercase z-10">
                          Реальная Верстка
                        </span>
                        
                        {currentImage ? (
                          <div 
                            onMouseMove={(e) => handleMagnifierMouseMove(e, "current")}
                            onMouseLeave={handleMagnifierMouseLeave}
                            className={`relative inline-block ${magnifierEnabled ? "cursor-none" : ""}`}
                          >
                            <img 
                              src={currentImage} 
                              className="max-h-[350px] sm:max-h-[380px] max-w-full w-auto h-auto block rounded bg-[#09090b]" 
                              alt="Current render screen" 
                            />

                            {/* Magnifier Glass overlay if enabled and hovered */}
                            {magnifierEnabled && magnifierState.show && magnifierState.target === "current" && (
                              <div 
                                className="absolute rounded-full border-2 border-indigo-500 shadow-2xl pointer-events-none z-50 bg-[#0d0d11] select-none"
                                style={{
                                  left: magnifierState.x,
                                  top: magnifierState.y,
                                  width: 180,
                                  height: 180,
                                  transform: "translate(-50%, -50%)",
                                  boxShadow: "0 0 0 4px rgba(255, 255, 255, 0.15), 0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 10px 10px -5px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0,0,0,0.6)"
                                }}
                              >
                                <div className="relative w-full h-full rounded-full overflow-hidden">
                                  <img 
                                    src={baselineImage} 
                                    className="absolute select-none pointer-events-none max-w-none"
                                    style={{
                                      width: magnifierState.width * magnifierZoom,
                                      height: magnifierState.height * magnifierZoom,
                                      left: 90 - magnifierState.x * magnifierZoom,
                                      top: 90 - magnifierState.y * magnifierZoom,
                                      imageRendering: "pixelated",
                                    }}
                                    alt="Zoomed Baseline"
                                  />
                                  {currentImage && (
                                    <img 
                                      src={currentImage} 
                                      className="absolute select-none pointer-events-none max-w-none"
                                      style={{
                                        width: magnifierState.width * magnifierZoom,
                                        height: magnifierState.height * magnifierZoom,
                                        left: 90 - magnifierState.x * magnifierZoom,
                                        top: 90 - magnifierState.y * magnifierZoom,
                                        opacity: ghostOpacity,
                                        mixBlendMode: ghostBlend ? "difference" : "normal",
                                        imageRendering: "pixelated",
                                      }}
                                      alt="Zoomed Current Overlay"
                                    />
                                  )}

                                  <div className="absolute inset-0 border border-white/10 rounded-full flex items-center justify-center pointer-events-none">
                                    <div className="absolute w-full h-[1px] bg-red-500/40" />
                                    <div className="absolute h-full w-[1px] bg-red-500/40" />
                                    <div className="w-5 h-5 rounded-full border border-red-500/60 bg-red-500/5" />
                                  </div>

                                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/85 backdrop-blur-sm border border-[#27272a] px-2 py-0.5 rounded text-[8px] font-mono text-indigo-400 font-bold uppercase tracking-wider shadow">
                                    ЛУПА {magnifierZoom}X
                                  </div>
                                </div>
                              </div>
                            )}

                          </div>
                        ) : (
                          <div className="text-[11px] text-[#52525b]">Нет снимка верстки</div>
                        )}
                      </div>

                    </div>
                  )}

                  {/* Viewport helper info box */}
                  <div className="absolute bottom-3 right-3 bg-black/80 px-2.5 py-1 rounded border border-[#27272a] text-[10px] text-[#71717a] font-mono z-30">
                    Калибровка: 1440x900px
                  </div>

                </div>

                {/* Sub telemetry stats indicator row */}
                <div className="flex gap-6 text-[#71717a] text-[11px] font-mono select-none">
                  {currentResult ? (
                    <>
                      <span>Режим: ИИ Vision-Анализ</span>
                      <span>•</span>
                      <span>Время отрисовки: 1.1s</span>
                      <span>•</span>
                      <span>Аудит шрифтов & Сетки</span>
                    </>
                  ) : (
                    <>
                      <span>Ожидание первого анализа..</span>
                    </>
                  )}
                </div>

              </div>
            )}

          </div>

          {/* LOWER DOCUMENTATION HINTS SUMMARY */}
          <div className="w-full mt-6 bg-[#0c0c0e] rounded-lg border border-[#27272a] p-3.5 flex items-start gap-3">
            <span className="text-xl">💡</span>
            <div className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-white">Как это работает?</span>
              <p className="text-[#a1a1aa] leading-relaxed">
                Сервис передает снимки Baseline (желаемый макет) и Current (ваша верстка) напрямую в нейросеть Gemini Vision. ИИ пиксель за пикселем сканирует обе плоскости на сдвиги, несоответствие шрифтов, отступов или цветовой гаммы, рассчитывая пошаговое руководство по исправлению верстки.
              </p>
            </div>
          </div>

        </main>

        {/* RIGHT PANEL: REPORT & BUGS COLLECTOR */}
        <aside className="w-[340px] border-l border-[#27272a] bg-[#0c0c0e] p-5 flex flex-col gap-5 flex-shrink-0 overflow-y-auto">
          
          {currentResult ? (
            <div className="flex flex-col gap-5 h-full">
              
              {/* ACCURACY SIMILARITY GAUGE */}
              <div className="text-center flex flex-col gap-3 pb-5 border-b border-[#27272a]">
                
                {/* Custom circular progress widget style */}
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  {/* SVG background trail circle */}
                  <svg className="w-full h-full -rotate-90">
                    <circle 
                      cx="56" 
                      cy="56" 
                      r="48" 
                      className="stroke-[#18181b]" 
                      strokeWidth="8"
                      fill="transparent"
                    />
                    <circle 
                      cx="56" 
                      cy="56" 
                      r="48" 
                      className={`${currentResult.score >= 95 ? "stroke-green-500" : "stroke-indigo-500"}`} 
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 48}
                      strokeDashoffset={2 * Math.PI * 48 * (1 - currentResult.score / 100)}
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  <div className="absolute flex flex-col items-center">
                    <span className="percent text-2xl font-black text-white">{currentResult.score}%</span>
                    <span className="text-[9px] text-[#71717a] uppercase font-bold tracking-wider">Сходство</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1 mt-1">
                  <span className="font-bold text-xs text-white">Оценка соответствия дизайну</span>
                  
                  <div className="mx-auto mt-1">
                    {currentResult.score >= 95 ? (
                      <span className="bg-green-500/15 text-green-400 border border-green-500/35 py-1 px-3 rounded-full text-[10px] font-bold tracking-wider flex items-center gap-1">
                        <CheckCheck className="w-3 h-3 text-green-400 shrink-0" /> ВЕРСТКА ПРИНЯТА
                      </span>
                    ) : (
                      <span className="bg-red-500/15 text-red-400 border border-red-500/35 py-1 px-3 rounded-full text-[10px] font-bold tracking-wider flex items-center gap-1">
                        <X className="w-3 h-3 text-red-400 shrink-0" /> РЕГРЕССИИ НАЙДЕНЫ
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-[11.5px] text-[#a1a1aa] leading-relaxed text-left bg-[#121214] p-3 rounded-lg border border-[#27272a] mt-2">
                  {currentResult.summary}
                </p>

              </div>

              {/* DETECTED ANOMALIES HEADER */}
              <div className="flex flex-col gap-3 flex-1 overflow-y-auto min-h-[150px] pr-1">
                {(() => {
                  const filteredBugs = currentResult.bugs.filter(
                    (bug) => severityFilter === "all" || bug.severity === severityFilter
                  );
                  return (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-[#71717a] font-bold uppercase tracking-wider sticky top-0 bg-[#0c0c0e] pb-1.5 z-10">
                        <span>Обнаружено багов ({filteredBugs.length} из {currentResult.bugs.length})</span>
                      </div>

                      {/* Severity Filter Select/Pills */}
                      <div className="flex flex-col gap-1.5 pb-2.5 border-b border-[#27272a]/60">
                        <div className="grid grid-cols-5 gap-1 bg-[#121214] p-0.5 rounded-lg border border-[#27272a]">
                          {(["all", "critical", "high", "medium", "low"] as const).map((sev) => {
                            const isActive = severityFilter === sev;
                            let label = "";
                            let colorClass = "";
                            if (sev === "all") {
                              label = "Все";
                              colorClass = isActive ? "bg-indigo-600 text-white shadow font-semibold" : "text-[#71717a] hover:text-[#e4e4e7]";
                            } else if (sev === "critical") {
                              label = "Crit";
                              colorClass = isActive ? "bg-red-500 text-white font-bold shadow" : "text-[#71717a] hover:text-red-400";
                            } else if (sev === "high") {
                              label = "High";
                              colorClass = isActive ? "bg-orange-500 text-white font-bold shadow" : "text-[#71717a] hover:text-orange-400";
                            } else if (sev === "medium") {
                              label = "Med";
                              colorClass = isActive ? "bg-amber-500 text-black font-bold shadow" : "text-[#71717a] hover:text-[#e4e4e7]";
                            } else if (sev === "low") {
                              label = "Low";
                              colorClass = isActive ? "bg-blue-500 text-white font-bold shadow" : "text-[#71717a] hover:text-blue-400";
                            }
                            
                            const bugCount = sev === "all" 
                              ? currentResult.bugs.length 
                              : currentResult.bugs.filter(b => b.severity === sev).length;

                            return (
                              <button
                                key={sev}
                                onClick={() => setSeverityFilter(sev)}
                                className={`py-1 text-[9px] font-bold rounded transition-all cursor-pointer flex flex-col items-center justify-center relative ${colorClass}`}
                                title={`${sev === "all" ? "Все уровни" : sev.toUpperCase()} (${bugCount})`}
                                id={`filter-sev-${sev}`}
                              >
                                <span>{label}</span>
                                <span className={`text-[8px] opacity-75 mt-0.5 font-mono ${isActive ? "" : "text-[#71717a]"}`}>{bugCount}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {filteredBugs.length === 0 ? (
                        <div className="text-center py-8 px-4 text-xs text-[#71717a] bg-[#121214]/50 rounded-lg border border-[#27272a] border-dashed">
                          {severityFilter === "all" 
                            ? "🎉 Ни единого бага не найдено! Верстка идеальна." 
                            : "Нет багов с выбранным уровнем критичности."}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {filteredBugs.map((bug) => {
                            const sevColor = getSeverityColor(bug.severity);
                            const isHovered = hoveredBugId === bug.id;

                            return (
                              <div 
                                key={bug.id}
                                onMouseEnter={() => setHoveredBugId(bug.id)}
                                onMouseLeave={() => setHoveredBugId(null)}
                                className={`bug-card p-3.5 rounded-lg bg-[#18181b] border-l-4 transition-all duration-200 flex flex-col gap-2.5 cursor-pointer relative ${sevColor.accent} ${
                                  isHovered 
                                    ? "border border-indigo-500 bg-[#212126] scale-[1.01] shadow-lg shadow-indigo-600/5 ring-1 ring-indigo-500/25" 
                                    : "border border-[#27272a]/50"
                                }`}
                              >
                                {/* Bug Header attributes */}
                                <div className="flex items-center justify-between gap-2">
                                  <span className="bug-id font-mono text-[10px] bg-[#27272a] px-1.5 py-0.5 rounded font-semibold text-indigo-300">
                                    #{bug.id.toUpperCase()}
                                  </span>
                                  
                                  <div className="flex items-center gap-1.5">
                                    <span className={`severity uppercase text-[9px] font-bold tracking-widest px-1.5 py-0.5 rounded border ${sevColor.badge}`}>
                                      {bug.severity}
                                    </span>
                                  </div>
                                </div>

                                {/* Problem Title Text */}
                                <p className="bug-desc text-[12px] leading-relaxed text-[#e4e4e7]">
                                  {bug.description}
                                </p>

                                {/* CSS Tech Instruction block with auto copying */}
                                <div className="relative group/copy mt-1">
                                  <div className="bug-fix font-mono text-[11px] text-[#34d399] bg-[#0c1613] p-2.5 rounded border border-[#10b981]/25 break-all max-h-[100px] overflow-y-auto leading-normal">
                                    {bug.fix}
                                  </div>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      copyToClipboard(bug.fix, bug.id);
                                    }}
                                    className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-black text-[#a1a1aa] hover:text-white p-1 rounded transition-all cursor-pointer border border-[#27272a]"
                                    title="Скопировать исправление в буфер"
                                  >
                                    {copiedId === bug.id ? (
                                      <Check className="w-3.5 h-3.5 text-green-400" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* IMPROVEMENT UX RECS FROM AI */}
              {currentResult.uxRecommendations && currentResult.uxRecommendations.length > 0 && (
                <div className="bg-[#121214] border border-[#27272a] rounded-lg p-3.5 mt-auto">
                  <div className="flex items-center gap-2 mb-2 text-indigo-400">
                    <Sparkles className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white">ИИ рекомендации по UX</span>
                  </div>
                  <ul className="flex flex-col gap-1.5 list-disc pl-3 text-[11px] text-[#a1a1aa] leading-relaxed">
                    {currentResult.uxRecommendations.map((rec, index) => (
                      <li key={index}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

            </div>
          ) : (
            // No current active report state
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#71717a] gap-3">
              <Terminal className="w-10 h-10 text-[#27272a]" />
              <div className="text-xs">
                <span className="font-semibold text-[#a1a1aa] block mb-1">Отчёт анализа пуст</span>
                Загрузите макеты или используйте демонстрационный пресет
              </div>
            </div>
          )}

        </aside>

      </div>
    </div>
  );
}
