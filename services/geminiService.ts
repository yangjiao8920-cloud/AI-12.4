

import { GoogleGenAI } from "@google/genai";
import { GradingResult, Question, LLMConfig, LearningNode, VisualInfo } from "../types";

// Default Config (Env fallback)
const DEFAULT_GEMINI_KEY = process.env.API_KEY || '';

// --- Helper: Get Configuration ---
const getConfig = (): LLMConfig => {
  try {
    const stored = localStorage.getItem('fm_llm_config');
    if (stored) return JSON.parse(stored);
  } catch (e) {
    console.warn("Failed to load config", e);
  }
  return {
    provider: 'gemini',
    apiKey: DEFAULT_GEMINI_KEY,
    modelName: 'gemini-2.5-flash'
  };
};

// --- Helper: Generic Chat Completion ---
const callLLM = async (systemPrompt: string, userPrompt: string, jsonMode: boolean = true): Promise<string> => {
  const config = getConfig();

  // 1. Google Gemini (via SDK)
  if (config.provider === 'gemini') {
    const apiKey = config.apiKey || DEFAULT_GEMINI_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });
    const modelId = config.modelName || 'gemini-2.5-flash';
    
    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: jsonMode ? "application/json" : "text/plain",
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  } 
  
  // 2. OpenAI / DeepSeek / Custom (via Fetch)
  else {
    const apiKey = config.apiKey;
    const baseUrl = config.baseUrl || (config.provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.deepseek.com/v1');
    const model = config.modelName || (config.provider === 'deepseek' ? 'deepseek-chat' : 'gpt-4o');

    if (!apiKey) throw new Error(`Missing API Key for ${config.provider}`);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          response_format: jsonMode ? { type: "json_object" } : undefined,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error ${response.status}: ${errText}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || "";
    } catch (error) {
      console.error(`${config.provider} API Error:`, error);
      throw error;
    }
  }
};

// --- Helper: Robust String Normalizer ---
// Prevents React Error #31 by converting objects/arrays to strings
const normalizeString = (val: any): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (Array.isArray(val)) return val.map(normalizeString).join(' ');
  if (typeof val === 'object') {
    // Try to extract content from common LLM hallucinated structures
    return val.text || val.content || val.explanation || val.answer || val.value || val.title || JSON.stringify(val);
  }
  return String(val);
};

