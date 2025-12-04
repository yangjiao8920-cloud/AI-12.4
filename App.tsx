

import React, { useState, createContext, useContext, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserProfile, LearningNode, Mistake, GradingResult, AppContextType, Worksheet, GradedSubmission, LLMConfig } from './types';
import Dashboard from './components/Dashboard';
import LearningPath from './components/LearningPath';
import ExerciseGenerator from './components/ExerciseGenerator';
import MistakeBook from './components/MistakeBook';
import ConfigPage from './components/ConfigPage';
import HomeworkGrader from './components/HomeworkGrader';
import { gradeWorksheetImage } from './services/geminiService';
import { storageService } from './services/storageService';
import { 
  LayoutDashboard, Route as RouteIcon, BookOpen, BookX, ScanLine, Upload, CheckCircle,
  Loader2, ChevronRight, Edit2, History, FileText, Settings, Calendar as CalendarIcon, Camera, X
} from 'lucide-react';

// --- Default Data Generators ---
const defaultProfile: UserProfile = {
  name: "乐乐",
  grade: 2,
  accuracyHistory: [],
  weakPoints: ["应用题（乘法）", "逻辑推理"]
};

const defaultLLMConfig: LLMConfig = {
  provider: 'gemini',
  apiKey: '', 
  modelName: 'gemini-2.5-flash'
};

