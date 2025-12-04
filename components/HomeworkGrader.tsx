import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Sparkles, Loader2, Image as ImageIcon, History, AlertTriangle, CheckCircle, Clock, ScanLine } from 'lucide-react';
import { GradedSubmission, Mistake, UserProfile } from '../types';
import { gradeWorksheetImage } from '../services/geminiService';

interface HomeworkGraderProps {
  submissions: GradedSubmission[];
  onAddSubmission: (submission: GradedSubmission) => void;
  onAddMistakes: (mistakes: Mistake[]) => void;
  profile: UserProfile;
}

const HomeworkGrader: React.FC<HomeworkGraderProps> = ({ submissions, onAddSubmission, onAddMistakes, profile }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [topic, setTopic] = useState('综合练习');
  const [isGrading, setIsGrading] = useState(false);
  const [currentResult, setCurrentResult] = useState<GradedSubmission | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState<GradedSubmission | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      // Extract pure base64 for API if needed, but current service handles data URL usually
      // The current geminiService expects full data URL or handles stripping? 
      // Looking at service code: { inlineData: { mimeType: "image/jpeg", data: base64Image } }
      // The service expects the raw base64 string without "data:image/..." prefix usually for Gemini API,
      // BUT `gradeWorksheetImage` implementation in `geminiService.ts` takes `base64Image` and puts it into `inlineData`.
      // Let's strip the prefix to be safe as Gemini SDK often wants raw base64.
      const rawBase64 = base64.split(',')[1] || base64;
      setSelectedImage(rawBase64);
      // We also keep the full URL for display purposes, but for simplicity let's rebuild it for display
      // Actually, storing rawBase64 in state means we need to prefix it for <img src>
    };
    reader.readAsDataURL(file);
  };

  const getDisplayImage = (rawBase64: string) => {
    if (rawBase64.startsWith('data:')) return rawBase64;
    return `data:image/jpeg;base64,${rawBase64}`;
  };

  const handleGrade = async () => {
    if (!selectedImage) return;
    setIsGrading(true);
    setCurrentResult(null);

    try {
      const result = await gradeWorksheetImage(selectedImage, topic, profile.grade);
      
      const newSubmission: GradedSubmission = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString(),
        imageUrl: getDisplayImage(selectedImage),
        topic: topic,
        result: result
      };

      onAddSubmission(newSubmission);
      setCurrentResult(newSubmission);
      
      // Auto-add mistakes to mistake book
      if (result.mistakes && result.mistakes.length > 0) {
        onAddMistakes(result.mistakes);
      }

    } catch (error) {
      alert("批改失败，请稍后重试");
    } finally {
      setIsGrading(false);
    }
  };

  const clearSelection = () => {
    setSelectedImage(null);
    setCurrentResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
         <div>
           <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
             <ScanLine className="text-blue-600" size={24}/>
             AI 作业批改
           </h2>
           <p className="text-slate-500 text-sm mt-1">拍照上传练习卷，AI 智能诊断并自动收录错题</p>
         </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Upload & Preview Area */}
        <div className="space-y-6">
           <div className={`relative bg-slate-50 border-2 border-dashed rounded-2xl min-h-[400px] flex flex-col items-center justify-center transition-all overflow-hidden
             ${selectedImage ? 'border-blue-300' : 'border-slate-300 hover:border-blue-400'}`}>
             
             <input 
               ref={fileInputRef}
               type="file" 
               accept="image/*" 
               capture="environment" // Prefer rear camera on mobile
               onChange={handleFileChange}
               className="hidden"
             />

             {!selectedImage ? (
                <div className="text-center p-8 space-y-6">
                   <div className="flex justify-center gap-6">
                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-200 hover:scale-105 transition-transform group"
                      >
                         <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                           <Camera size={32} />
                         </div>
                         <span className="font-bold text-slate-700">拍照上传</span>
                      </button>

                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl shadow-sm border border-slate-200 hover:scale-105 transition-transform group"
                      >
                         <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
                           <Upload size={32} />
                         </div>
                         <span className="font-bold text-slate-700">选择图片</span>
                      </button>
                   </div>
                   <p className="text-slate-400 text-sm">支持 JPG, PNG 格式，建议在光线充足处拍摄</p>
                </div>
             ) : (
                <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
                   <img src={getDisplayImage(selectedImage)} alt="Preview" className="max-w-full max-h-[500px] object-contain" />
                   <button 
                     onClick={clearSelection}
                     className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                   >
                     <X size={20} />
                   </button>
                   
                   {/* Overlay loading state */}
                   {isGrading && (
                     <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                        <Loader2 className="animate-spin mb-4" size={48} />
                        <p className="font-bold text-lg">AI 老师正在阅卷中...</p>
                        <p className="text-sm opacity-80 mt-2">正在分析字迹、识别对错</p>
                     </div>
                   )}
                </div>
             )}
           </div>

           {selectedImage && !currentResult && !isGrading && (
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col gap-4">
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">本次练习主题</label>
                    <input 
                      type="text" 
                      value={topic}
                      onChange={e => setTopic(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                 </div>
                 <button 
                   onClick={handleGrade}
                   className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-bold shadow-md hover:from-blue-700 hover:to-indigo-700 flex items-center justify-center gap-2"
                 >
                   <Sparkles size={20} />
                   开始智能批改
                 </button>
              </div>
           )}
        </div>

        {/* Right: Result & History Area */}
        <div className="space-y-6">
           {currentResult ? (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-scale-in">
                 <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 text-white flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-lg">批改完成</h3>
                      <p className="text-slate-300 text-sm mt-1">{currentResult.date} · {currentResult.topic}</p>
                    </div>
                    <div className="relative w-20 h-20 flex items-center justify-center">
                       <svg className="w-full h-full transform -rotate-90">
                          <circle cx="40" cy="40" r="36" stroke="rgba(255,255,255,0.1)" strokeWidth="8" fill="transparent" />
                          <circle cx="40" cy="40" r="36" stroke={currentResult.result.accuracy >= 90 ? '#4ade80' : currentResult.result.accuracy >= 60 ? '#facc15' : '#f87171'} strokeWidth="8" fill="transparent" strokeDasharray={226} strokeDashoffset={226 - (226 * currentResult.result.accuracy) / 100} className="transition-all duration-1000 ease-out" />
                       </svg>
                       <span className="absolute text-2xl font-bold">{currentResult.result.accuracy}</span>
                    </div>
                 </div>
                 
                 <div className="p-6 space-y-6">
                    {/* Feedback */}
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                       <h4 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                         <Sparkles size={16} /> 老师点评
                       </h4>
                       <p className="text-blue-700 text-sm leading-relaxed">
                         {currentResult.result.feedback}
                       </p>
                    </div>

                    {/* Mistakes */}
                    <div>
                       <h4 className="font-bold text-slate-800 mb-4 flex items-center justify-between">
                          <span className="flex items-center gap-2"><AlertTriangle size={18} className="text-red-500"/> 错题诊断</span>
                          <span className="text-xs font-normal bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{currentResult.result.mistakes.length} 题</span>
                       </h4>
                       
                       {currentResult.result.mistakes.length === 0 ? (
                          <div className="text-center p-6 bg-green-50 rounded-xl border border-green-100 text-green-700">
                             <CheckCircle size={32} className="mx-auto mb-2 opacity-50"/>
                             <p className="font-bold">全对啦！太棒了！</p>
                             <p className="text-xs opacity-80 mt-1">继续保持这种出色的状态</p>
                          </div>
                       ) : (
                          <div className="space-y-3">
                             {currentResult.result.mistakes.map((m, i) => (
                                <div key={i} className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-sm">
                                   <div className="font-medium text-slate-800 mb-1">❌ {m.questionText}</div>
                                   <div className="text-slate-500 text-xs">原因: {m.reason}</div>
                                </div>
                             ))}
                             <div className="text-center mt-2">
                                <span className="text-xs text-slate-400">已自动加入错题本，可前往复习</span>
                             </div>
                          </div>
                       )}
                    </div>
                 </div>
                 <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
                    <button onClick={clearSelection} className="text-sm text-blue-600 font-medium hover:underline">
                       批改下一张
                    </button>
                 </div>
              </div>
           ) : (
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-full">
                 <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <History size={18} className="text-slate-400"/> 历史记录
                 </h3>
                 <div className="space-y-3 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                    {submissions.length === 0 ? (
                       <div className="text-center text-slate-400 py-10">
                          <History size={32} className="mx-auto mb-3 opacity-20"/>
                          <p>暂无批改记录</p>
                       </div>
                    ) : (
                       submissions.map((sub) => (
                          <div 
                            key={sub.id} 
                            onClick={() => setShowHistoryModal(sub)}
                            className="flex gap-4 p-3 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors group"
                          >
                             <div className="w-16 h-16 bg-slate-200 rounded-md overflow-hidden flex-shrink-0 relative">
                                <img src={sub.imageUrl} alt="thumb" className="w-full h-full object-cover" />
                                <div className={`absolute bottom-0 right-0 px-1 py-0.5 text-[10px] font-bold text-white rounded-tl-md
                                  ${sub.result.accuracy >= 90 ? 'bg-green-500' : sub.result.accuracy >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}>
                                  {sub.result.accuracy}
                                </div>
                             </div>
                             <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                   <h4 className="font-bold text-slate-700 truncate">{sub.topic}</h4>
                                   <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                     <Clock size={10}/> {sub.date}
                                   </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{sub.result.feedback}</p>
                             </div>
                          </div>
                       ))
                    )}
                 </div>
              </div>
           )}
        </div>
      </div>

      {/* History Detail Modal */}
      {showHistoryModal && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onClick={() => setShowHistoryModal(null)}>
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
               <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h3 className="font-bold text-slate-800">作业详情</h3>
                  <button onClick={() => setShowHistoryModal(null)} className="p-1 hover:bg-slate-200 rounded-full"><X size={20}/></button>
               </div>
               <div className="p-0 overflow-y-auto flex-1">
                  <img src={showHistoryModal.imageUrl} alt="Full" className="w-full object-contain bg-slate-900 max-h-[40vh]" />
                  <div className="p-6">
                     <div className="flex justify-between items-center mb-4">
                        <span className="text-xl font-bold text-slate-800">{showHistoryModal.topic}</span>
                        <span className={`text-xl font-bold ${showHistoryModal.result.accuracy >= 80 ? 'text-green-600' : 'text-amber-600'}`}>
                           {showHistoryModal.result.accuracy}分
                        </span>
                     </div>
                     <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-600 leading-relaxed mb-4">
                        {showHistoryModal.result.feedback}
                     </div>
                     {showHistoryModal.result.mistakes.length > 0 && (
                        <div>
                           <h5 className="font-bold text-sm text-slate-700 mb-2">错题记录 ({showHistoryModal.result.mistakes.length})</h5>
                           <ul className="space-y-2">
                              {showHistoryModal.result.mistakes.map((m,i) => (
                                 <li key={i} className="text-xs text-slate-500 border-l-2 border-red-400 pl-2">
                                    {m.questionText}
                                 </li>
                              ))}
                           </ul>
                        </div>
                     )}
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

export default HomeworkGrader;