// --- 1. Generate Questions ---
export const generateWorksheetQuestions = async (topic: string, count: number = 10): Promise<Question[]> => {
  const systemPrompt = `
    你是中国顶尖的小学奥数教练。请为一名深圳的二年级学生（培优水平）出题。
    
    【重要】题目结构要求（共10题）：
    1. **进阶应用 (5题)**: 结合生活场景的应用题或逻辑推理，考察知识迁移能力。难度: advanced。
    2. **深度思考 (3题)**: 奥数思维题，如逆向思维、数形结合、复杂逻辑、染色问题等。难度: deep。
    3. **思维扩展 (2题)**: 跨学科题目（如数学与科学、艺术）或数学史/趣味数学，培养发散性思维。难度: extension。
    
    通用要求：
    1. **【强制】每道题必须配图 (VisualInfo)**：为了帮助孩子理解，每一道题都必须生成 'visualInfo'。
    2. **视觉类型多样化**：
       - 'counting': 必须用于至少 4 道题（数星星、苹果、机器人等），帮助具象化数字。
       - 'geometry': 必须用于至少 2 道题（几何图形、拼接）。
       - 'number_line' 或 'clock': 至少 2 道。
       - 'grid' 或 'balance': 逻辑推理题使用。
    3. **JSON格式**：直接返回 JSON 数组，不要使用 markdown 代码块。确保 'text' 字段是纯字符串。
    
    VisualInfo 指南 (参数 params):
    - 'counting': { item: 'apple'|'star'|'robot'|'car', count: number, label: string }
    - 'geometry': { shape: 'triangle'|'rectangle'|'circle'|'star', color: '#hex', label: string, width: number, height: number }
    - 'clock': { hour: number, minute: number }
    - 'fraction': { numerator: number, denominator: number }
    - 'balance': { left: string, right: string }
    - 'number_line': { start: number, end: number, highlight: number, label: string }
    - 'grid': { rows: number, cols: number, highlightCells: [[row,col],...] }
  `;

  const userPrompt = `
    日期：2025年12月3日
    当前知识点: ${topic}
    请生成 ${count} 道题目，返回纯 JSON 数组格式。
  `;

  try {
    const rawText = await callLLM(systemPrompt, userPrompt, true);
    // Clean markdown code blocks if present
    const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const rawData = JSON.parse(jsonStr);
    
    const questionsArray = Array.isArray(rawData) ? rawData : (rawData.questions || []);

    // Sanitize every field to prevent React crashes
    return questionsArray.map((q: any) => ({
      id: q.id || Math.random().toString(36).substr(2, 9),
      text: normalizeString(q.text),
      type: q.type || 'choice',
      difficulty: q.difficulty || 'advanced',
      options: Array.isArray(q.options) ? q.options.map(normalizeString) : [],
      visualInfo: q.visualInfo ? {
        type: q.visualInfo.type,
        params: q.visualInfo.params ? {
           ...q.visualInfo.params,
           label: normalizeString(q.visualInfo.params.label),
           left: q.visualInfo.params.left ? normalizeString(q.visualInfo.params.left) : undefined,
           right: q.visualInfo.params.right ? normalizeString(q.visualInfo.params.right) : undefined,
        } : {}
      } : undefined
    })) as Question[];

  } catch (error) {
    console.error("Gen Question Error:", error);
    // Return Fallback Data
    return getFallbackQuestions();
  }
};

// --- 2. Grade Worksheet ---
export const gradeWorksheetImage = async (base64Image: string, topic: string, grade: number = 2): Promise<GradingResult> => {
  const config = getConfig();
  
  if (config.provider !== 'gemini') {
    console.warn("Vision grading is optimized for Gemini. Using Text-Only simulation for others.");
    return {
      accuracy: 0,
      mistakes: [],
      feedback: "当前配置的模型不支持或未适配图片批改功能，请切换回 Gemini。",
      suggestion: 'sustain'
    };
  }

  try {
     const apiKey = config.apiKey || DEFAULT_GEMINI_KEY;
     if (!apiKey) throw new Error("Missing Gemini Key");
     
     const ai = new GoogleGenAI({ apiKey });
     const prompt = `
      你是一位资深的小学数学老师。请批改这张${grade}年级学生的练习卷照片。
      当前考察主题: ${topic}。
      
      任务：
      1. 识别图片中的题目和手写答案。
      2. 批改对错，并计算总分（0-100）。
      3. 分析错误原因，区分是计算错误、概念不清还是审题问题。
      4. 给出鼓励性的评语。

      返回JSON格式：{ 
        accuracy: number, 
        feedback: string, 
        suggestion: 'accelerate'|'sustain'|'remedial', 
        mistakes: [ 
          { questionText: string, studentAnswer: string, correctAnswer: string, reason: string, topic: string } 
        ] 
      }
    `;

    const response = await ai.models.generateContent({
      model: config.modelName || 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt }
        ]
      },
      config: { responseMimeType: "application/json" }
    });

    if (response.text) {
      const result = JSON.parse(response.text);
      // Sanitize result
      return {
        accuracy: typeof result.accuracy === 'number' ? result.accuracy : 0,
        feedback: normalizeString(result.feedback),
        suggestion: result.suggestion || 'sustain',
        mistakes: Array.isArray(result.mistakes) ? result.mistakes.map((m: any) => ({
          id: m.id || Math.random().toString(),
          date: new Date().toLocaleDateString(),
          questionText: normalizeString(m.questionText),
          studentAnswer: normalizeString(m.studentAnswer),
          correctAnswer: normalizeString(m.correctAnswer),
          reason: normalizeString(m.reason),
          topic: normalizeString(m.topic || topic),
          sourceImageUrl: base64Image
        })) : []
      };
    }
    throw new Error("No response");
  } catch (error) {
    console.error("Grading Error:", error);
    return { accuracy: 0, mistakes: [], feedback: "AI 识别失败，请确保图片清晰或检查网络配置。", suggestion: 'sustain' };
  }
};

