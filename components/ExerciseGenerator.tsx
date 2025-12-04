

import React, { useState } from 'react';
import { generateWorksheetQuestions } from '../services/geminiService';
import { Worksheet, Question, VisualInfo } from '../types';
import { Printer, RefreshCw, Sparkles, BookOpen, History, ChevronRight, Calendar, CheckCircle2, ChevronLeft, Zap, Download, FileDown } from 'lucide-react';

interface ExerciseGeneratorProps {
  currentTopic: string;
  worksheets: Worksheet[];
  onGenerate: (worksheet: Worksheet) => void;
}

// --- Visual Renderer Engine (SVG) ---
const VisualRenderer: React.FC<{ info?: VisualInfo }> = ({ info }) => {
  if (!info) return null;

  const { type, params } = info;
  
  // Safety check: ensure params exists to prevent destructuring errors
  if (!params) return null;

  const containerClass = "my-4 p-4 md:p-6 bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-xl flex justify-center items-center relative overflow-hidden min-h-[140px] print:bg-white print:border-slate-300";

  // Helper to safely extract label string from potential object (Recursive)
  const getSafeLabel = (val: any): string => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'number') return String(val);
    if (typeof val === 'object') {
      const inner = val.label || val.text || val.value;
      if (inner !== undefined && inner !== val) {
        return getSafeLabel(inner);
      }
      return '';
    }
    return '';
  };

  switch (type) {
    case 'counting':
      const { item = 'circle', count = 5, label: countLabel } = params;
      const safeCountLabel = getSafeLabel(countLabel);
      // Determine Icon Path based on item name
      const getIconPath = (name: string) => {
          const n = (name || '').toLowerCase();
          if(n.includes('apple')) return <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="#ef4444" />;
          if(n.includes('star')) return <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill="#fbbf24" stroke="#d97706" strokeWidth="1"/>;
          if(n.includes('robot')) return <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a1 1 0 0 1 1 1v1h2v-1a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1h-2v1a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-1H6v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1a1 1 0 0 1 1-1V5.73C5.4 5.39 5 4.74 5 4a2 2 0 0 1 2-2h5zm0 10a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm-3 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill="#94a3b8" />;
          if(n.includes('car')) return <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" fill="#3b82f6" />;
          // Default Circle
          return <circle cx="12" cy="12" r="8" fill="#3b82f6" />;
      };

      return (
         <div className={containerClass}>
            <div className="flex flex-col items-center w-full">
                <div className="flex flex-wrap gap-4 justify-center max-w-[90%]">
                    {Array.from({length: Math.min(count, 30)}).map((_, i) => (
                        <svg key={i} width="32" height="32" viewBox="0 0 24 24" className="drop-shadow-sm">
                            {getIconPath(item)}
                        </svg>
                    ))}
                    {count > 30 && <span className="text-2xl text-slate-400 self-center">...</span>}
                </div>
                {safeCountLabel && <div className="mt-3 bg-white px-3 py-1 rounded-full text-sm font-bold border border-slate-200 text-slate-600 shadow-sm print:border-slate-400">{safeCountLabel}</div>}
            </div>
         </div>
      );

    case 'geometry':
      // Basic shapes
      const { shape, color = '#3b82f6', label, width = 100, height = 100 } = params;
      const safeLabel = getSafeLabel(label);

      return (
        <div className={containerClass}>
          <svg width="200" height="150" viewBox="0 0 200 150" className="drop-shadow-sm">
             {shape === 'rectangle' && <rect x="50" y="25" width={width * 10} height={height * 10} fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'square' && <rect x="75" y="25" width="100" height="100" fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'circle' && <circle cx="100" cy="75" r="40" fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'triangle' && <polygon points="100,25 150,125 50,125" fill={color} stroke="#334155" strokeWidth="2" />}
             {safeLabel && <text x="100" y="145" textAnchor="middle" className="text-sm font-bold fill-slate-600">{safeLabel}</text>}
          </svg>
        </div>
      );

    case 'number_line':
      const { start = 0, end = 10, highlight, label: nlLabel } = params;
      const safeNlLabel = getSafeLabel(nlLabel);
      const step = 200 / (Math.max(1, end - start));

      return (
        <div className={containerClass}>
          <div className="flex flex-col items-center w-full">
            <svg width="240" height="60">
              <line x1="10" y1="30" x2="230" y2="30" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
              <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L9,3 z" fill="#334155" />
                </marker>
              </defs>
              {Array.from({ length: end - start + 1 }).map((_, i) => {
                 const val = start + i;
                 const x = 20 + i * step;
                 if (x > 220) return null;
                 return (
                   <g key={i}>
                     <line x1={x} y1="25" x2={x} y2="35" stroke="#334155" strokeWidth="2" />
                     <text x={x} y="50" textAnchor="middle" fontSize="12" fill="#475569">{val}</text>
                     {highlight === val && (
                        <circle cx={x} cy="30" r="4" fill="#ef4444" />
                     )}
                   </g>
                 )
              })}
            </svg>
            {safeNlLabel && <span className="text-xs text-slate-500 font-medium">{safeNlLabel}</span>}
          </div>
        </div>
      );

    case 'grid':
      const { rows = 3, cols = 3, highlightCells = [] } = params;
      return (
        <div className={containerClass}>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: rows * cols }).map((_, i) => {
              const r = Math.floor(i / cols);
              const c = i % cols;
              const isHighlighted = highlightCells.some((cell: any) => Array.isArray(cell) && cell[0] === r && cell[1] === c);
              return (
                <div 
                  key={i} 
                  className={`w-10 h-10 border-2 rounded flex items-center justify-center text-sm font-bold
                    ${isHighlighted ? 'bg-orange-100 border-orange-400 text-orange-600' : 'bg-white border-slate-200 text-slate-400'}`}
                >
                  {isHighlighted ? '★' : ''}
                </div>
              );
            })}
          </div>
        </div>
      );

    case 'balance':
        const { left, right } = params;
        const safeLeft = getSafeLabel(left);
        const safeRight = getSafeLabel(right);
        return (
          <div className={containerClass}>
             <div className="flex flex-col items-center w-full">
                <div className="flex justify-between items-end w-48 border-b-4 border-slate-700 pb-1 mb-2 relative">
                   <div className="w-20 bg-blue-100/50 rounded p-2 text-center text-xs font-bold text-blue-800 border-2 border-blue-200 absolute bottom-0 left-0 -mb-1 transform -translate-x-2 print:border-slate-400 print:text-black">
                      {safeLeft}
                   </div>
                   <div className="absolute left-1/2 bottom-[-14px] transform -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[12px] border-b-slate-700"></div>
                   <div className="w-20 bg-green-100/50 rounded p-2 text-center text-xs font-bold text-green-800 border-2 border-green-200 absolute bottom-0 right-0 -mb-1 transform translate-x-2 print:border-slate-400 print:text-black">
                      {safeRight}
                   </div>
                </div>
                <p className="text-xs text-slate-400 mt-4">天平保持平衡</p>
             </div>
          </div>
        );
        
    case 'clock':
        const { hour = 12, minute = 0 } = params;
        const hourAngle = (hour % 12) * 30 + minute * 0.5;
        const minuteAngle = minute * 6;
        return (
            <div className={containerClass}>
                <svg width="120" height="120" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="white" stroke="#334155" strokeWidth="3" />
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
                        <line 
                            key={deg}
                            x1={50 + 40 * Math.sin(deg * Math.PI / 180)} 
                            y1={50 - 40 * Math.cos(deg * Math.PI / 180)}
                            x2={50 + 35 * Math.sin(deg * Math.PI / 180)} 
                            y2={50 - 35 * Math.cos(deg * Math.PI / 180)}
                            stroke="#94a3b8" strokeWidth="2"
                        />
                    ))}
                    <line x1="50" y1="50" x2={50 + 25 * Math.sin(hourAngle * Math.PI / 180)} y2={50 - 25 * Math.cos(hourAngle * Math.PI / 180)} stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
                    <line x1="50" y1="50" x2={50 + 35 * Math.sin(minuteAngle * Math.PI / 180)} y2={50 - 35 * Math.cos(minuteAngle * Math.PI / 180)} stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="50" cy="50" r="2" fill="#ef4444" />
                </svg>
            </div>
        )

    default:
      return null;
  }
};

