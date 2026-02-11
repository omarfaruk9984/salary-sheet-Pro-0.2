
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import * as htmlToImage from 'html-to-image';
import { Language, SalarySettings, DayRecord, MonthData, AppState } from './types';
import { TRANSLATIONS, DAYS_EN, DAYS_BN } from './constants';

const STORAGE_KEY = 'salary_sheet_pro_v3_data';

const DEFAULT_SETTINGS: SalarySettings = {
  baseSalary: 15638,
  otRate: 84.52,
  attendanceBonus: 850,
  tiffinBill: 50,
  nightBill: 80,
  extraNightBill: 100,
};

const Icons = {
  Salary: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="M17.3 17.3l.01.01"/>
    </svg>
  ),
  Bonus: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>
    </svg>
  ),
  Clock: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  OTPayment: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  Bills: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-white">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  FileInvoice: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  )
};

const vibrate = (duration = 20) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(duration);
  }
};

const LiveClock: React.FC<{ language: Language }> = ({ language }) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = now.toLocaleTimeString(language === Language.EN ? 'en-US' : 'bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  const dateString = now.toLocaleDateString(language === Language.EN ? 'en-US' : 'bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="mt-2 flex justify-end no-print">
      <div className="narrow-rgb-container min-w-[130px]">
        <div className="narrow-rgb-inner px-3 py-1.5 flex flex-col items-center">
          <span className="text-xl font-black tracking-tight text-white leading-none">
            {timeString}
          </span>
          <div className="h-[1px] w-full bg-white/20 my-1"></div>
          <span className="text-[10px] font-bold text-blue-100 tracking-wider">
            {dateString}
          </span>
        </div>
      </div>
    </div>
  );
};

