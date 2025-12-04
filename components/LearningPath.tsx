
import React, { useState } from 'react';
import { LearningNode } from '../types';
import { generateStudyGuide, StudyGuide } from '../services/geminiService';
import { CheckCircle2, Circle, Lock, Layers, X, BookOpen, Target, Lightbulb, Video, FileText, Sparkles, Loader2, Play } from 'lucide-react';

interface LearningPathProps {
  nodes: LearningNode[];
}

type PlanType = 'year' | 'quarter' | 'month' | 'week' | 'day';

// Helper to safely render content that might be an object (Fix for Error #31)
const SafeRender: React.FC<{ content: any }> = ({ content }) => {
  if (typeof content === 'string') return <>{content}</>;
  if (typeof content === 'number') return <>{String(content)}</>;
  if (content && typeof content === 'object') {
     // Try common keys the LLM might hallucinate
     return <>{content.text || content.explanation || content.content || content.value || JSON.stringify(content)}</>;
  }
  return null;
};

const LearningPath: React.FC<LearningPathProps> = ({ nodes }) => {
  const [activeTab, setActiveTab] = useState<PlanType>('week');
  const [selectedNode, setSelectedNode] = useState<LearningNode | null>(null);
  
  // Study Guide State
  const [isGeneratingGuide, setIsGeneratingGuide] = useState(false);
  const [studyGuide, setStudyGuide] = useState<StudyGuide | null>(null);

  const tabs: { id: PlanType; label: string }[] = [
    { id: 'year', label: '六年全景' },
    { id: 'quarter', label: '季度规划' },
    { id: 'month', label: '月度重点' },
    { id: 'week', label: '本周任务' },
    { id: 'day', label: '今日日程' },
  ];

  const getAllNodesByType = (nodes: LearningNode[], type: PlanType): LearningNode[] => {
    let results: LearningNode[] = [];
    nodes.forEach(node => {
      if (node.planType === type) {
        results.push(node);
      }
      if (node.children) {
        results = results.concat(getAllNodesByType(node.children, type));
      }
    });
    return results;
  };

  const filteredNodes = activeTab === 'year' ? nodes : getAllNodesByType(nodes, activeTab);

  // Group by grade/level
  const groupedNodes = React.useMemo<Record<string, LearningNode[]> | null>(() => {
    if (activeTab === 'year') return null;
    const groups: Record<string, LearningNode[]> = {};
    filteredNodes.forEach(node => {
        const yearMatch = node.id.match(/^y(\d+)/);
        const year = yearMatch ? `${yearMatch[1]}年级` : '其他';
        if (!groups[year]) groups[year] = [];
        groups[year].push(node);
    });
    return groups;
  }, [filteredNodes, activeTab]);

  const handleGenerateCourseware = async (title: string) => {
    setIsGeneratingGuide(true);
    setStudyGuide(null);
    try {
      const guide = await generateStudyGuide(title);
      setStudyGuide(guide);
    } catch (e) {
      alert("生成失败，请重试");
    } finally {
      setIsGeneratingGuide(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedNode(null);
    setStudyGuide(null);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 min-h-[600px] flex flex-col relative">
      <div className="p-6 border-b border-slate-100">
        <div className="flex justify-between items-center mb-6">
          <div>
             <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
               <Layers className="text-blue-600" size={24}/>
               螺旋式进阶路径
             </h2>
             <p className="text-xs text-slate-400 mt-1">融合小学至高中核心思想 · 实时学情更新</p>
          </div>
        </div>
        
        <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0
                ${activeTab === tab.id 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-6 flex-1 bg-slate-50/30 overflow-y-auto max-h-[800px]">
        {filteredNodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <Target size={48} className="mb-4 opacity-20" />
            <p>该维度下暂无计划内容</p>
          </div>
        ) : (
          <div className="relative border-l-2 border-slate-200 ml-4 space-y-8 pb-8">
            {groupedNodes ? (
                Object.entries(groupedNodes).map(([grade, gNodes]) => (
                    <div key={grade}>
                        <div className="relative -left-[25px] mb-4 bg-slate-200 text-slate-600 px-3 py-1 rounded-r-full text-xs font-bold inline-block shadow-sm">
                            {grade}
                        </div>
                        <div className="space-y-6">
                            {(gNodes as LearningNode[]).map((node) => (
                                <NodeCard key={node.id} node={node} onClick={() => setSelectedNode(node)} />
                            ))}
                        </div>
                    </div>
                ))
            ) : (
                filteredNodes.map((node, idx) => (
                    <NodeCard key={`${node.id}-${idx}`} node={node} onClick={() => setSelectedNode(node)} />
                ))
            )}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-scale-in border border-slate-200 flex flex-col h-[85vh] max-h-[85vh]">
              {/* Modal Header (Fixed) */}
              <div className="p-6 border-b border-slate-100 flex justify-between items-start flex-shrink-0 bg-white">
                 <div>
                    <h3 className="text-xl font-bold text-slate-800">{selectedNode.title}</h3>
                    <p className="text-slate-500 text-sm mt-1">{selectedNode.level} · {selectedNode.category}</p>
                 </div>
                 <button onClick={handleCloseModal} className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={20} />
                 </button>
              </div>

              {/* Modal Content (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar min-h-0">
                 {/* Basic Info */}
                 <div>
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                      <BookOpen size={18} className="text-blue-500"/> 核心概念
                    </h4>
                    <p className="text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-100">
                      {selectedNode.description}
                    </p>
                 </div>
                 
                 {/* Daily Courseware Section - Real AI Generated */}
                 {selectedNode.planType === 'day' && (
                   <div className="animate-fade-in">
                      <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                        <Video size={18} className="text-red-500"/> AI 智能课堂
                      </h4>
                      
                      {!studyGuide ? (
                         <div className="space-y-3">
                            <div 
                                onClick={() => handleGenerateCourseware(selectedNode.title)}
                                className="flex items-center justify-between p-4 border border-blue-200 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer group"
                            >
                                <div className="flex items-center gap-4">
                                   <div className="w-12 h-12 bg-white text-blue-600 rounded-full flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                                      {isGeneratingGuide ? <Loader2 className="animate-spin" size={24}/> : <Sparkles size={24} />}
                                   </div>
                                   <div>
                                      <p className="font-bold text-blue-800">
                                         {isGeneratingGuide ? 'AI 正在编写讲义...' : '生成 AI 互动讲义'}
                                      </p>
                                      <p className="text-xs text-blue-600 opacity-80">
                                         {isGeneratingGuide ? '正在生成概念解释、趣味故事与例题...' : '包含：概念解析 · 趣味故事 · 典型例题'}
                                      </p>
                                    </div>
                                </div>
                                <div className="text-blue-500 hover:text-blue-700 bg-white px-4 py-2 rounded-full text-sm font-semibold shadow-sm">
                                   开始学习
                                </div>
                            </div>
                         </div>
                      ) : (
                         <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white">
                               <h3 className="font-bold text-lg flex items-center gap-2">
                                  <FileText size={20}/> <SafeRender content={studyGuide.title} />
                               </h3>
                            </div>
                            <div className="p-6 space-y-6">
                               {/* Concept */}
                               <div>
                                  <h5 className="font-bold text-slate-800 mb-2 flex items-center gap-2 text-sm uppercase tracking-wide">
                                     <span className="w-2 h-2 rounded-full bg-blue-500"></span> 概念解析
                                  </h5>
                                  <p className="text-slate-600 text-sm leading-relaxed">
                                     <SafeRender content={studyGuide.concept} />
                                  </p>
                               </div>
                               
                               {/* Story */}
                               <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
                                  <h5 className="font-bold text-amber-800 mb-2 flex items-center gap-2 text-sm">
                                     <Lightbulb size={16}/> 趣味故事
                                  </h5>
                                  <p className="text-amber-700 text-sm italic">
                                     “<SafeRender content={studyGuide.story} />”
                                  </p>
                               </div>

                               {/* Examples */}
                               <div>
                                  <h5 className="font-bold text-slate-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wide">
                                     <span className="w-2 h-2 rounded-full bg-green-500"></span> 典型例题
                                  </h5>
                                  <div className="space-y-3">
                                     {studyGuide.examples?.map((ex, i) => (
                                        <div key={i} className="border border-slate-100 rounded-lg p-3 bg-slate-50">
                                           <div className="text-sm font-medium text-slate-800 mb-2">Q: <SafeRender content={ex.question} /></div>
                                           <div className="text-xs text-slate-500 bg-white p-2 rounded border border-slate-100">
                                              <span className="font-bold text-green-600">解析：</span> <SafeRender content={ex.analysis} />
                                           </div>
                                        </div>
                                     ))}
                                  </div>
                               </div>

                               {/* Summary */}
                               <div className="text-center p-3 bg-slate-100 rounded-lg text-slate-600 text-sm font-medium">
                                  💡 记忆口诀：<SafeRender content={studyGuide.summary} />
                               </div>
                            </div>
                            <div className="p-3 bg-slate-50 border-t border-slate-100 text-center flex gap-2 justify-center">
                               <button onClick={() => window.print()} className="text-xs text-blue-600 hover:text-blue-800 underline">
                                  下载讲义 PDF
                               </button>
                               <span className="text-slate-300">|</span>
                               <button onClick={() => setStudyGuide(null)} className="text-xs text-slate-400 hover:text-slate-600 underline">
                                  收起
                               </button>
                            </div>
                         </div>
                      )}
                   </div>
                 )}

                 {/* Teaching Objectives - Ensure this is scrollable */}
                 <div className="pb-4">
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                      <Target size={18} className="text-purple-500"/> 教学目标
                    </h4>
                    <ul className="list-disc list-inside text-slate-600 space-y-2 text-sm pl-2 marker:text-purple-300">
                       <li>理解该数学概念的本质意义，构建底层数理逻辑。</li>
                       <li>能够将该概念应用于解决简单的实际问题，实现知识迁移。</li>
                       <li>建立与高阶数学思想（如{selectedNode.tags?.[0] || '代数思维'}）的联系，为未来学习铺路。</li>
                    </ul>
                 </div>

                 {selectedNode.tags && (
                   <div className="pb-8">
                     <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                       <Lightbulb size={18} className="text-amber-500"/> 升维思考
                     </h4>
                     <div className="flex flex-wrap gap-2">
                       {selectedNode.tags.map(t => (
                         <span key={t} className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium border border-amber-100">{t}</span>
                       ))}
                     </div>
                   </div>
                 )}
              </div>
              
              {/* Modal Footer (Fixed) */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end flex-shrink-0">
                 <button onClick={handleCloseModal} className="px-6 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm shadow-sm transition-all hover:border-slate-300">
                   关闭
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const NodeCard: React.FC<{node: LearningNode, onClick: () => void}> = ({node, onClick}) => {
    const isCompleted = node.status === 'completed';
    const isActive = node.status === 'active';
    
    return (
      <div className="relative pl-8 animate-fade-in mb-6">
        <div className={`absolute -left-[9px] top-6 w-4 h-4 rounded-full border-2 z-10
          ${isCompleted ? 'bg-green-500 border-green-500' : isActive ? 'bg-blue-500 border-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.2)]' : 'bg-white border-slate-300'}`}>
        </div>

        <div 
          onClick={onClick}
          className={`group relative p-5 rounded-xl border transition-all duration-200 cursor-pointer
          ${isActive ? 'border-blue-200 bg-white shadow-md transform scale-[1.01]' : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm'}`}
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                 <span className="text-xs font-bold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
                  {node.level}
                </span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border
                  ${node.category === 'Algebra' ? 'bg-purple-50 text-purple-700 border-purple-100' : 
                    node.category === 'Geometry' ? 'bg-teal-50 text-teal-700 border-teal-100' : 
                    'bg-gray-50 text-gray-700 border-gray-100'}`}>
                  {node.category}
                </span>
              </div>
              <h3 className={`font-bold text-lg ${isActive ? 'text-blue-800' : 'text-slate-800'}`}>
                {node.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed line-clamp-2">{node.description}</p>
              
              {node.tags && node.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {node.tags.map((tag, idx) => (
                    <span key={idx} className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            
            <div className="text-slate-400 ml-4 flex-shrink-0">
              {isCompleted && <CheckCircle2 className="text-green-500" size={24} />}
              {isActive && <Circle className="text-blue-500 animate-pulse" size={24} />}
              {node.status === 'locked' && <Lock size={20} className="opacity-50" />}
            </div>
          </div>
        </div>
      </div>
    )
}

export default LearningPath;