const generateFullSpiralCurriculum = (): LearningNode[] => {
  // CONFIG: Simulated Date
  const SIMULATED_NOW = new Date(2025, 11, 4); // Dec 4, 2025 (Month is 0-indexed)
  const currentYear = SIMULATED_NOW.getFullYear();
  const currentMonth = SIMULATED_NOW.getMonth() + 1; // 12
  const currentDay = SIMULATED_NOW.getDate(); // 4
  const currentDateStr = `${currentMonth.toString().padStart(2, '0')}-${currentDay.toString().padStart(2, '0')}`;
  
  // Logic: Grade 2 Fall Semester (Sept - Jan).
  // Sept(9), Oct(10), Nov(11), Dec(12), Jan(1).
  
  const curriculumMap = [
    { 
      grade: 1, 
      theme: '数感与集合论基础 (高中集合映射)', 
      quarters: [
        { title: 'Q1: 分类与集合', focus: 'Logic', desc: '对应高中知识：集合的概念、子集、韦恩图、交集与并集初步' },
        { title: 'Q2: 映射与函数萌芽', focus: 'NumberTheory', desc: '对应高中知识：函数的一一对应关系、定义域与值域的具象化' },
        { title: 'Q3: 运算的代数结构', focus: 'Arithmetic', desc: '对应初中知识：加减互逆原理、代数系统的封闭性' },
        { title: 'Q4: 几何拓扑初步', focus: 'Geometry', desc: '对应高中知识：空间点线面关系、闭合曲线与区域（拓扑性质）' }
      ]
    },
    { 
      grade: 2, 
      theme: '变换与代数方程 (初中代数与几何变换)', 
      quarters: [
        { title: 'Q1: 矩阵与乘法原理', focus: 'Arithmetic', desc: '对应高中知识：矩阵乘法思维（行列模型）、排列组合基础' }, // 9-10月
        { title: 'Q2: 等式与线性方程', focus: 'Algebra', desc: '对应初中知识：一元一次方程求解、等式的基本性质、未知数X的引入' }, // 11-12月 (Current Active)
        { title: 'Q3: 刚体运动与对称', focus: 'Geometry', desc: '对应初中知识：图形的平移、旋转、轴对称、中心对称' }, // 1月-3月
        { title: 'Q4: 混合运算逻辑', focus: 'Logic', desc: '对应初中知识：运算优先级、括号的作用（结合律分配律）' } // 4月-6月
      ]
    },
    { 
      grade: 3, 
      theme: '有理数域与函数模型 (高中函数性质)', 
      quarters: [
        { title: 'Q1: 分数与有理数域', focus: 'NumberTheory', desc: '对应初中知识：有理数的定义、数轴上的点、稠密性' },
        { title: 'Q2: 面积积分思想', focus: 'Geometry', desc: '对应高中知识：定积分求面积初步（割补法）、极限逼近' },
        { title: 'Q3: 周期性与模运算', focus: 'NumberTheory', desc: '对应高中知识：三角函数的周期性、同余方程（时钟数学）' },
        { title: 'Q4: 函数黑盒模型', focus: 'Algebra', desc: '对应高中知识：复合函数、反函数概念（输入输出机）' }
      ]
    },
    { 
      grade: 4, 
      theme: '几何公理与数据分布 (高中立体几何与统计)', 
      quarters: [
        { title: 'Q1: 平行与垂直公理', focus: 'Geometry', desc: '对应初中知识：欧几里得几何五大公理、平行线的判定与性质' },
        { title: 'Q2: 统计与正态分布', focus: 'Probability', desc: '对应高中知识：总体与样本、标准差、正态分布曲线（钟形曲线）' },
        { title: 'Q3: 向量与坐标系', focus: 'Algebra', desc: '对应高中知识：平面直角坐标系、平面向量的加减法' },
        { title: 'Q4: 优化与线性规划', focus: 'Logic', desc: '对应高中知识：简单的线性规划问题、统筹方法' }
      ]
    },
    { 
      grade: 5, 
      theme: '数论与微积分初步 (微积分导数)', 
      quarters: [
        { title: 'Q1: 实数完备性', focus: 'NumberTheory', desc: '对应初中知识：无理数的引入、实数的连续性' },
        { title: 'Q2: 体积与切片法', focus: 'Geometry', desc: '对应高中知识：祖暅原理、积分求体积（切片累积）' },
        { title: 'Q3: 质数与加密算法', focus: 'NumberTheory', desc: '对应高中知识：初等数论、同余定理、RSA加密原理' },
        { title: 'Q4: 变化率与导数', focus: 'Calculus', desc: '对应高中知识：瞬时速度、切线斜率、导数的几何意义' }
      ]
    },
    { 
      grade: 6, 
      theme: '不确定性与逻辑证明 (大学预科)', 
      quarters: [
        { title: 'Q1: 相似与分形几何', focus: 'Geometry', desc: '对应初中知识：相似三角形判定；对应大学知识：分形维数' },
        { title: 'Q2: 极限与无穷级数', focus: 'Calculus', desc: '对应高中知识：数列极限、无穷几何级数求和（芝诺悖论）' },
        { title: 'Q3: 条件概率与贝叶斯', focus: 'Probability', desc: '对应高中知识：条件概率公式、全概率公式、贝叶斯推断' },
        { title: 'Q4: 形式逻辑证明', focus: 'Logic', desc: '对应高中知识：充分必要条件、反证法、数学归纳法' }
      ]
    }
  ];

  return curriculumMap.map(yearPlan => {
    // Determine active status based on Grade 2
    const isPastYear = yearPlan.grade < 2;
    const isCurrentYear = yearPlan.grade === 2;
    const isFutureYear = yearPlan.grade > 2;
    
    return {
      id: `y${yearPlan.grade}`,
      title: `${yearPlan.grade}年级：${yearPlan.theme}`,
      description: yearPlan.theme,
      category: 'Algebra',
      status: isPastYear ? 'completed' : isCurrentYear ? 'active' : 'locked',
      level: `${yearPlan.grade}年级`,
      planType: 'year' as const,
      children: yearPlan.quarters.map((q, idx) => {
        const qNum = idx + 1;
        
        let qStatus: 'locked' | 'active' | 'completed' = 'locked';
        if (isPastYear) qStatus = 'completed';
        if (isFutureYear) qStatus = 'locked';
        if (isCurrentYear) {
            if (qNum === 1) qStatus = 'completed'; // Sept-Oct
            if (qNum === 2) qStatus = 'active';    // Nov-Dec-Jan
            if (qNum > 2) qStatus = 'locked';      // Feb onwards
        }

        let monthList: number[] = [];
        if (qNum === 1) monthList = [9, 10];
        if (qNum === 2) monthList = [11, 12, 1];
        if (qNum === 3) monthList = [2, 3, 4];
        if (qNum === 4) monthList = [5, 6, 7, 8];

        const months: LearningNode[] = monthList.map((mNum, mIdx) => {
             let mStatus: 'locked' | 'active' | 'completed' = 'locked';
             if (qStatus === 'completed') mStatus = 'completed';
             if (qStatus === 'locked') mStatus = 'locked';
             if (qStatus === 'active') {
                 if (mNum === 11) mStatus = 'completed';
                 if (mNum === 12) mStatus = 'active';
                 if (mNum === 1) mStatus = 'locked';
             }

             const weeks: LearningNode[] = [];
             
             if (mStatus === 'active') {
                 for(let w = 1; w <= 4; w++) {
                     const isCurrentWeek = w === 1; 
                     const wStatus = isCurrentWeek ? 'active' : (w < 1 ? 'completed' : 'locked');
                     
                     const days: LearningNode[] = [];
                     
                     if (isCurrentWeek) {
                         const dayLabels = ['周一','周二','周三','周四','周五','周六','周日'];
                         const weekStartDay = (w - 1) * 7 + 1; 
                         
                         for(let d=0; d<7; d++) {
                             const currentDayNum = weekStartDay + d;
                             const dateStr = `12-${currentDayNum.toString().padStart(2,'0')}`;
                             const isToday = currentDayNum === currentDay; 
                             const dStatus = currentDayNum < currentDay ? 'completed' : (isToday ? 'active' : 'locked');
                             
                             const dailyTopics = [
                                 '方程的定义与天平', '未知数x的意义', '等式的性质(1)', '等式的性质(2)', 
                                 '移项变号法则', '一元一次方程应用', '本周复习与测试'
                             ];
                             const dailyDescs = [
                                 '从天平平衡引入等号概念（代数思维）', '用字母表示数，理解变量（抽象思维）',
                                 '等式两边同时加减同一个数（公理化）', '等式两边同时乘除同一个数（公理化）',
                                 '探索移项的本质：加法的逆运算', '将文字语言转化为数学符号（建模）',
                                 '综合运用所学解决问题'
                             ];

                             days.push({
                                 id: `d-${mNum}-${w}-${d}`,
                                 title: `${dayLabels[d]} (${dateStr})`,
                                 description: dailyDescs[d],
                                 category: d % 2 === 0 ? 'Algebra' : 'Logic',
                                 status: dStatus,
                                 level: dateStr,
                                 planType: 'day' as const,
                                 tags: [dailyTopics[d], '初中代数渗透']
                             });
                         }
                     }

                     weeks.push({
                         id: `w-${mNum}-${w}`,
                         title: `第${w}周：${w===1 ? '一元一次方程基础' : w===2 ? '解复杂方程' : w===3 ? '列方程解应用题' : '单元综合与高阶思维'}`,
                         description: isCurrentWeek ? '本周核心：理解等式的基本性质，建立方程思想。' : '待解锁',
                         category: 'Algebra',
                         status: wStatus,
                         level: `${mNum}月`,
                         planType: 'week' as const,
                         children: days
                     });
                 }
             }

             return {
                id: `m-${mNum}`,
                title: `${mNum}月：${q.desc.split('：')[0]}`,
                description: q.desc,
                category: q.focus as LearningNode['category'],
                status: mStatus,
                level: `${mNum}月`,
                planType: 'month' as const,
                children: weeks
             };
        });

        return {
          id: `y${yearPlan.grade}-q${qNum}`,
          title: q.title,
          description: q.desc,
          category: q.focus as LearningNode['category'],
          status: qStatus,
          level: `Q${qNum}`,
          planType: 'quarter' as const,
          children: months
        };
      })
    } as LearningNode;
  });
};

