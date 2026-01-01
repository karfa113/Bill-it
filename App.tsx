import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import { 
  Plus, 
  LayoutDashboard, 
  Receipt, 
  PieChart, 
  Trash2, 
  Send,
  X,
  FileText,
  CreditCard,
  ShoppingBag,
  Info,
  Sun,
  Moon,
  Share2,
  CheckCircle2,
  Circle,
  Search,
  Zap,
  RefreshCw,
  TrendingUp,
  Target,
  Brain,
  Mail,
  MessageSquare,
  Loader2,
  Download,
  Image as ImageIcon
} from 'lucide-react';
import { Expense, ExpenseCategory, BillRecipient } from './types';
import { geminiService } from './services/geminiService';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { toPng, toBlob } from 'html-to-image';

// --- Memoized Components for Performance ---

const Header = memo(({ title, isDarkMode, onToggleDarkMode, logo }: { title: string, isDarkMode: boolean, onToggleDarkMode: () => void, logo: string | null }) => (
  <div className="w-full bg-white/95 dark:bg-slate-950/95 sticky top-0 z-30 border-b border-gray-100 dark:border-slate-900 backdrop-blur-md">
    <header className="max-w-md mx-auto px-5 py-3 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg overflow-hidden shrink-0">
          {logo ? (
            <img src={logo} alt="Logo" className="w-full h-full object-cover" />
          ) : (
            <CreditCard size={20} />
          )}
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold text-gray-900 dark:text-slate-100 tracking-tight leading-none truncate">{title}</h1>
          <p className="text-[8px] font-black text-indigo-500 uppercase tracking-widest mt-0.5">Automated Billing</p>
        </div>
      </div>
      <button 
        onClick={onToggleDarkMode}
        className="w-9 h-9 rounded-xl bg-gray-50 dark:bg-slate-900 flex items-center justify-center text-gray-600 dark:text-slate-400 border border-gray-100 dark:border-slate-800 active:scale-90 transition-transform"
      >
        {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  </div>
));

const TabButton = memo(({ active, icon: Icon, label, onClick }: { active: boolean, icon: any, label: string, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center space-y-1 px-4 transition-all duration-200 active:scale-95 ${
      active ? 'text-indigo-600 dark:text-indigo-400' : 'text-black dark:text-white'
    }`}
  >
    <Icon size={18} strokeWidth={active ? 2.5 : 2} className={active ? '' : 'opacity-60'} />
    <span className={`text-[8px] font-black uppercase tracking-wider ${active ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
  </button>
));

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'billing' | 'intelligence'>('dashboard');
  const [appLogo, setAppLogo] = useState<string | null>(() => {
    try { return localStorage.getItem('billit_logo'); } catch { return null; }
  });
  
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem('billit_expenses');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('billit_dark_mode');
      return saved !== null ? JSON.parse(saved) : true;
    } catch { return true; }
  });

  const [monthlyBudget, setMonthlyBudget] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('billit_budget');
      return saved ? Number(saved) : 50000;
    } catch { return 50000; }
  });

  const [detailedAudit, setDetailedAudit] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  
  // Form State
  const [newName, setNewName] = useState('');
  const [newQuantity, setNewQuantity] = useState(1);
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>(ExpenseCategory.FOOD);

  // Billing State
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [recipient, setRecipient] = useState<BillRecipient>(() => {
    try {
      const saved = localStorage.getItem('billit_recipient');
      if (!saved) return { name: '', email: '', phone: '' };
      return JSON.parse(saved);
    } catch { return { name: '', email: '', phone: '' }; }
  });
  const [isGeneratingBill, setIsGeneratingBill] = useState(false);
  
  // Specific loading state for share intents
  const [exportingIntent, setExportingIntent] = useState<'download' | null>(null);

  const [selectedExpenseIds, setSelectedExpenseIds] = useState<Set<string>>(new Set());
  const [billId, setBillId] = useState('');

  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!appLogo) generateLogo();
  }, []);

  const generateLogo = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: "A sleek minimalist vector logo for a billing app named 'Bill It', primary color indigo, clean sharp lines." }]
        },
        config: { imageConfig: { aspectRatio: "1:1" } }
      });
      
      if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const b64 = `data:image/png;base64,${part.inlineData.data}`;
            setAppLogo(b64);
            localStorage.setItem('billit_logo', b64);
            break;
          }
        }
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => { localStorage.setItem('billit_expenses', JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem('billit_budget', monthlyBudget.toString()); }, [monthlyBudget]);
  useEffect(() => { localStorage.setItem('billit_recipient', JSON.stringify(recipient)); }, [recipient]);

  useEffect(() => {
    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('billit_dark_mode', JSON.stringify(isDarkMode));
  }, [isDarkMode]);

  useEffect(() => {
    if (expenses.length > 0 && activeTab === 'dashboard') {
      const timer = setTimeout(async () => {
        const insight = await geminiService.getMonthlySummary(expenses);
        setAiInsight(insight || "Analysis complete.");
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [expenses, activeTab]);

  const runDetailedAudit = async () => {
    if (expenses.length === 0) return;
    setIsAuditing(true);
    const audit = await geminiService.getDetailedAudit(expenses, monthlyBudget);
    setDetailedAudit(audit);
    setIsAuditing(false);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPrice) return;
    const newExpense: Expense = {
      id: crypto.randomUUID(),
      name: newName,
      quantity: Number(newQuantity),
      price: Number(newPrice),
      date: new Date().toISOString(),
      category: newCategory
    };
    setExpenses(prev => [newExpense, ...prev]);
    setNewName('');
    setNewQuantity(1);
    setNewPrice('');
    setIsAddModalOpen(false);
  };

  const deleteExpense = (id: string) => setExpenses(prev => prev.filter(e => e.id !== id));

  const totalSpent = useMemo(() => expenses.reduce((sum, exp) => sum + (exp.price * exp.quantity), 0), [expenses]);

  const chartData = useMemo(() => {
    const cats = Object.values(ExpenseCategory) as ExpenseCategory[];
    return cats.map(cat => {
      const total = expenses
        .filter(e => e.category === cat)
        .reduce((sum, e) => sum + (e.price * e.quantity), 0);
      return { name: cat.split(' ')[0], value: total };
    }).filter(d => d.value > 0);
  }, [expenses]);

  const expensesGroupedByMonth = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    expenses.forEach(exp => {
      const key = new Date(exp.date).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(exp);
    });
    return groups;
  }, [expenses]);

  const generateBill = () => {
    if (selectedExpenseIds.size === 0) return;
    setIsGeneratingBill(true);
    setBillId('B' + Math.random().toString(36).substring(2, 8).toUpperCase());
    setTimeout(() => {
      setIsGeneratingBill(false);
      setIsBillModalOpen(true);
    }, 600);
  };

  const selectedTotal = useMemo(() => {
    return expenses.filter(e => selectedExpenseIds.has(e.id)).reduce((sum, e) => sum + (e.price * e.quantity), 0);
  }, [expenses, selectedExpenseIds]);

  const handleDownloadBill = async () => {
    if (!receiptRef.current || exportingIntent) return;
    
    setExportingIntent('download');
    try {
      const options = {
        backgroundColor: '#ffffff',
        pixelRatio: 2, // Higher pixel ratio for better quality
        quality: 1,
        filter: (node: any) => node.tagName !== 'LINK',
        // Important: ensure no scrolling is present on the ref element itself
        style: {
          transform: 'scale(1)',
          overflow: 'visible',
          height: 'auto',
          maxHeight: 'none',
        }
      };

      const dataUrl = await toPng(receiptRef.current, options);
      const link = document.createElement('a');
      link.download = `Bill-${billId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) { 
      console.error("Download failed:", err);
      alert("Failed to capture bill image. Please try again or take a screenshot."); 
    }
    finally { setExportingIntent(null); }
  };

  const COLORS = ['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b'];

  return (
    <div className="w-full min-h-screen bg-gray-50 dark:bg-slate-950 flex flex-col transition-colors duration-200">
      <Header title="Bill It" isDarkMode={isDarkMode} onToggleDarkMode={() => setIsDarkMode(!isDarkMode)} logo={appLogo} />

      <main className="flex-1 w-full max-w-md mx-auto px-5 pt-5 pb-40 space-y-6 overflow-x-hidden">
        {activeTab === 'dashboard' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-slate-900 dark:bg-indigo-950 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
              <div className="relative z-10 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white/40 text-[9px] font-bold uppercase tracking-wider">Monthly Ledger</p>
                    <h2 className="text-2xl font-black">₹{totalSpent.toLocaleString('en-IN')}</h2>
                  </div>
                  <button onClick={generateLogo} className="p-1.5 bg-white/10 rounded-lg text-white/60 active:rotate-180 transition-transform"><RefreshCw size={14} /></button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => <div key={i} className="w-7 h-7 rounded-full border-2 border-slate-900 overflow-hidden bg-slate-800"><img src={`https://picsum.photos/seed/${i + 50}/64`} alt="user" className="w-full h-full object-cover" /></div>)}
                  </div>
                  <button onClick={() => setIsAddModalOpen(true)} className="bg-indigo-600 p-2.5 rounded-xl shadow-lg active:scale-90 transition-transform"><Plus size={18} strokeWidth={3} /></button>
                </div>
              </div>
            </div>
            {aiInsight && (
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm flex items-start space-x-3 mt-6">
                <div className="bg-indigo-50 dark:bg-indigo-900/20 p-2 rounded-lg text-indigo-600 shrink-0"><Info size={16} /></div>
                <div className="min-w-0">
                  <h4 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">AI Analyst</h4>
                  <p className="text-[11px] text-gray-600 dark:text-slate-400 mt-0.5 leading-relaxed font-medium">{aiInsight}</p>
                </div>
              </div>
            )}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-gray-100 dark:border-slate-800 shadow-sm mt-6">
              <h3 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-4">Category Heatmap</h3>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -35, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#1e293b" : "#f1f5f9"} />
                    <XAxis dataKey="name" tick={{ fontSize: 8, fontWeight: 700, fill: isDarkMode ? '#64748b' : '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 8, fill: '#cbd5e1' }} />
                    <Tooltip cursor={{ fill: isDarkMode ? '#1e293b' : '#f8fafc', radius: 4 }} contentStyle={{ borderRadius: '8px', border: 'none', backgroundColor: '#0f172a' }} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={20} animationDuration={600}>
                      {chartData.map((e, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-3 animate-in fade-in duration-300">
            <h3 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-1">Transaction Vault</h3>
            {expenses.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-gray-100 dark:border-slate-800">
                <Search className="mx-auto text-gray-200 dark:text-slate-800 mb-2" size={32} />
                <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest">Vault Empty</p>
              </div>
            ) : (
              expenses.map(expense => (
                <div key={expense.id} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-gray-50 dark:border-slate-900 flex items-center justify-between shadow-sm">
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 ${getCategoryColorCompact(expense.category)}`}>{getCategoryIconCompact(expense.category)}</div>
                    <div className="truncate">
                      <h4 className="text-[12px] font-bold text-gray-900 dark:text-slate-100 truncate leading-tight">{expense.name}</h4>
                      <p className="text-[8px] text-gray-400 font-medium uppercase">{expense.category}</p>
                    </div>
                  </div>
                  <div className="text-right flex items-center space-x-3 ml-2 shrink-0">
                    <p className="text-[13px] font-black text-gray-900 dark:text-slate-100">₹{(expense.price * expense.quantity).toFixed(0)}</p>
                    <button onClick={() => deleteExpense(expense.id)} className="p-1.5 text-rose-400 active:scale-75 transition-transform"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <h3 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-1">Billing Console</h3>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-3">
              <input placeholder="Client Name" className="w-full bg-gray-50 dark:bg-slate-950 rounded-lg px-3 py-2 text-[11px] font-bold text-gray-900 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500 transition-shadow" value={recipient.name} onChange={e => setRecipient({...recipient, name: e.target.value})} />
              <input placeholder="Client Email" className="w-full bg-gray-50 dark:bg-slate-950 rounded-lg px-3 py-2 text-[11px] font-bold text-gray-900 dark:text-slate-100 focus:ring-1 focus:ring-indigo-500" value={recipient.email} onChange={e => setRecipient({...recipient, email: e.target.value})} />
            </div>
            {Object.entries(expensesGroupedByMonth).map(([month, monthItems]) => (
              <div key={month} className="space-y-2">
                <p className="text-[10px] font-bold text-gray-900 dark:text-slate-100 px-1 mt-4">{month}</p>
                {monthItems.map(item => (
                  <div key={item.id} onClick={() => setSelectedExpenseIds(prev => { const n = new Set(prev); if (n.has(item.id)) n.delete(item.id); else n.add(item.id); return n; })} className={`bg-white dark:bg-slate-900 p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center active:scale-98 ${selectedExpenseIds.has(item.id) ? 'border-indigo-600 bg-indigo-50/20 dark:bg-indigo-900/30' : 'border-gray-100 dark:border-slate-800'}`}>
                    <div className="flex items-center space-x-3">
                      {selectedExpenseIds.has(item.id) ? <CheckCircle2 className="text-indigo-600" size={16} /> : <Circle className="text-gray-200 dark:text-slate-800" size={16} />}
                      <span className="text-[12px] font-bold text-gray-900 dark:text-slate-100">{item.name}</span>
                    </div>
                    <span className="text-[12px] font-black text-gray-900 dark:text-slate-100">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'intelligence' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <h3 className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-1">Intelligence Hub</h3>
            <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden">
              <div className="relative z-10">
                <p className="text-white/60 text-[9px] font-bold uppercase mb-1">Budget Tracker</p>
                <div className="flex justify-between items-end mb-2">
                  <h2 className="text-2xl font-black">₹{totalSpent.toLocaleString()} <span className="text-xs font-medium text-white/50">/ ₹{monthlyBudget.toLocaleString()}</span></h2>
                  <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">{Math.min(100, Math.round((totalSpent/monthlyBudget)*100))}%</span>
                </div>
                <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white transition-all duration-700 ease-out" style={{ width: `${Math.min(100, (totalSpent/monthlyBudget)*100)}%` }}></div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
                <TrendingUp size={16} className="text-indigo-500 mb-2" />
                <h4 className="text-[9px] font-bold text-gray-400 uppercase mb-1">Daily Avg</h4>
                <p className="text-lg font-black text-gray-900 dark:text-slate-100">₹{(totalSpent / 30).toFixed(0)}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm">
                <Target size={16} className="text-emerald-500 mb-2" />
                <h4 className="text-[9px] font-bold text-gray-400 uppercase mb-1">Set Goal</h4>
                <input type="number" step="1000" className="w-full bg-transparent border-none p-0 text-lg font-black text-gray-900 dark:text-slate-100 focus:ring-0" value={monthlyBudget} onChange={e => setMonthlyBudget(Number(e.target.value))} />
              </div>
            </div>

            <div className="bg-slate-900 dark:bg-indigo-950/40 rounded-2xl p-5 border border-indigo-500/20 shadow-inner">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Brain size={18} className="text-indigo-400" />
                  <span className="text-[10px] font-black text-white uppercase tracking-widest">AI Audit System</span>
                </div>
                <button onClick={runDetailedAudit} disabled={isAuditing} className={`p-2 rounded-lg bg-indigo-600 text-white shadow-lg ${isAuditing ? 'animate-pulse' : 'active:scale-95 transition-transform'}`}>
                  {isAuditing ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                </button>
              </div>
              {detailedAudit ? (
                <div className="space-y-4">
                  <pre className="text-[11px] text-indigo-100/90 whitespace-pre-wrap font-sans leading-relaxed tracking-tight">{detailedAudit}</pre>
                </div>
              ) : (
                <div className="text-center py-6">
                  <p className="text-[10px] text-indigo-200/30 font-bold uppercase tracking-widest">Run audit to reveal financial health</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      
      {activeTab === 'billing' && (
        <div className="fixed bottom-32 left-0 right-0 z-40 px-5 max-w-md mx-auto">
          <button onClick={generateBill} disabled={selectedExpenseIds.size === 0 || isGeneratingBill} className={`w-full py-4 rounded-xl font-bold text-[11px] flex items-center justify-center space-x-2 transition-all shadow-2xl tracking-widest ${selectedExpenseIds.size > 0 && !isGeneratingBill ? 'bg-indigo-600 text-white active:scale-95' : 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-slate-600'}`}>
            <Send size={14} />
            <span>{isGeneratingBill ? 'PROCESSING...' : `PREVIEW BILL (${selectedExpenseIds.size})`}</span>
          </button>
        </div>
      )}

      <footer className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-gray-100 dark:border-slate-900 pb-8 z-40 transition-colors">
        <div className="max-w-md mx-auto flex items-center justify-between px-6 py-2">
          <TabButton active={activeTab === 'dashboard'} icon={LayoutDashboard} label="Home" onClick={() => setActiveTab('dashboard')} />
          <TabButton active={activeTab === 'history'} icon={Receipt} label="Vault" onClick={() => setActiveTab('history')} />
          <div className="relative -mt-10 shrink-0">
            <button onClick={() => setIsAddModalOpen(true)} className="bg-indigo-600 text-white p-4 rounded-full shadow-2xl active:scale-90 transition-all border-[4px] border-white dark:border-slate-950">
              <Plus size={26} strokeWidth={3} />
            </button>
          </div>
          <TabButton active={activeTab === 'billing'} icon={PieChart} label="Bill" onClick={() => setActiveTab('billing')} />
          <TabButton active={activeTab === 'intelligence'} icon={Zap} label="Insight" onClick={() => setActiveTab('intelligence')} />
        </div>
      </footer>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)}></div>
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-t-3xl p-6 relative z-10 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="w-12 h-1.5 bg-gray-100 dark:bg-slate-800 rounded-full mx-auto mb-6"></div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight">New Record</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 p-1"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <input required placeholder="Item Description" className="w-full bg-gray-50 dark:bg-slate-950 border-none rounded-xl px-4 py-3 text-[13px] font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500" value={newName} onChange={e => setNewName(e.target.value)} />
              <div className="grid grid-cols-2 gap-4">
                <input required type="number" placeholder="Qty" className="w-full bg-gray-50 dark:bg-slate-950 border-none rounded-xl px-4 py-3 text-[13px] font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500" value={newQuantity} onChange={e => setNewQuantity(Number(e.target.value))} />
                <input required type="number" placeholder="Price (₹)" className="w-full bg-gray-50 dark:bg-slate-950 border-none rounded-xl px-4 py-3 text-[13px] font-bold text-gray-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500" value={newPrice} onChange={e => setNewPrice(e.target.value)} />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {Object.values(ExpenseCategory).slice(0, 4).map(cat => (
                  <button key={cat} type="button" onClick={() => setNewCategory(cat)} className={`py-2 rounded-lg text-[8px] font-black border transition-all ${newCategory === cat ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 text-gray-400'}`}>
                    {cat.split(' ')[0]}
                  </button>
                ))}
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black text-[11px] tracking-widest mt-2 shadow-xl active:scale-95 transition-all">COMMIT TO RECORD</button>
            </form>
          </div>
        </div>
      )}

      {isBillModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md" onClick={() => setIsBillModalOpen(false)}></div>
          <div className="bg-white w-full max-w-sm rounded-2xl relative z-10 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200">
            {/* BILL RECEIPT SCROLLABLE CONTAINER */}
            <div className="overflow-y-auto max-h-[70vh] bg-white border-b border-gray-100">
              {/* THE CAPTURE AREA (TARGET OF REF) */}
              <div ref={receiptRef} className="px-8 py-10 text-gray-800 font-sans bg-white min-h-full">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">YOUR BILL INFORMATION:</p>
                
                <div className="grid grid-cols-2 gap-x-8 gap-y-6 mb-10 pb-6 border-b border-gray-100">
                  <div className="space-y-1">
                    <p className="text-[12px] font-black text-black">Billing ID:</p>
                    <p className="text-[11px] text-gray-600 font-medium break-all">{billId}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[12px] font-black text-black">Bill To:</p>
                    <p className="text-[11px] text-indigo-600 font-bold break-all">{recipient.email || recipient.name || 'Valued Customer'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[12px] font-black text-black">Billing Date:</p>
                    <p className="text-[11px] text-gray-600 font-medium">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[12px] font-black text-black">Source:</p>
                    <p className="text-[11px] text-gray-600 font-medium">Bill It</p>
                  </div>
                </div>

                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">HERE'S WHAT YOU BILLED:</p>
                
                <div className="space-y-4 mb-10">
                  <div className="flex justify-between items-center bg-gray-50 p-2 text-[10px] font-black text-black rounded">
                    <span className="w-1/2">Description</span>
                    <span className="w-1/4 text-center">Qty</span>
                    <span className="w-1/4 text-right">Price</span>
                  </div>
                  {expenses.filter(e => selectedExpenseIds.has(e.id)).map(item => (
                    <div key={item.id} className="flex justify-between items-center text-[11px] border-b border-gray-50 pb-2 px-2">
                      <span className="w-1/2 font-bold text-black truncate pr-1">{item.name}</span>
                      <span className="w-1/4 text-center text-gray-500 font-medium">x{item.quantity}</span>
                      <span className="w-1/4 text-right font-black text-black">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col items-end pt-5">
                  <div className="flex justify-end space-x-12 items-baseline">
                    <span className="text-[12px] font-bold text-gray-400 uppercase tracking-widest">TOTAL:</span>
                    <span className="text-[18px] font-black text-black">₹{selectedTotal.toLocaleString('en-IN')} INR</span>
                  </div>
                </div>

                <div className="mt-12 text-center border-t border-gray-100 pt-6">
                  <p className="text-[9px] text-gray-400 font-medium">Please keep a copy of this receipt for your records.</p>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS SIMPLIFIED TO DOWNLOAD ONLY */}
            <div className="p-4 bg-gray-50 flex flex-col gap-2">
              <button 
                onClick={handleDownloadBill}
                disabled={exportingIntent !== null}
                className="w-full py-5 bg-indigo-600 text-white rounded-xl text-[12px] font-black flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-all disabled:opacity-70"
              >
                {exportingIntent === 'download' ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                <span>DOWNLOAD BILL</span>
              </button>
              <button 
                onClick={() => setIsBillModalOpen(false)} 
                className="w-full py-4 bg-gray-200 text-gray-600 rounded-xl text-[11px] font-black flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <X size={16} />
                <span>CANCEL</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- Utils ---
function getCategoryColorCompact(category: ExpenseCategory) {
  switch (category) {
    case ExpenseCategory.FOOD: return 'bg-orange-500';
    case ExpenseCategory.TRANSPORT: return 'bg-blue-500';
    case ExpenseCategory.GROCERIES: return 'bg-emerald-500';
    case ExpenseCategory.SHOPPING: return 'bg-rose-500';
    case ExpenseCategory.UTILITIES: return 'bg-amber-500';
    case ExpenseCategory.HEALTH: return 'bg-cyan-500';
    case ExpenseCategory.ENTERTAINMENT: return 'bg-indigo-500';
    default: return 'bg-slate-500';
  }
}

function getCategoryIconCompact(category: ExpenseCategory) {
  switch (category) {
    case ExpenseCategory.FOOD: return <ShoppingBag size={14} />;
    case ExpenseCategory.TRANSPORT: return <CreditCard size={14} />;
    case ExpenseCategory.GROCERIES: return <Receipt size={14} />;
    case ExpenseCategory.SHOPPING: return <ShoppingBag size={14} />;
    case ExpenseCategory.UTILITIES: return <CreditCard size={14} />;
    case ExpenseCategory.HEALTH: return <Info size={14} />;
    case ExpenseCategory.ENTERTAINMENT: return <PieChart size={14} />;
    default: return <FileText size={14} />;
  }
}

export default App;