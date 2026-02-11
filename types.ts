
export enum Language {
  EN = 'EN',
  BN = 'BN'
}

export interface SalarySettings {
  baseSalary: number;
  otRate: number;
  attendanceBonus: number;
  tiffinBill: number;
  nightBill: number;
  extraNightBill: number;
}

export interface DayRecord {
  date: string;
  dayName: string;
  holidayName: string;
  otHours: number | null;
  leaveTime: string;
  otAmount: number;
  tiffinNightBill: number | null;
}

export interface MonthData {
  id: string; // e.g., "2023-10"
  settings: SalarySettings;
  records: DayRecord[];
}

export interface AppState {
  officeName: string;
  userName: string;
  idNo: string;
  language: Language;
  selectedMonth: string;
  months: Record<string, MonthData>;
}