const defaultPath = generateFullSpiralCurriculum();

const AppContext = createContext<AppContextType | undefined>(undefined);

const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // State initialization with defaults
  const [isLoaded, setIsLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [path, setPath] = useState<LearningNode[]>(defaultPath);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [gradedSubmissions, setGradedSubmissions] = useState<GradedSubmission[]>([]);
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(defaultLLMConfig);

  // Initial Load from Backend
  useEffect(() => {
    const init = async () => {
      try {
        const data = await storageService.fetchAllData();
        if (data) {
          if (data.profile) setProfile(data.profile);
          if (data.path) setPath(data.path);
          if (!data.path) setPath(defaultPath); // Fallback if backend empty

          if (data.mistakes) setMistakes(data.mistakes);
          if (data.worksheets) setWorksheets(data.worksheets);
          if (data.gradedSubmissions) setGradedSubmissions(data.gradedSubmissions);
          if (data.llmConfig) setLLMConfig(data.llmConfig);
        }
      } catch (e) {
        console.error("Failed to load data, using defaults", e);
      } finally {
        setIsLoaded(true);
      }
    };
    init();
  }, []);

  // Persistence Effects
  useEffect(() => { if (isLoaded) storageService.saveProfile(profile); }, [profile, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.savePath(path); }, [path, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveMistakes(mistakes); }, [mistakes, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveWorksheets(worksheets); }, [worksheets, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveGradedSubmissions(gradedSubmissions); }, [gradedSubmissions, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveLLMConfig(llmConfig); }, [llmConfig, isLoaded]);

  const addWorksheet = (ws: Worksheet) => {
    setWorksheets(prev => [ws, ...prev]);
  };

  const deleteWorksheet = (id: string) => {
    setWorksheets(prev => prev.filter(ws => ws.id !== id));
  };

  const addMistakes = (newMistakes: Mistake[]) => {
    setMistakes(prev => [...newMistakes, ...prev]);
  };

  const addGradedSubmission = (submission: GradedSubmission) => {
    setGradedSubmissions(prev => [submission, ...prev]);
  };

  const updateAccuracy = (acc: number) => {
    setProfile(prev => ({
      ...prev,
      accuracyHistory: [...prev.accuracyHistory, { date: new Date().toISOString().split('T')[0], accuracy: acc }]
    }));
  };
  
  const updateProfile = (name: string, grade: number) => {
    setProfile(prev => ({ ...prev, name, grade }));
  };

  const updatePath = (newPath: LearningNode[]) => {
    setPath(newPath);
  };

  const updateLLMConfig = (newConfig: LLMConfig) => {
    setLLMConfig(newConfig);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="animate-spin mb-4" size={48} />
        <p>正在连接数据中心...</p>
        <p className="text-xs text-slate-400 mt-2">Connecting to Backend at port 3001...</p>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ 
      profile, path, mistakes, worksheets, gradedSubmissions, llmConfig,
      addWorksheet, deleteWorksheet, addMistakes, addGradedSubmission, updateAccuracy, updateProfile, updatePath, updateLLMConfig
    }}>
      {children}
    </AppContext.Provider>
  );
};