// --- 3. Custom Curriculum Generation ---
export const generateCustomCurriculum = async (profileDescription: string): Promise<LearningNode[]> => {
  const systemPrompt = `
    你是课程设计专家。请根据家长的描述，重新设计小学1-6年级的“螺旋式数学课程体系”。
    必须包含所有小学知识点，并渗透初高中思想（代数、几何、数论、组合）。
    
    返回格式要求：
    JSON数组，包含6个对象（1-6年级），每个年级包含4个季度(quarters)，每个季度包含3个月份(children)。
  `;
  
  const userPrompt = `家长描述：${profileDescription}。请生成完整的JSON课程数据。`;

  try {
    const rawText = await callLLM(systemPrompt, userPrompt, true);
    const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr) as LearningNode[];
  } catch (error) {
    console.error("Curriculum Gen Error:", error);
    throw error;
  }
};

// --- 4. Generate Similar Questions (Remedial) ---
export const generateSimilarQuestions = async (originalQuestion: string, reason: string): Promise<Question[]> => {
    const systemPrompt = `
      你是一位小学数学辅导老师。学生在以下题目上犯了错误，原因为：${reason}。
      请生成 3 道"举一反三"的变式练习题，帮助学生巩固该知识点。
      题目难度应与原题相当或略低，侧重于概念理解。
      
      返回格式：Question JSON数组。包含 visualInfo。确保 text 字段为字符串。
    `;
    const userPrompt = `原题：${originalQuestion}。请生成3道变式题。`;

    try {
        const rawText = await callLLM(systemPrompt, userPrompt, true);
        const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        const rawData = JSON.parse(jsonStr);
        const dataArray = Array.isArray(rawData) ? rawData : [rawData];
        
        return dataArray.map((q: any) => ({
          ...q,
          text: normalizeString(q.text),
          options: Array.isArray(q.options) ? q.options.map(normalizeString) : [],
          visualInfo: q.visualInfo
        })) as Question[];

    } catch (error) {
        console.error("Similar Q Gen Error:", error);
        return getFallbackQuestions().slice(0, 3);
    }
};

// --- 5. Generate Study Guide (Real Courseware) ---
export interface StudyGuide {
  title: string;
  concept: string;
  story: string;
  examples: { question: string, analysis: string }[];
  summary: string;
}

export const generateStudyGuide = async (topic: string): Promise<StudyGuide> => {
  const systemPrompt = `
    你是一位风趣幽默的小学数学名师。请为"${topic}"这个知识点生成一份生动的【学习讲义】。
    对象：小学二年级学生。
    
    【Strict JSON Schema Requirement】:
    Ensure that 'concept', 'story', and 'summary' are SIMPLE STRINGS. Do not use objects (like {title, explanation}) for these fields.
    
    Format:
    {
      "title": "string",
      "concept": "string (plain text explanation)",
      "story": "string (plain text story)",
      "examples": [ { "question": "string", "analysis": "string" }, ... ],
      "summary": "string"
    }
  `;
  const userPrompt = `请生成关于 "${topic}" 的学习讲义。`;

  try {
    const rawText = await callLLM(systemPrompt, userPrompt, true);
    const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const data = JSON.parse(jsonStr);
    
    return {
        title: normalizeString(data.title),
        concept: normalizeString(data.concept),
        story: normalizeString(data.story),
        examples: Array.isArray(data.examples) ? data.examples.map((e: any) => ({
            question: normalizeString(e.question),
            analysis: normalizeString(e.analysis)
        })) : [],
        summary: normalizeString(data.summary)
    } as StudyGuide;

  } catch (error) {
    console.error("Study Guide Gen Error:", error);
    return {
      title: topic,
      concept: "网络繁忙，无法生成概念解释。",
      story: "请检查网络连接。",
      examples: [],
      summary: "暂无数据"
    };
  }
};