// --- Safe Content Renderer ---
const SafeText: React.FC<{ content: any, className?: string }> = ({ content, className }) => {
  if (typeof content === 'string') return <span className={className}>{content}</span>;
  if (typeof content === 'number') return <span className={className}>{content}</span>;
  
  // If object, try to find a renderable string property
  const str = content?.text || content?.label || content?.value || JSON.stringify(content);
  return <span className={className}>{String(str)}</span>;
};


const ExerciseGenerator: React.FC<ExerciseGeneratorProps> = ({ currentTopic, worksheets, onGenerate }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeWorksheet, setActiveWorksheet] = useState<Worksheet | null>(worksheets.length > 0 ? worksheets[0] : null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Sync active worksheet if new one is added
  React.useEffect(() => {
    if (worksheets.length > 0 && !activeWorksheet) {
        setActiveWorksheet(worksheets[0]);
    }
  }, [worksheets]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    // Request 10 questions
    const questions = await generateWorksheetQuestions(currentTopic, 10);
    
    const newWorksheet: Worksheet = {
      id: Date.now().toString(),
      topic: currentTopic,
      theme: 'AI 探索之旅',
      date: new Date().toLocaleDateString('zh-CN'),
      questions: questions,
      status: 'generated'
    };

    onGenerate(newWorksheet);
    setActiveWorksheet(newWorksheet);
    setIsGenerating(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHTML = () => {
    const node = document.getElementById('printable-area');
    if(!node) return;
    
    // Clone and cleanup for a standalone HTML file
    const content = node.innerHTML;
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${activeWorksheet?.topic || '练习卷'}</title>
<script src="https://cdn.tailwindcss.com"></script>
<style>
  @media print {
    @page { size: A4; margin: 15mm; }
    .no-print { display: none !important; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .break-inside-avoid { page-break-inside: avoid; }
  }
  body { background: white; margin: 0; padding: 20px; font-family: system-ui, sans-serif; }
</style>
</head>
<body>
<div class="max-w-4xl mx-auto">
${content}
</div>
<script>
window.onload = () => {
  setTimeout(() => {
      window.print();
  }, 800);
};
</script>
</body>
</html>`;
    
    const blob = new Blob([html], {type: 'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeWorksheet?.topic || 'practice'}-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6">
      {/* Inject robust print styles directly into component */}
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
          body * { visibility: hidden; }
          #printable-area, #printable-area * { visibility: visible; }
          #printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            background: white !important;
            z-index: 9999;
          }
          .no-print { display: none !important; }
          /* Ensure questions don't get cut off */
          .break-inside-avoid {
             page-break-inside: avoid;
             break-inside: avoid;
          }
        }
      `}</style>
      
      {/* Sidebar - History */}
      <div className={`transition-all duration-300 ease-in-out flex flex-col bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden no-print
        ${sidebarOpen ? 'w-64' : 'w-0 opacity-0 md:w-0'}`}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-700 flex items-center gap-2">
            <History size={18} /> 练习记录
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
           {worksheets.length === 0 ? (
             <div className="text-center p-4 text-slate-400 text-sm">暂无练习记录</div>
           ) : (
             worksheets.map((ws) => (
               <div 
                 key={ws.id}
                 onClick={() => setActiveWorksheet(ws)}
                 className={`p-3 rounded-lg cursor-pointer transition-colors text-left group
                   ${activeWorksheet?.id === ws.id ? 'bg-blue-50 border border-blue-200' : 'hover:bg-slate-50 border border-transparent'}`}
               >
                 <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{ws.date}</span>
                 </div>
                 <p className={`text-sm font-medium line-clamp-1 ${activeWorksheet?.id === ws.id ? 'text-blue-700' : 'text-slate-700'}`}>
                   {ws.topic}
                 </p>
                 <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                   <CheckCircle2 size={10} /> {ws.questions.length} 题
                 </p>
               </div>
             ))
           )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
         {/* Top Bar */}
         <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500"
                >
                  {sidebarOpen ? <ChevronLeft size={20}/> : <ChevronRight size={20}/>}
                </button>
                <div>
                   <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                      <BookOpen className="text-blue-600" /> {/* Straight Icon */}
                      每日培优
                   </h2>
                   <p className="text-sm text-slate-500">今日主题: <span className="font-semibold text-blue-600">{currentTopic}</span></p>
                </div>
            </div>

            <div className="flex gap-2">
               <button 
                 onClick={handleGenerate}
                 disabled={isGenerating}
                 className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed text-sm"
               >
                 {isGenerating ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                 {isGenerating ? "生成中..." : "生成练习"}
               </button>
               
               {activeWorksheet && (
                 <>
                   <button 
                     type="button"
                     onClick={handlePrint}
                     title="在打印窗口中选择'另存为 PDF'"
                     className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-colors text-sm"
                   >
                     <Printer size={16} /> 打印 (PDF)
                   </button>
                   <button 
                     type="button"
                     onClick={handleDownloadHTML}
                     title="下载文件以便离线打印"
                     className="px-3 py-2 bg-slate-800 border border-slate-900 text-white hover:bg-slate-700 rounded-lg font-medium flex items-center gap-2 shadow-sm transition-colors text-sm"
                   >
                     <FileDown size={16} /> 下载 (HTML)
                   </button>
                 </>
               )}
            </div>
         </div>

         {/* Worksheet Preview Area (Printable) */}
         <div className="flex-1 bg-slate-50/50 rounded-xl border border-slate-200 overflow-y-auto p-4 md:p-8">
            {activeWorksheet ? (
              <div id="printable-area" className="max-w-4xl mx-auto bg-white shadow-lg p-10 min-h-[800px] print:shadow-none print:w-full print:p-0">
                {/* Header */}
                <div className="border-b-2 border-slate-800 pb-4 mb-8 flex justify-between items-end">
                   <div>
                      <h1 className="text-3xl font-bold text-slate-800 tracking-tight font-serif">未来数学家 · 培优练习</h1>
                      <div className="flex items-center gap-4 mt-2 text-slate-600">
                         <span className="flex items-center gap-1"><Calendar size={14}/> {activeWorksheet.date}</span>
                         <span className="px-2 py-0.5 bg-slate-100 rounded text-xs font-bold uppercase tracking-wider border border-slate-200">{activeWorksheet.topic}</span>
                      </div>
                   </div>
                   <div className="text-right">
                      <div className="text-sm text-slate-400 mb-1">姓名: ______________</div>
                      <div className="text-sm text-slate-400">成绩: ______ / 100</div>
                   </div>
                </div>

                {/* Questions */}
                <div className="space-y-8">
                   {activeWorksheet.questions.map((q, idx) => (
                     <div key={q.id} className="break-inside-avoid">
                        <div className="flex gap-4">
                           <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center font-bold flex-shrink-0 mt-1 shadow-sm print:text-black print:border print:border-black print:bg-transparent
                             ${q.difficulty === 'basic' ? 'bg-green-500' : 
                               q.difficulty === 'advanced' ? 'bg-blue-500' : 
                               q.difficulty === 'deep' ? 'bg-purple-600' : 'bg-amber-500'}`}>
                              {idx + 1}
                           </div>
                           <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border print:border-slate-400 print:text-slate-600 print:bg-transparent
                                  ${q.difficulty === 'basic' ? 'bg-green-50 text-green-700 border-green-200' : 
                                    q.difficulty === 'advanced' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                                    q.difficulty === 'deep' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                    'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                  {q.difficulty === 'basic' ? '基础' : 
                                   q.difficulty === 'advanced' ? '进阶' : 
                                   q.difficulty === 'deep' ? '深度思考' : '思维扩展'}
                                </span>
                              </div>
                              
                              {/* Safe Rendering for Question Text */}
                              <p className="text-lg text-slate-800 font-medium leading-relaxed font-serif">
                                <SafeText content={q.text} />
                              </p>
                              
                              <VisualRenderer info={q.visualInfo} />

                              <div className="mt-4">
                                 {q.type === 'choice' && q.options && (
                                    <div className="grid grid-cols-2 gap-4">
                                       {q.options.map((opt, i) => (
                                          <div key={i} className="border border-slate-200 rounded-lg p-3 text-slate-700 flex items-center gap-3 print:border-slate-300">
                                             <div className="w-5 h-5 rounded-full border border-slate-300 print:border-slate-400"></div>
                                             <SafeText content={opt} />
                                          </div>
                                       ))}
                                    </div>
                                 )}
                                 {q.type === 'calculation' && (
                                    <div className="border-b border-dashed border-slate-300 h-16 w-1/2 mt-2"></div>
                                 )}
                                 {q.type === 'word' && (
                                    <div className="border border-slate-100 bg-slate-50/50 rounded-lg h-32 p-3 text-xs text-slate-400 print:bg-transparent print:border-slate-300">
                                       解题过程：
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     </div>
                   ))}
                </div>

                <div className="mt-16 pt-8 border-t border-slate-100 text-center text-slate-400 text-xs flex justify-between print:mt-8">
                   <span>家长签名: ________________</span>
                   <span>未来数学家 AI 生成</span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                 <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                    <Zap className="text-slate-300" size={32} />
                 </div>
                 <p>点击上方“生成练习”开始挑战！</p>
              </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default ExerciseGenerator;