const HolidayCell: React.FC<{ 
  value: string; 
  isFriday: boolean; 
  onChange: (val: string) => void 
}> = ({ value, isFriday, onChange }) => {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const hasContent = value.trim().length > 0;
  const isLong = value.length > 8; 

  if (isEditing) {
    return (
      <div className="h-6 w-full flex items-center justify-center p-0 no-print">
        <input 
          ref={inputRef}
          type="text"
          value={value}
          onBlur={() => setIsEditing(false)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setIsEditing(false)}
          className={`w-full h-full text-center px-1 rounded-xl font-bold outline-none border bg-white shadow-inner transition-all text-[8px] ${hasContent ? 'text-red-600 border-red-300' : 'text-gray-400 border-gray-200'}`}
          placeholder="..."
        />
      </div>
    );
  }

  return (
    <div 
      onClick={() => { vibrate(10); setIsEditing(true); }}
      className={`max-w-[70px] h-6 mx-auto flex items-center justify-center cursor-pointer rounded-xl border px-2 overflow-hidden transition-all duration-200 ${hasContent ? 'bg-red-50/60 border-red-200' : 'bg-gray-50/50 border-gray-100'}`}
    >
      <div className="marquee-container text-center w-full overflow-hidden">
        <span className={`${hasContent && isLong ? 'animate-marquee-fast' : ''} font-bold text-[8px] whitespace-nowrap inline-block ${hasContent ? 'text-red-500' : 'text-gray-300'}`}>
          {hasContent ? (isLong ? `${value} • ${value} • ` : value) : '---'}
        </span>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'home' | 'sheet' | 'about' | 'history'>('home');
  const [showPaySlip, setShowPaySlip] = useState(false);
  const [isEditingOffice, setIsEditingOffice] = useState(false);
  const [shouldAnimate, setShouldAnimate] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [isDownloading, setIsDownloading] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const paySlipRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);

  const [state, setState] = useState<AppState>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved) return JSON.parse(saved);
    
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    
    return {
      officeName: "Active Composite Mills Limited",
      userName: "Md. Omar Faruk",
      idNo: "1813077",
      language: Language.EN,
      selectedMonth: currentMonth,
      months: {}
    };
  });

  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

  useEffect(() => {
    setSaveStatus('saving');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const timer = setTimeout(() => setSaveStatus('saved'), 600);
    const idleTimer = setTimeout(() => setSaveStatus('idle'), 2500);
    return () => {
      clearTimeout(timer);
      clearTimeout(idleTimer);
    };
  }, [state]);

  useEffect(() => {
    if (textRef.current && containerRef.current) {
      const isOverflowing = textRef.current.scrollWidth > containerRef.current.clientWidth;
      setShouldAnimate(isOverflowing);
    }
  }, [state.officeName, isEditingOffice, activeTab]);

  const t = useMemo(() => TRANSLATIONS[state.language], [state.language]);

  const handleTabChange = (tab: any) => {
    vibrate(15);
    setActiveTab(tab);
  };

  const initializeMonth = useCallback((monthStr: string) => {
    setState(prev => {
      if (prev.months[monthStr]) return prev;
      const [year, month] = monthStr.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const records: DayRecord[] = [];
      for (let d = 1; d <= daysInMonth; d++) {
        const dateObj = new Date(year, month - 1, d);
        const dayIndex = dateObj.getDay();
        const isFriday = dayIndex === 5;
        records.push({
          date: `${String(d).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`,
          dayName: prev.language === Language.EN ? DAYS_EN[dayIndex] : DAYS_BN[dayIndex],
          holidayName: isFriday ? (prev.language === Language.EN ? "Weekly Holiday" : "সাপ্তাহিক ছুটি") : "",
          otHours: null,
          leaveTime: "",
          otAmount: 0,
          tiffinNightBill: null
        });
      }
      const sortedKeys = Object.keys(prev.months).sort();
      const lastMonthKey = sortedKeys.length > 0 ? sortedKeys[sortedKeys.length - 1] : null;
      const inheritedSettings = lastMonthKey ? { ...prev.months[lastMonthKey].settings } : { ...DEFAULT_SETTINGS };
      const newMonthData: MonthData = { id: monthStr, settings: inheritedSettings, records };
      return { ...prev, months: { ...prev.months, [monthStr]: newMonthData } };
    });
  }, []);

  useEffect(() => { initializeMonth(state.selectedMonth); }, [state.selectedMonth, initializeMonth]);

  const currentMonthData = state.months[state.selectedMonth];

  const handleUpdateRecord = (index: number, updates: Partial<DayRecord>) => {
    if (!currentMonthData) return;
    const newRecords = [...currentMonthData.records];
    const record = { ...newRecords[index], ...updates };
    if (updates.hasOwnProperty('otHours')) {
      const ot = updates.otHours;
      if (ot === null) {
        record.leaveTime = "";
        record.otAmount = 0;
        record.tiffinNightBill = null;
      } else {
        const otVal = Number(ot);
        let hour = 17 + otVal; 
        let displayHour = hour > 12 ? (hour > 24 ? hour - 24 : hour - 12) : hour;
        if (hour === 24) displayHour = 12;
        const ampm = (hour >= 12 && hour < 24) || hour >= 36 ? "PM" : "AM";
        record.leaveTime = `${displayHour}:00 ${ampm}`;
        record.otAmount = Math.round(otVal * (currentMonthData.settings.otRate || 0));
        if (otVal >= 7) record.tiffinNightBill = 150;
        else if (otVal === 6) record.tiffinNightBill = 130;
        else if (otVal >= 4) record.tiffinNightBill = currentMonthData.settings.tiffinBill;
        else if (otVal >= 1) record.tiffinNightBill = 0;
        else record.tiffinNightBill = null;
      }
    }
    newRecords[index] = record;
    setState(prev => ({ ...prev, months: { ...prev.months, [state.selectedMonth]: { ...currentMonthData, records: newRecords } } }));
  };

  const handleUpdateSettings = (field: keyof SalarySettings, value: number) => {
    if (!currentMonthData) return;
    setState(prev => ({ ...prev, months: { ...prev.months, [state.selectedMonth]: { ...currentMonthData, settings: { ...currentMonthData.settings, [field]: value } } } }));
  };

  const calculateTotals = useCallback((monthKey: string) => {
    const data = state.months[monthKey];
    if (!data) return { otHrs: 0, otAmt: 0, bill: 0, grand: 0 };
    const otHrs = data.records.reduce((acc, r) => acc + (r.otHours || 0), 0);
    const bill = data.records.reduce((acc, r) => acc + (r.tiffinNightBill || 0), 0);
    const otAmt = data.records.reduce((acc, r) => acc + (r.otAmount || 0), 0);
    const grand = (data.settings.baseSalary || 0) + otAmt + (data.settings.attendanceBonus || 0) + bill;
    return { otHrs, otAmt, bill, grand };
  }, [state.months]);

  const totals = useMemo(() => calculateTotals(state.selectedMonth), [calculateTotals, state.selectedMonth]);

  const monthLabel = (mKey: string) => {
    const [year, month] = mKey.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString(state.language === Language.EN ? 'en-US' : 'bn-BD', { month: 'long', year: 'numeric' });
  };

  const savedMonthsList = useMemo(() => Object.keys(state.months).sort((a, b) => b.localeCompare(a)), [state.months]);

  const handleDownloadJpg = async () => {
    if (paySlipRef.current === null) return;
    vibrate(50);
    setIsDownloading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      const dataUrl = await htmlToImage.toJpeg(paySlipRef.current, {
        quality: 1,
        backgroundColor: '#ffffff',
        pixelRatio: 3, 
        cacheBust: true,
      });
      const link = document.createElement('a');
      const cleanName = state.userName.replace(/\s+/g, '_');
      link.download = `PaySlip_${cleanName}_${state.selectedMonth}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Capture Error:', err);
      alert('Could not save JPG. Please take a manual screenshot.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="h-[100dvh] max-w-4xl mx-auto bg-gray-50 shadow-2xl relative overflow-hidden flex flex-col">
      <header className="flex-shrink-0 px-5 pb-5 bg-gradient-to-br from-indigo-600 via-blue-700 to-blue-800 text-white shadow-xl z-50 pt-[calc(env(safe-area-inset-top)+2.5rem)]">
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1 space-y-1 overflow-hidden">
            {isEditingOffice ? (
              <input autoFocus value={state.officeName} onBlur={() => setIsEditingOffice(false)} onChange={(e) => setState(p => ({ ...p, officeName: e.target.value }))} className="bg-white/20 text-xl font-black border-none rounded w-full p-1 text-white outline-none" />
            ) : (
              <div ref={containerRef} onClick={() => { vibrate(10); setIsEditingOffice(true); }} className="marquee-container cursor-pointer py-1">
                <span ref={textRef} className={`${shouldAnimate ? 'animate-marquee-slow' : ''} text-xl font-black tracking-tight whitespace-nowrap inline-block`}>
                  {shouldAnimate ? `${state.officeName} • ${state.officeName}` : state.officeName}
                </span>
              </div>
            )}
            <div className="flex flex-wrap gap-2 text-sm opacity-90 items-center font-bold">
              <input value={state.userName} onChange={(e) => setState(p => ({ ...p, userName: e.target.value }))} className="bg-transparent border-none rounded max-w-[150px] p-0 outline-none placeholder:text-white/50" />
              <span className="opacity-50">|</span>
              <div className="flex items-center gap-1">
                <span className="opacity-70">{t.id}:</span>
                <input value={state.idNo} onChange={(e) => setState(p => ({ ...p, idNo: e.target.value }))} className="bg-transparent border-none rounded max-w-[100px] p-0 outline-none placeholder:text-white/50" />
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0">
            <button onClick={() => { vibrate(10); setState(p => ({ ...p, language: p.language === Language.EN ? Language.BN : Language.EN })); }} className="bg-white/10 px-3 py-1 rounded-xl font-black border border-white/20 text-[10px]">
              {state.language === Language.EN ? 'বাংলা' : 'English'}
            </button>
            <LiveClock language={state.language} />
          </div>
        </div>
      </header>

      <main ref={mainScrollRef} className="flex-1 p-4 overflow-y-auto scroll-smooth" style={{ WebkitOverflowScrolling: 'touch' }}>
        {activeTab === 'home' && (
          <div className="space-y-5 animate-in fade-in duration-500 pb-20">
            <div className="bg-white p-5 rounded-[2rem] shadow-lg border border-gray-100 flex flex-col justify-between items-center gap-4">
              <div className="space-y-1 text-center">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{state.language === Language.EN ? 'Current Sheet' : 'বর্তমান শিট'}</p>
                <h3 className="text-xl font-black text-gray-800">{monthLabel(state.selectedMonth)}</h3>
              </div>
              <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-2xl border border-blue-100 w-full">
                <i className="fas fa-calendar-alt text-blue-400"></i>
                <input type="month" value={state.selectedMonth} onChange={(e) => setState(p => ({ ...p, selectedMonth: e.target.value }))} className="bg-transparent text-blue-700 font-black focus:outline-none cursor-pointer w-full text-center" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => handleTabChange('sheet')} className="flex flex-col items-center justify-center p-5 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-700 rounded-[2.5rem] border-2 border-emerald-100 hover:shadow-xl transition-all animate-rgb-border">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-2"><i className="fas fa-file-invoice-dollar text-xl"></i></div>
                <span className="text-[10px] font-black uppercase tracking-wider">{t.openSheet}</span>
              </button>
              <button onClick={() => handleTabChange('history')} className="flex flex-col items-center justify-center p-5 bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-700 rounded-[2.5rem] border-2 border-indigo-100 hover:shadow-xl transition-all">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-2"><i className="fas fa-history text-xl"></i></div>
                <span className="text-[10px] font-black uppercase tracking-wider">History</span>
              </button>
            </div>
            <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-gray-100">
              <h2 className="text-base font-black text-gray-800 mb-5 flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center text-xs"><i className="fas fa-sliders-h"></i></div>
                Settings
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'baseSalary', label: t.baseSalary, icon: 'fa-coins', color: 'text-blue-600' },
                  { key: 'otRate', label: t.otRate, icon: 'fa-stopwatch', color: 'text-purple-600' },
                  { key: 'attendanceBonus', label: t.bonus, icon: 'fa-gift', color: 'text-pink-600' },
                  { key: 'tiffinBill', label: t.tiffin, icon: 'fa-utensils', color: 'text-orange-600' },
                  { key: 'nightBill', label: t.night, icon: 'fa-moon', color: 'text-indigo-600' },
                  { key: 'extraNightBill', label: t.extraNight, icon: 'fa-bolt', color: 'text-yellow-600' }
                ].map((item) => (
                  <div key={item.key} className="bg-gray-50 p-3 rounded-2xl border border-gray-100">
                    <label className="text-[8px] font-black text-gray-400 uppercase flex items-center gap-1 mb-1"><i className={`fas ${item.icon} ${item.color}`}></i> {item.label}</label>
                    <input type="number" step="0.01" value={currentMonthData?.settings[item.key as keyof SalarySettings] ?? 0} onChange={(e) => handleUpdateSettings(item.key as keyof SalarySettings, parseFloat(e.target.value) || 0)} className="w-full bg-transparent font-black text-gray-800 outline-none text-base" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sheet' && currentMonthData && (
          <div className="space-y-5 animate-in slide-in-from-bottom-4 duration-500 pb-32 relative">
            <div className={`fixed top-24 right-4 z-[60] transition-all duration-500 transform ${saveStatus !== 'idle' ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'}`}>
               <div className={`px-4 py-1.5 rounded-full border shadow-lg flex items-center gap-2 text-[8px] font-black uppercase tracking-widest ${saveStatus === 'saving' ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                  <i className={`fas ${saveStatus === 'saving' ? 'fa-sync animate-spin' : 'fa-check-circle'}`}></i>
                  {saveStatus === 'saving' ? 'Saving...' : 'Auto-saved'}
               </div>
            </div>
            <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl border border-gray-100 flex flex-col gap-6">
              <div className="flex items-center gap-4">
                <button onClick={() => handleTabChange('home')} className="w-12 h-12 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-center text-gray-600"><i className="fas fa-chevron-left"></i></button>
                <h2 className="text-xl font-black text-indigo-900">{monthLabel(state.selectedMonth)}</h2>
              </div>
              <div className="flex items-center justify-between gap-4">
                 <div className="flex-1 narrow-rgb-container">
                   <div className="narrow-rgb-inner p-1.5 flex items-center justify-around gap-1">
                     <button onClick={() => setZoomLevel(prev => Math.max(30, prev - 10))} className="w-8 h-8 bg-white/10 text-white rounded-xl flex items-center justify-center"><i className="fas fa-minus text-[10px]"></i></button>
                     <span onClick={() => setZoomLevel(100)} className="font-black text-white text-[10px] cursor-pointer">{zoomLevel}%</span>
                     <button onClick={() => setZoomLevel(prev => Math.min(200, prev + 10))} className="w-8 h-8 bg-white/10 text-white rounded-xl flex items-center justify-center"><i className="fas fa-plus text-[10px]"></i></button>
                   </div>
                 </div>
                 <button onClick={() => setShowPaySlip(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 shadow-lg"><i className="fas fa-id-card"></i> Pay Slip</button>
              </div>
            </div>
            <div className="overflow-x-auto excel-table-container shadow-2xl rounded-[2rem] border border-gray-200 bg-white">
              <div style={{ zoom: zoomLevel / 100 }}>
                <table className="w-full border-collapse min-w-[650px]">
                  <thead>
                    <tr className="bg-indigo-600 text-white text-[9px] font-black uppercase sticky top-0 z-[25] shadow-md">
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 sticky left-0 top-0 bg-indigo-600 z-[30] w-10">{t.date}</th>
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 bg-indigo-600 w-12">{t.day}</th>
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 bg-indigo-600 w-20">{t.holiday}</th>
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 bg-indigo-600 w-14">{t.otHours}</th>
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 bg-indigo-600 w-12">{t.leaveTime}</th>
                      <th className="p-3 border-r-2 border-b-2 border-indigo-700 bg-indigo-600 w-14">{t.otAmt}</th>
                      <th className="p-3 border-b-2 border-indigo-700 bg-indigo-600 w-16">{t.tiffinBillCol}</th>
                    </tr>
                  </thead>
                  <tbody className="text-[10px]">
                    {currentMonthData.records.map((record, idx) => {
                      const isFriday = record.dayName === (state.language === Language.EN ? "Friday" : "শুক্রবার");
                      return (
                        <tr key={idx} className={`${isFriday ? 'bg-red-50' : 'bg-white'} hover:bg-gray-50 transition-colors`}>
                          <td className={`p-2 border-r border-b border-gray-100 font-black text-center sticky left-0 z-10 ${isFriday ? 'bg-red-50 text-red-600' : 'bg-white text-indigo-600'}`}>
                            {record.date.split('-')[0]}
                          </td>
                          <td className={`p-2 border-r border-b border-gray-100 text-center font-bold ${isFriday ? 'text-red-500' : 'text-teal-600'}`}>
                            {record.dayName.substring(0, 3)}
                          </td>
                          <td className="p-1.5 border-r border-b border-gray-100">
                            <HolidayCell value={record.holidayName} isFriday={isFriday} onChange={(val) => handleUpdateRecord(idx, { holidayName: val })} />
                          </td>
                          <td className="p-1.5 border-r border-b border-gray-100">
                            <div className="flex justify-center">
                              <div className="w-10 h-7 bg-yellow-50/80 border border-yellow-200 rounded-xl flex items-center justify-center overflow-hidden">
                                <input 
                                  type="number" 
                                  value={record.otHours === null ? '' : record.otHours} 
                                  onChange={(e) => handleUpdateRecord(idx, { otHours: e.target.value === '' ? null : parseInt(e.target.value) })} 
                                  className="w-full h-full text-center bg-transparent outline-none font-black text-[9px] text-yellow-700"
                                  placeholder="-"
                                />
                              </div>
                            </div>
                          </td>
                          <td className="p-1.5 border-r border-b border-gray-100">
                            <div className="flex justify-center">
                              <div className="w-full max-w-[50px] h-7 bg-blue-50/80 border border-blue-200 rounded-xl flex items-center justify-center overflow-hidden">
                                <input 
                                  type="text" 
                                  value={record.leaveTime} 
                                  onChange={(e) => handleUpdateRecord(idx, { leaveTime: e.target.value })} 
                                  className="w-full h-full text-center bg-transparent outline-none font-bold text-[7px] text-blue-700"
                                  placeholder="-"
                                />
                              </div>
                            </div>
                          </td>
                          <td className="p-1.5 border-r border-b border-gray-100">
                            <div className="flex justify-center">
                              <div className="w-12 h-7 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center justify-center">
                                <span className="font-black text-emerald-700 text-[9px]">{record.otAmount || '-'}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-1.5 border-b border-gray-100">
                            <div className="flex justify-center">
                              <div className="w-12 h-7 bg-purple-50/80 border border-purple-200 rounded-xl flex items-center justify-center overflow-hidden">
                                <input 
                                  type="number" 
                                  value={record.tiffinNightBill === null ? '' : record.tiffinNightBill} 
                                  onChange={(e) => handleUpdateRecord(idx, { tiffinNightBill: e.target.value === '' ? null : parseInt(e.target.value) })} 
                                  className="w-full h-full text-center bg-transparent outline-none font-black text-[9px] text-purple-700"
                                  placeholder="-"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mx-auto max-w-[96%] mt-6">
              <div className="narrow-rgb-container !p-[1.5px] !rounded-[2rem]">
                <div className="narrow-rgb-inner !bg-gray-50/95 !rounded-[1.95rem] p-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white rounded-[1.5rem] p-3 flex flex-col justify-between h-20 border border-gray-200">
                      <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Total OT</span>
                      <div className="flex items-baseline gap-1"><span className="text-xl font-black text-blue-600">{totals.otHrs}</span><span className="text-[9px] font-black text-gray-400">HRS</span></div>
                    </div>
                    <div className="bg-white rounded-[1.5rem] p-3 flex flex-col justify-between h-20 border border-gray-200">
                      <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Total OT TK</span>
                      <div className="flex items-baseline gap-1"><span className="text-xl font-black text-indigo-700">{totals.otAmt.toLocaleString()}</span><span className="text-[9px] font-black text-gray-400">TK</span></div>
                    </div>
                    <div className="bg-white rounded-[1.5rem] p-3 flex flex-col justify-between h-20 border border-gray-200">
                      <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Bills</span>
                      <div className="flex items-baseline gap-1"><span className="text-xl font-black text-purple-600">{totals.bill.toLocaleString()}</span><span className="text-[9px] font-black text-gray-400">TK</span></div>
                    </div>
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-800 rounded-[1.5rem] p-3 flex flex-col justify-between h-20 text-white shadow-xl">
                      <span className="text-[8px] font-black text-white/80 uppercase tracking-widest">Grand Total</span>
                      <div className="flex items-baseline gap-1"><span className="text-xl font-black">{totals.grand.toLocaleString()}</span><span className="text-[9px] font-black text-white/60">TK</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4 pb-20">
            <h2 className="text-base font-black text-gray-800 px-4">Salary History</h2>
            <div className="space-y-3 px-2">
              {savedMonthsList.map((mKey) => {
                const mTotals = calculateTotals(mKey);
                const isActive = state.selectedMonth === mKey;
                return (
                  <div key={mKey} onClick={() => { setState(p => ({ ...p, selectedMonth: mKey })); setActiveTab('sheet'); }} className={`p-4 rounded-3xl border-2 transition-all cursor-pointer ${isActive ? 'bg-indigo-600 border-indigo-400 text-white shadow-xl' : 'bg-white border-gray-100'}`}>
                    <h4 className="text-base font-black">{monthLabel(mKey)}</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs font-black mt-2">
                      <div className={`p-2 rounded-xl ${isActive ? 'bg-white/10' : 'bg-gray-50'}`}>TK {mTotals.grand.toLocaleString()}</div>
                      <div className={`p-2 rounded-xl ${isActive ? 'bg-white/10' : 'bg-gray-50'}`}>{mTotals.otHrs} Hrs</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="space-y-6 pb-24 animate-in fade-in duration-700">
            <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border border-gray-100">
              <h3 className="text-lg font-black text-indigo-900 mb-5 flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg"><i className="fas fa-book-reader"></i></div>
                ব্যবহারের নিয়ম
              </h3>
              <div className="space-y-4">
                {[
                  { icon: 'fa-cog', title: 'মূল বেতন ও রেট সেট করুন', desc: 'প্রথমে হোম স্ক্রিন থেকে আপনার মূল বেতন, ওটি রেট এবং বোনাসগুলো আপডেট করে নিন।', color: 'bg-blue-50 text-blue-600' },
                  { icon: 'fa-calendar-alt', title: 'মাস নির্বাচন করুন', desc: 'আপনার প্রয়োজনীয় মাসের হিসাব করতে ক্যালেন্ডার থেকে সঠিক মাসটি সিলেক্ট করুন।', color: 'bg-emerald-50 text-emerald-600' },
                  { icon: 'fa-keyboard', title: 'ওটি ঘণ্টা ইনপুট দিন', desc: 'শিট ট্যাবে গিয়ে প্রতিদিনের ওটি ঘণ্টা লিখুন, বেতন ও বিলগুলো অটোমেটিক হিসাব হয়ে যাবে।', color: 'bg-purple-50 text-purple-600' },
                  { icon: 'fa-save', title: 'অটো-সেভ ব্যবস্থা', desc: 'আপনার দেওয়া প্রতিটি তথ্য সাথে সাথে সেভ হবে, তাই ডেটা হারানোর ভয় নেই।', color: 'bg-amber-50 text-amber-600' },
                  { icon: 'fa-print', title: 'পে-স্লিপ দেখুন ও প্রিন্ট করুন', desc: "শিটের নিচে 'Pay Slip' বাটনে ক্লিক করে স্লিপটি জেপিজিতে সেভ বা সরাসরি প্রিন্ট করতে পারবেন।", color: 'bg-orange-50 text-orange-600' },
                  { icon: 'fa-history', title: 'হিস্ট্রি চেক করুন', desc: 'পুরনো মাসের হিসাবগুলো দেখতে হিস্ট্রি ট্যাবে যান।', color: 'bg-indigo-50 text-indigo-600' }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-3 bg-gray-50/50 rounded-2xl hover:bg-gray-100 transition-colors border border-gray-100">
                    <div className={`shrink-0 w-10 h-10 ${item.color} rounded-xl flex items-center justify-center text-sm shadow-sm border border-white`}><i className={`fas ${item.icon}`}></i></div>
                    <div>
                      <h4 className="text-[11px] font-black text-gray-800">{item.title}</h4>
                      <p className="text-[10px] text-gray-500 font-bold leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative pt-6 flex flex-col items-center">
              <div className="w-24 h-24 rounded-[2.2rem] bg-indigo-600 flex items-center justify-center text-white text-4xl shadow-2xl transform -rotate-3 mb-4 ring-4 ring-white"><i className="fas fa-laptop-code"></i></div>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">Md. Omar Faruk</h2>
              <p className="text-indigo-400 font-black text-[9px] uppercase tracking-[0.4em] mt-1">• Lead App Architect •</p>
              
              <div className="flex items-center justify-center gap-5 mt-8">
                {[
                  { href: "tel:01738004808", icon: "fa-phone-alt", color: "text-emerald-500", bg: "bg-emerald-50" },
                  { href: "mailto:omarfaruk9984@gmail.com", icon: "fa-envelope", color: "text-orange-500", bg: "bg-orange-50" },
                  { href: "https://www.facebook.com/Md.omarfaruk9984", icon: "fa-facebook-f", color: "text-blue-600", bg: "bg-blue-50", prefix: "fab" }
                ].map((link, idx) => (
                  <a key={idx} href={link.href} target="_blank" className={`w-12 h-12 ${link.bg} ${link.color} rounded-2xl flex items-center justify-center text-xl shadow-lg border-2 border-white hover:scale-110 active:scale-90 transition-all`}><i className={`${link.prefix || 'fas'} ${link.icon}`}></i></a>
                ))}
              </div>
              <div className="mt-10 text-center opacity-30 text-[8px] font-black uppercase tracking-[0.5em] text-indigo-900 pb-12">Developed with passion by Omar Faruk</div>
            </div>
          </div>
        )}
      </main>

      {showPaySlip && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-md">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowPaySlip(false)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-[320px] w-full overflow-hidden flex flex-col relative animate-in zoom-in duration-300">
            <div ref={paySlipRef} className="flex flex-col bg-white">
              <div className="p-6 pb-8 bg-[#14b8a6] text-white relative overflow-hidden">
                <div className="absolute top-4 right-[-20px] opacity-10 scale-[3] transform rotate-12">
                   <Icons.Salary />
                </div>
                <div className="relative z-10">
                  <h2 className="text-lg font-black tracking-tight leading-tight mb-1">{state.officeName}</h2>
                  <div className="flex items-center gap-1.5 opacity-80 text-[8px] font-black uppercase tracking-widest">
                    <Icons.FileInvoice />
                    <span>Pay Slip • {monthLabel(state.selectedMonth)}</span>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="bg-white/10 backdrop-blur-md p-2.5 rounded-xl border border-white/20">
                      <p className="text-[6px] font-black uppercase opacity-70 mb-0.5">Employee Name</p>
                      <p className="text-sm font-black truncate">{state.userName}</p>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md p-2.5 rounded-xl border border-white/20">
                      <p className="text-[6px] font-black uppercase opacity-70 mb-0.5">ID Number</p>
                      <p className="text-sm font-black">{state.idNo}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-3 -mt-5 bg-white rounded-t-[2rem] relative z-20">
                <div className="space-y-2">
                  {[
                    { label: 'Basic Salary', value: `${currentMonthData?.settings.baseSalary.toLocaleString()} TK`, icon: <Icons.Salary /> },
                    { label: 'Attendance Bonus', value: `${currentMonthData?.settings.attendanceBonus.toLocaleString()} TK`, icon: <Icons.Bonus /> },
                    { label: 'Total OT Hours', value: `${totals.otHrs} Hrs`, icon: <Icons.Clock /> },
                    { label: 'OT Payment', value: `${totals.otAmt.toLocaleString()} TK`, icon: <Icons.OTPayment /> },
                    { label: 'Bills (Tiffin/Night)', value: `${totals.bill.toLocaleString()} TK`, icon: <Icons.Bills /> },
                  ].map((row, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center text-[#14b8a6] shadow-sm">
                           {row.icon}
                        </div>
                        <span className="text-[9px] font-bold text-gray-500">{row.label}</span>
                      </div>
                      <span className="text-[10px] font-black text-gray-800">{row.value}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-dashed border-gray-200">
                  <div className="bg-indigo-600 p-4 rounded-[1.5rem] text-white flex justify-between items-center shadow-lg">
                    <div className="space-y-0">
                      <p className="text-[7px] font-black uppercase tracking-widest opacity-80">Final Payable</p>
                      <p className="text-xl font-black">{totals.grand.toLocaleString()} <span className="text-xs">TK</span></p>
                    </div>
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                       <Icons.Check />
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-4 text-center opacity-30 text-[6px] font-black uppercase tracking-[0.3em]">Verified by Salary Sheet Pro System</div>
            </div>
            <div className="p-3 bg-gray-50 border-t flex gap-2 no-print">
              <button onClick={() => setShowPaySlip(false)} className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-gray-200 font-black text-[9px] text-gray-500">Cancel</button>
              <button onClick={handleDownloadJpg} disabled={isDownloading} className={`flex-1 px-3 py-2.5 rounded-xl bg-[#14b8a6] text-white font-black text-[9px] shadow-lg flex items-center justify-center gap-1.5 ${isDownloading ? 'opacity-70' : ''}`}>
                {isDownloading ? <><i className="fas fa-spinner animate-spin"></i> Saving...</> : <><i className="fas fa-file-image"></i> Download JPG</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="flex-shrink-0 bg-white border-t border-gray-100 px-6 py-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] flex justify-around items-center z-50 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
        {[
          { id: 'home', icon: 'fa-compass', label: 'Home' },
          { id: 'sheet', icon: 'fa-layer-group', label: 'Sheet' },
          { id: 'history', icon: 'fa-history', label: 'History' },
          { id: 'about', icon: 'fa-user-circle', label: 'About' }
        ].map((tab) => (
          <button key={tab.id} onClick={() => handleTabChange(tab.id as any)} className={`flex flex-col items-center gap-1 transition-all ${activeTab === tab.id ? 'text-indigo-600 scale-110' : 'text-gray-400'}`}>
            <i className={`fas ${tab.icon} text-lg`}></i>
            <span className="text-[8px] font-black uppercase">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;