// --- Fallback Data ---
const getFallbackQuestions = (): Question[] => [
  { 
    id: '1', 
    text: `【进阶】小明在深圳湾公园放无人机。无人机飞行的轨迹形成了一个长方形（如下图）。如果长是 5米，宽是 3米，它的周长是多少？`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['15米', '16米', '12米', '18米'],
    visualInfo: { type: 'geometry', params: { shape: 'rectangle', width: 5, height: 3, label: '5m x 3m', color: '#bfdbfe' } }
  },
  { 
    id: '2', 
    text: `【进阶】有 5 个苹果，每个苹果代表 2 个人。一共有多少人？`, 
    type: 'calculation',
    difficulty: 'advanced',
    visualInfo: { type: 'counting', params: { item: 'apple', count: 5, label: 'x 2' } }
  },
  { 
    id: '3', 
    text: `【进阶】现在是下午 3:30，小红开始做作业，做了一个小时。作业做完时是几点？`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['4:00', '4:30', '5:00', '5:30'],
    visualInfo: { type: 'clock', params: { hour: 4, minute: 30 } }
  },
  { 
    id: '4', 
    text: `【进阶】观察下面的数轴。如果小企鹅站在 0 的位置，向右跳了 3 格，又向左跳了 1 格，它现在在哪里？`, 
    type: 'calculation',
    difficulty: 'advanced',
    visualInfo: { type: 'number_line', params: { start: 0, end: 10, highlight: 2, label: '?' } }
  },
  { 
    id: '5', 
    text: `【进阶】数一数，下图中有多少颗星星？如果再加 3 颗是多少？`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['8', '10', '11', '12'],
    visualInfo: { type: 'counting', params: { item: 'star', count: 8, label: '+3 = ?' } }
  },
  { 
    id: '6', 
    text: `【深度】把一根木头锯成 4 段需要 12 分钟。如果锯成 6 段需要多少分钟？（假设锯每次时间相同）`, 
    type: 'choice',
    difficulty: 'deep',
    options: ['16分钟', '18分钟', '20分钟', '24分钟'],
    visualInfo: { type: 'number_line', params: { start: 0, end: 6, highlight: 4, label: '段数' } }
  },
  { 
    id: '7', 
    text: `【深度】简单的逻辑推理：A、B、C 三人赛跑。A 说：“我不是第一。” B 说：“我是第二。” C 说：“我不跑最后。” 请问第一名是谁？`, 
    type: 'choice',
    difficulty: 'deep',
    options: ['A', 'B', 'C'],
    visualInfo: { type: 'grid', params: { rows: 1, cols: 3, highlightCells: [] } }
  },
  {
    id: '8',
    text: `【深度】天平左边有 3 个积木，右边有 1 个积木和 10g 的砝码，天平刚好平衡。一个积木重多少克？`, 
    type: 'word',
    difficulty: 'deep',
    visualInfo: { type: 'balance', params: { left: '3个积木', right: '1个积木 + 10g' } }
  },
  {
    id: '9',
    text: `【扩展】定义新运算：a ⊕ b = a + b + a × b。求 2 ⊕ 3 的值。`, 
    type: 'calculation',
    difficulty: 'extension',
    visualInfo: { type: 'grid', params: { rows: 2, cols: 2, highlightCells: [[0,0],[1,1]] } }
  },
  {
    id: '10',
    text: `【扩展】鸡兔同笼，共有头 10 个，脚 28 只。问鸡和兔各有多少只？`, 
    type: 'word',
    difficulty: 'extension',
    visualInfo: { type: 'geometry', params: { shape: 'circle', color: '#fcd34d', label: '10个头' } }
  }
];