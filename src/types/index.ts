export type AnchorType = 'fulltime' | 'parttime';

export interface Anchor {
  id: string;
  name: string;
  type: AnchorType;
  monthlyHours: number;
  defaultRuleId?: string;
  defaultRoomId?: string;
  defaultRoomIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  openTime: string;
  closeTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface Cycle {
  workHours: number;
  restHours: number;
}

export interface Rule {
  id: string;
  name: string;
  cycles: Cycle[];
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  anchorId: string;
  roomId: string;
  ruleId?: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'confirmed';
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleDetail extends Schedule {
  anchorName: string;
  roomName: string;
  ruleName?: string;
}

export interface MonthSchedule {
  date: string;
  schedules: ScheduleDetail[];
}

export interface AnchorMonthlyStats {
  anchorId: string;
  anchorName: string;
  type: AnchorType;
  targetHours: number;
  scheduledHours: number;
  remainingHours: number;
}

export type ScheduleStatus = 'pending' | 'confirmed';

export type RoomStatus = 'active' | 'inactive';