// --- Calendar Widget Component ---
const SidebarCalendar: React.FC<{ history: { date: string; accuracy: number }[] }> = ({ history }) => {
  const SIMULATED_NOW = new Date(2025, 11, 4);
  
  const year = SIMULATED_NOW.getFullYear();
  const month = SIMULATED_NOW.getMonth(); 
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const currentDay = SIMULATED_NOW.getDate();

  const getDataForDay = (day: number) => {
    const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return history.find(h => h.date === dateStr);
  };

  return (
    <div className="px-6 py-4 border-t border-slate-800">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold text-slate-400 flex items-center gap-1">
          <CalendarIcon size={12}/> 学习打卡 ({year}.{month + 1})
        </h4>
        <span className="text-[10px] text-slate-500">今日: {month + 1}.{currentDay}</span>
      </div>
      
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {['日','一','二','三','四','五','六'].map(d => (
          <div key={d} className="text-[10px] text-slate-600 font-medium">{d}</div>
        ))}
        
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const data = getDataForDay(day);
          
          let bgClass = 'bg-slate-800 text-slate-500 hover:bg-slate-700'; 
          if (data) {
             if (data.accuracy >= 90) bgClass = 'bg-green-500 text-white shadow-sm shadow-green-900/50';
             else if (data.accuracy >= 80) bgClass = 'bg-blue-500 text-white shadow-sm shadow-blue-900/50';
             else bgClass = 'bg-orange-500 text-white';
          }
          const isToday = day === currentDay; 

          return (
            <div 
              key={day} 
              className={`h-6 w-6 rounded-md flex items-center justify-center text-[10px] cursor-default transition-all relative group
                ${bgClass} ${isToday ? 'ring-1 ring-white ring-offset-1 ring-offset-slate-900 font-bold bg-blue-600 text-white' : ''}`}
            >
              {day}
              {data && (
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-slate-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-20 border border-slate-700">
                  {data.accuracy}% 正确率
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { profile, updateProfile } = useContext(AppContext)!;
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editGrade, setEditGrade] = useState(profile.grade);

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={20} />, label: '学情看板' },
    { path: '/path', icon: <RouteIcon size={20} />, label: '学习路径' },
    { path: '/practice', icon: <BookOpen size={20} />, label: '每日培优' }, 
    { path: '/mistakes', icon: <BookX size={20} />, label: '错题本' },
    { path: '/upload', icon: <ScanLine size={20} />, label: '作业批改' },
  ];

  const handleSaveProfile = () => {
    updateProfile(editName, editGrade);
    setIsEditing(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col fixed h-full z-10 no-print shadow-xl text-white">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3 flex-shrink-0">
           <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">∑</div>
           <h1 className="font-bold text-xl tracking-tight text-white">未来数学家</h1>
        </div>
        
        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Profile Card */}
          <div className="p-6">
             <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 relative group">
                {isEditing ? (
                   <div className="space-y-3">
                      <input 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full text-sm bg-slate-700 border border-slate-600 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="姓名"
                      />
                      <select 
                        value={editGrade}
                        onChange={(e) => setEditGrade(Number(e.target.value))}
                        className="w-full text-sm bg-slate-700 border border-slate-600 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {[1,2,3,4,5,6].map(g => <option key={g} value={g}>{g}年级</option>)}
                      </select>
                      <div className="flex gap-2">
                         <button onClick={handleSaveProfile} className="flex-1 bg-blue-600 text-white text-xs py-1 rounded hover:bg-blue-700">保存</button>
                         <button onClick={() => setIsEditing(false)} className="flex-1 bg-slate-600 text-white border border-slate-500 text-xs py-1 rounded hover:bg-slate-700">取消</button>
                      </div>
                   </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-full bg-slate-700 border-2 border-slate-600 shadow-sm flex items-center justify-center text-xl overflow-hidden">
                        👦
                      </div>
                      <div>
                          <h3 className="font-bold text-white">{profile.name}</h3>
                          <p className="text-xs text-slate-400 font-medium bg-slate-900/50 px-2 py-0.5 rounded-full inline-block">
                            {profile.grade}年级 · 深圳
                          </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">本周准确率</span>
                          <span className="font-bold text-blue-400">92%</span>
                        </div>
                        <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-blue-500 h-1.5 rounded-full w-[92%]"></div>
                        </div>
                    </div>
                    <button 
                      onClick={() => setIsEditing(true)}
                      className="absolute top-2 right-2 p-1.5 text-slate-500 hover:text-white hover:bg-slate-700 rounded-full transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Edit2 size={14} />
                    </button>
                  </>
                )}
             </div>
          </div>

          <nav className="px-4 space-y-1 mb-4">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                    ${isActive 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                >
                  <span className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'}>
                    {item.icon}
                  </span>
                  <span className="font-medium text-sm">{item.label}</span>
                  {isActive && <ChevronRight className="ml-auto opacity-50" size={16} />}
                </Link>
              );
            })}
          </nav>
          
          <SidebarCalendar history={profile.accuracyHistory} />

        </div>

        {/* Bottom Settings Link */}
        <div className="p-4 border-t border-slate-800 flex-shrink-0">
          <Link
            to="/config"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
              ${location.pathname === '/config'
                ? 'bg-slate-800 text-white shadow-md' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <span className={location.pathname === '/config' ? 'text-white' : 'text-slate-500 group-hover:text-white'}>
              <Settings size={20} />
            </span>
            <span className="font-medium text-sm">系统配置</span>
          </Link>
          <div className="mt-4 text-[10px] text-center text-slate-600">
             v2.5.0 · 2025.12.04 Version
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 bg-slate-50 h-screen overflow-hidden flex flex-col relative pl-64 transition-all duration-300">
        <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
           {children}
        </div>
      </div>
    </div>
  );
};

const MainRoutes = () => {
  const { profile, path, worksheets, addWorksheet, mistakes, addMistakes, gradedSubmissions, addGradedSubmission, llmConfig, updateLLMConfig, updatePath } = useContext(AppContext)!;
  
  return (
    <Routes>
      <Route path="/" element={<Dashboard profile={profile} />} />
      <Route path="/path" element={<LearningPath nodes={path} />} />
      <Route path="/practice" element={<ExerciseGenerator currentTopic="一元一次方程" worksheets={worksheets} onGenerate={addWorksheet} />} />
      <Route path="/mistakes" element={<MistakeBook mistakes={mistakes} />} />
      <Route path="/upload" element={
        <HomeworkGrader 
          submissions={gradedSubmissions} 
          onAddSubmission={addGradedSubmission} 
          onAddMistakes={addMistakes}
          profile={profile} 
        />
      } />
      <Route path="/config" element={<ConfigPage config={llmConfig} onUpdateConfig={updateLLMConfig} onUpdatePath={updatePath} />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <Layout>
           <MainRoutes />
        </Layout>
      </HashRouter>
    </AppProvider>
  );
};

export default App;