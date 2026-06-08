import { create } from 'zustand';
import type { Anchor, Room, Rule, Schedule, ScheduleDetail } from '../types';

const STORAGE_KEY = 'anchor-scheduling-data';

interface ScheduleStore {
  anchors: Anchor[];
  rooms: Room[];
  rules: Rule[];
  schedules: ScheduleDetail[];
  isInitialized: boolean;
  addAnchor: (anchor: Omit<Anchor, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateAnchor: (id: string, anchor: Partial<Anchor>) => void;
  deleteAnchor: (id: string) => void;
  duplicateAnchor: (id: string) => void;
  addRoom: (room: Omit<Room, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateRoom: (id: string, room: Partial<Room>) => void;
  deleteRoom: (id: string) => void;
  addRule: (rule: Omit<Rule, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateRule: (id: string, rule: Partial<Rule>) => void;
  deleteRule: (id: string) => void;
  addSchedule: (schedule: Omit<Schedule, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => { success: boolean; message?: string };
  updateSchedule: (id: string, schedule: Partial<Schedule>) => { success: boolean; message?: string };
  deleteSchedule: (id: string) => void;
  deleteSchedulesByDate: (date: string) => void;
  deleteSchedulesByMonth: (year: number, month: number) => void;
  confirmSchedule: (id: string) => void;
  confirmAllSchedules: (date?: string) => void;
  generateSchedule: (params: {
    startDate: string;
    endDate: string;
    ruleId?: string;
    anchorIds: string[];
    roomIds: string[];
  }) => { success: boolean; message: string; scheduleCount: number };
  initFromStorage: () => void;
}

const generateId = () => Math.random().toString(36).substring(2, 15);
const getNow = () => new Date().toISOString();

const getInitialAnchors = (): Anchor[] => [
  { id: '1', name: '张三', type: 'fulltime', monthlyHours: 120, createdAt: getNow(), updatedAt: getNow() },
  { id: '2', name: '李四', type: 'fulltime', monthlyHours: 100, createdAt: getNow(), updatedAt: getNow() },
  { id: '3', name: '王五', type: 'parttime', monthlyHours: 40, createdAt: getNow(), updatedAt: getNow() },
  { id: '4', name: '赵六', type: 'parttime', monthlyHours: 30, createdAt: getNow(), updatedAt: getNow() },
];

const getInitialRooms = (): Room[] => [
  { id: '1', name: '游戏直播间A', status: 'active', openTime: '08:00', closeTime: '24:00', createdAt: getNow(), updatedAt: getNow() },
  { id: '2', name: '游戏直播间B', status: 'active', openTime: '10:00', closeTime: '22:00', createdAt: getNow(), updatedAt: getNow() },
  { id: '3', name: '娱乐直播间', status: 'active', openTime: '09:00', closeTime: '23:00', createdAt: getNow(), updatedAt: getNow() },
];

const getInitialRules = (): Rule[] => [
  { id: '1', name: '标准三班倒', cycles: [{ workHours: 3, restHours: 2 }, { workHours: 2, restHours: 4 }], createdAt: getNow(), updatedAt: getNow() },
  { id: '2', name: '连续直播', cycles: [{ workHours: 4, restHours: 1 }], createdAt: getNow(), updatedAt: getNow() },
  { id: '3', name: '早晚班', cycles: [{ workHours: 2, restHours: 6 }, { workHours: 3, restHours: 0 }], createdAt: getNow(), updatedAt: getNow() },
];

const loadFromStorage = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      return {
        anchors: parsed.anchors || getInitialAnchors(),
        rooms: parsed.rooms || getInitialRooms(),
        rules: parsed.rules || getInitialRules(),
        schedules: parsed.schedules || [],
      };
    }
  } catch {
    console.warn('Failed to load data from localStorage');
  }
  return null;
};

const saveToStorage = (state: { anchors: Anchor[]; rooms: Room[]; rules: Rule[]; schedules: ScheduleDetail[] }) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      anchors: state.anchors,
      rooms: state.rooms,
      rules: state.rules,
      schedules: state.schedules,
    }));
  } catch {
    console.error('Failed to save data to localStorage');
  }
};

const calculateRemainingHours = (startTime: Date, endTime: Date, rule: Rule): number => {
  let totalHours = 0;
  let currentTime = new Date(startTime);
  
  while (currentTime < endTime) {
    for (const cycle of rule.cycles) {
      const workEnd = new Date(currentTime);
      workEnd.setHours(currentTime.getHours() + cycle.workHours);
      
      if (workEnd > endTime) {
        totalHours += (endTime.getTime() - currentTime.getTime()) / (1000 * 60 * 60);
        return totalHours;
      }
      
      totalHours += cycle.workHours;
      currentTime = new Date(workEnd);
      currentTime.setHours(currentTime.getHours() + cycle.restHours);
      
      if (currentTime >= endTime) {
        return totalHours;
      }
    }
  }
  
  return totalHours;
};

export const useScheduleStore = create<ScheduleStore>((set, get) => {
  const storedData = loadFromStorage();
  
  return {
    anchors: storedData?.anchors || getInitialAnchors(),
    rooms: storedData?.rooms || getInitialRooms(),
    rules: storedData?.rules || getInitialRules(),
    schedules: storedData?.schedules || [],
    isInitialized: true,

    initFromStorage: () => {
      const storedData = loadFromStorage();
      if (storedData) {
        set({
          anchors: storedData.anchors,
          rooms: storedData.rooms,
          rules: storedData.rules,
          schedules: storedData.schedules,
        });
      }
    },

    addAnchor: (anchor) => {
      const newAnchor = {
        ...anchor,
        id: generateId(),
        createdAt: getNow(),
        updatedAt: getNow(),
      };
      set((state) => {
        const newState = { ...state, anchors: [...state.anchors, newAnchor] };
        saveToStorage(newState);
        return newState;
      });
    },

    updateAnchor: (id, anchor) => {
      set((state) => {
        const newState = {
          ...state,
          anchors: state.anchors.map((a) => (a.id === id ? { ...a, ...anchor, updatedAt: getNow() } : a)),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    deleteAnchor: (id) => {
      set((state) => {
        const newState = {
          ...state,
          anchors: state.anchors.filter((a) => a.id !== id),
          schedules: state.schedules.filter((s) => s.anchorId !== id),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    duplicateAnchor: (id) => {
      const anchor = get().anchors.find((a) => a.id === id);
      if (!anchor) return;
      const newAnchor = {
        ...anchor,
        id: generateId(),
        name: anchor.name + '(副本)',
        createdAt: getNow(),
        updatedAt: getNow(),
      };
      set((state) => {
        const newState = { ...state, anchors: [...state.anchors, newAnchor] };
        saveToStorage(newState);
        return newState;
      });
    },

    addRoom: (room) => {
      const newRoom = {
        ...room,
        id: generateId(),
        createdAt: getNow(),
        updatedAt: getNow(),
      };
      set((state) => {
        const newState = { ...state, rooms: [...state.rooms, newRoom] };
        saveToStorage(newState);
        return newState;
      });
    },

    updateRoom: (id, room) => {
      set((state) => {
        const newState = {
          ...state,
          rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...room, updatedAt: getNow() } : r)),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    deleteRoom: (id) => {
      set((state) => {
        const newState = {
          ...state,
          rooms: state.rooms.filter((r) => r.id !== id),
          schedules: state.schedules.filter((s) => s.roomId !== id),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    addRule: (rule) => {
      const newRule = {
        ...rule,
        id: generateId(),
        createdAt: getNow(),
        updatedAt: getNow(),
      };
      set((state) => {
        const newState = { ...state, rules: [...state.rules, newRule] };
        saveToStorage(newState);
        return newState;
      });
    },

    updateRule: (id, rule) => {
      set((state) => {
        const newState = {
          ...state,
          rules: state.rules.map((r) => (r.id === id ? { ...r, ...rule, updatedAt: getNow() } : r)),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    deleteRule: (id) => {
      set((state) => {
        const newState = {
          ...state,
          rules: state.rules.filter((r) => r.id !== id),
          schedules: state.schedules.map((s) => s.ruleId === id ? { ...s, ruleId: undefined, ruleName: undefined } : s),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    addSchedule: (schedule) => {
      const { anchors, rooms, rules, schedules } = get();
      const anchor = anchors.find((a) => a.id === schedule.anchorId);
      const room = rooms.find((r) => r.id === schedule.roomId);
      const rule = rules.find((r) => r.id === schedule.ruleId);

      // 检查直播间时段冲突
      const roomConflict = schedules.find((s) => 
        s.roomId === schedule.roomId && 
        s.date === schedule.date && 
        !(s.endTime <= schedule.startTime || s.startTime >= schedule.endTime)
      );

      if (roomConflict) {
        return { 
          success: false, 
          message: `该直播间在 ${schedule.date} ${schedule.startTime}-${schedule.endTime} 时段已有 ${roomConflict.anchorName} 的排班，无法重复安排` 
        };
      }

      // 检查主播时段冲突（同一主播同一时间不能在不同直播间）
      const anchorConflict = schedules.find((s) => 
        s.anchorId === schedule.anchorId && 
        s.date === schedule.date && 
        !(s.endTime <= schedule.startTime || s.startTime >= schedule.endTime)
      );

      if (anchorConflict) {
        return { 
          success: false, 
          message: `主播 ${anchor?.name || ''} 在 ${schedule.date} ${schedule.startTime}-${schedule.endTime} 时段已有 ${anchorConflict.roomName} 的排班，无法同时在不同直播间直播` 
        };
      }

      const newSchedule = {
        ...schedule,
        id: generateId(),
        anchorName: anchor?.name || '',
        roomName: room?.name || '',
        ruleName: rule?.name,
        status: 'pending' as const,
        createdAt: getNow(),
        updatedAt: getNow(),
      };

      set((state) => {
        const newState = { ...state, schedules: [...state.schedules, newSchedule] };
        saveToStorage(newState);
        return newState;
      });

      return { success: true };
    },

    updateSchedule: (id, schedule) => {
      const { anchors, rooms, rules, schedules } = get();
      const current = schedules.find((s) => s.id === id);
      
      if (!current) return { success: false, message: '排班不存在' };

      const newAnchorId = schedule.anchorId ?? current.anchorId;
      const newRoomId = schedule.roomId ?? current.roomId;
      const newDate = schedule.date ?? current.date;
      const newStartTime = schedule.startTime ?? current.startTime;
      const newEndTime = schedule.endTime ?? current.endTime;

      const anchor = anchors.find((a) => a.id === newAnchorId);
      const room = rooms.find((r) => r.id === newRoomId);
      const rule = schedule.ruleId ? rules.find((r) => r.id === schedule.ruleId) : undefined;

      // 检查直播间时段冲突（排除自己）
      const roomConflict = schedules.find((s) => 
        s.id !== id &&
        s.roomId === newRoomId && 
        s.date === newDate && 
        !(s.endTime <= newStartTime || s.startTime >= newEndTime)
      );

      if (roomConflict) {
        return { 
          success: false, 
          message: `该直播间在 ${newDate} ${newStartTime}-${newEndTime} 时段已有 ${roomConflict.anchorName} 的排班，无法重复安排` 
        };
      }

      // 检查主播时段冲突（排除自己）
      const anchorConflict = schedules.find((s) => 
        s.id !== id &&
        s.anchorId === newAnchorId && 
        s.date === newDate && 
        !(s.endTime <= newStartTime || s.startTime >= newEndTime)
      );

      if (anchorConflict) {
        return { 
          success: false, 
          message: `主播 ${anchor?.name || ''} 在 ${newDate} ${newStartTime}-${newEndTime} 时段已有 ${anchorConflict.roomName} 的排班，无法同时在不同直播间直播` 
        };
      }

      set((state) => {
        const newState = {
          ...state,
          schedules: state.schedules.map((s) =>
            s.id === id
              ? { ...s, ...schedule, 
                  anchorName: anchor?.name || s.anchorName, 
                  roomName: room?.name || s.roomName, 
                  ruleName: rule?.name || s.ruleName,
                  updatedAt: getNow() 
                }
              : s
          ),
        };
        saveToStorage(newState);
        return newState;
      });

      return { success: true };
    },

    deleteSchedule: (id) => {
      set((state) => {
        const newState = { ...state, schedules: state.schedules.filter((s) => s.id !== id) };
        saveToStorage(newState);
        return newState;
      });
    },

    deleteSchedulesByDate: (date) => {
      set((state) => {
        const newState = { ...state, schedules: state.schedules.filter((s) => s.date !== date) };
        saveToStorage(newState);
        return newState;
      });
    },

    deleteSchedulesByMonth: (year, month) => {
      set((state) => {
        const newState = {
          ...state,
          schedules: state.schedules.filter((s) => {
            const sDate = new Date(s.date);
            return !(sDate.getFullYear() === year && sDate.getMonth() === month);
          }),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    confirmSchedule: (id) => {
      set((state) => {
        const newState = {
          ...state,
          schedules: state.schedules.map((s) =>
            s.id === id ? { ...s, status: 'confirmed' as const, updatedAt: getNow() } : s
          ),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    confirmAllSchedules: (date) => {
      set((state) => {
        const newState = {
          ...state,
          schedules: state.schedules.map((s) =>
            (!date || s.date === date) ? { ...s, status: 'confirmed' as const, updatedAt: getNow() } : s
          ),
        };
        saveToStorage(newState);
        return newState;
      });
    },

    generateSchedule: ({ startDate, endDate, ruleId: globalRuleId, anchorIds, roomIds }) => {
      const { anchors, rooms, rules, schedules: existingSchedules } = get();
      const newSchedules: ScheduleDetail[] = [];
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (!startDate || !endDate) {
        return { success: false, message: '请选择开始日期和结束日期', scheduleCount: 0 };
      }

      if (start > end) {
        return { success: false, message: '开始日期不能晚于结束日期', scheduleCount: 0 };
      }

      const filteredAnchors = anchors.filter((a) => anchorIds.includes(a.id));
      const filteredRooms = rooms.filter((r) => roomIds.includes(r.id));
      const selectedRoomIds = new Set(filteredRooms.map((r) => r.id));

      if (filteredAnchors.length === 0) {
        return { success: false, message: '请至少选择一个主播', scheduleCount: 0 };
      }

      if (filteredRooms.length === 0) {
        return { success: false, message: '请至少选择一个直播间', scheduleCount: 0 };
      }

      const allActiveRooms = rooms.filter((r) => r.status === 'active');
      const activeRoomIds = new Set(allActiveRooms.map((r) => r.id));

      // ================================
      // 双主播固定时间段排班策略（优先）
      // 当选中恰好 2 位主播时，强制使用：
      // 10:00-13:00 主播A / 13:00-15:00 主播B
      // 15:00-17:00 主播A / 17:00-20:00 主播B
      // ================================
      if (filteredAnchors.length === 2) {
        const fixedSlots = [
          { startTime: '10:00', endTime: '13:00', anchorIdx: 0 },
          { startTime: '13:00', endTime: '15:00', anchorIdx: 1 },
          { startTime: '15:00', endTime: '17:00', anchorIdx: 0 },
          { startTime: '17:00', endTime: '20:00', anchorIdx: 1 },
        ];

        const hasRoomConflict = (roomId: string, dateStr: string, startTime: string, endTime: string) => {
          const checkList = [...existingSchedules, ...newSchedules];
          for (const s of checkList) {
            if (s.roomId !== roomId || s.date !== dateStr) continue;
            if (!(s.endTime <= startTime || s.startTime >= endTime)) return true;
          }
          return false;
        };

        const hasAnchorConflict = (anchorId: string, dateStr: string, startTime: string, endTime: string) => {
          const checkList = [...existingSchedules, ...newSchedules];
          for (const s of checkList) {
            if (s.anchorId !== anchorId || s.date !== dateStr) continue;
            if (!(s.endTime <= startTime || s.startTime >= endTime)) return true;
          }
          return false;
        };

        const currentMonth = start.getMonth();
        const currentYear = start.getFullYear();
        const anchorMonthlyHours: Record<string, number> = {};
        for (const anchor of filteredAnchors) {
          const existingHours = existingSchedules
            .filter((s) => {
              if (s.anchorId !== anchor.id) return false;
              const sDate = new Date(s.date);
              return sDate.getMonth() === currentMonth && sDate.getFullYear() === currentYear;
            })
            .reduce((acc, s) => {
              const sTime = new Date(`2024-01-01T${s.startTime}`);
              const eTime = new Date(`2024-01-01T${s.endTime}`);
              return acc + (eTime.getTime() - sTime.getTime()) / (1000 * 60 * 60);
            }, 0);
          anchorMonthlyHours[anchor.id] = existingHours;
        }

        let generatedCount = 0;
        let skippedConflict = 0;
        let skippedHours = 0;

        let currentDate = new Date(start);
        while (currentDate <= end) {
          const dateStr = currentDate.toISOString().split('T')[0];

          for (const room of filteredRooms) {
            // 检查直播间是否在允许的开播时间范围（10:00 前开播，20:00 后结束）
            const roomOpen = room.openTime || '00:00';
            const roomClose = room.closeTime || '24:00';
            if (roomOpen > '10:00') continue;
            if (roomClose < '20:00') continue;

            for (const slot of fixedSlots) {
              const anchor = filteredAnchors[slot.anchorIdx];

              // 月度工时检查
              const slotHours =
                (new Date(`2024-01-01T${slot.endTime}`).getTime() -
                  new Date(`2024-01-01T${slot.startTime}`).getTime()) /
                (1000 * 60 * 60);

              if ((anchorMonthlyHours[anchor.id] || 0) + slotHours > anchor.monthlyHours) {
                skippedHours++;
                continue;
              }

              // 冲突检查
              if (hasRoomConflict(room.id, dateStr, slot.startTime, slot.endTime)) {
                skippedConflict++;
                continue;
              }
              if (hasAnchorConflict(anchor.id, dateStr, slot.startTime, slot.endTime)) {
                skippedConflict++;
                continue;
              }

              newSchedules.push({
                id: generateId(),
                anchorId: anchor.id,
                roomId: room.id,
                ruleId: globalRuleId || anchor.defaultRuleId,
                date: dateStr,
                startTime: slot.startTime,
                endTime: slot.endTime,
                status: 'pending',
                anchorName: anchor.name,
                roomName: room.name,
                ruleName:
                  (globalRuleId && rules.find((r) => r.id === globalRuleId)?.name) ||
                  (anchor.defaultRuleId && rules.find((r) => r.id === anchor.defaultRuleId)?.name),
                createdAt: getNow(),
                updatedAt: getNow(),
              });

              anchorMonthlyHours[anchor.id] = (anchorMonthlyHours[anchor.id] || 0) + slotHours;
              generatedCount++;
            }
          }

          currentDate.setDate(currentDate.getDate() + 1);
        }

        if (newSchedules.length === 0) {
          let errorMsg = '无法为选中的主播生成任何排班。\n\n可能原因：';
          if (skippedHours > 0) errorMsg += `\n1. 主播已达月度直播时长上限（跳过 ${skippedHours} 个时段）`;
          if (skippedConflict > 0) errorMsg += `\n2. 直播间/主播存在已有排班冲突（跳过 ${skippedConflict} 个时段）`;
          errorMsg += '\n3. 直播间开放时间不覆盖 10:00-20:00 范围';
          errorMsg += '\n\n建议：';
          errorMsg += '\n- 提高主播的月度时长上限';
          errorMsg += '\n- 先清除目标日期的已有排班';
          errorMsg += '\n- 调整直播间开放时间为 10:00 前 - 20:00 后';
          return { success: false, message: errorMsg, scheduleCount: 0 };
        }

        // 保存到状态
        set((state) => {
          const newState = { ...state, schedules: [...state.schedules, ...newSchedules] };
          saveToStorage(newState);
          return newState;
        });

        let successMsg = `✅ 成功生成 ${newSchedules.length} 条排班（双主播固定时段模式）！\n\n`;
        successMsg += '📊 排班结构（单日每直播间）：\n';
        successMsg += `• 10:00-13:00 ${filteredAnchors[0].name}（3小时）\n`;
        successMsg += `• 13:00-15:00 ${filteredAnchors[1].name}（2小时）\n`;
        successMsg += `• 15:00-17:00 ${filteredAnchors[0].name}（2小时）\n`;
        successMsg += `• 17:00-20:00 ${filteredAnchors[1].name}（3小时）\n`;
        successMsg += `\n• 每日每直播间合计 10 小时，A/B 主播各 5 小时无缝衔接\n`;
        if (skippedHours > 0) successMsg += `\n⚠️ 因月度时长上限跳过 ${skippedHours} 条排班`;
        if (skippedConflict > 0) successMsg += `\n⚠️ 因时间冲突跳过 ${skippedConflict} 条排班`;
        successMsg += '\n💡 提示：可在"排班管理"界面查看详细排班并进行调整';
        return { success: true, message: successMsg, scheduleCount: newSchedules.length };
      }

      // ================================
      // 原有逻辑：3 位及以上主播 / 单主播
      // ================================

      interface AnchorConfig {
        anchor: typeof filteredAnchors[0];
        ruleId: string;
        rule: typeof rules[0];
        roomIds: string[];
        monthlyTotalHours: number;
        cycleIndex: number;
      }

      const anchorConfigs: AnchorConfig[] = [];
      const currentMonth = start.getMonth();
      const currentYear = start.getFullYear();
      let anchorSequenceIndex = 0;

      for (const anchor of filteredAnchors) {
        let ruleId: string | undefined;
        let assignedRoomIds: string[] = [];

        if (globalRuleId) {
          ruleId = globalRuleId;
        } else if (anchor.defaultRuleId) {
          ruleId = anchor.defaultRuleId;
        }

        if (!ruleId) continue;
        const rule = rules.find((r) => r.id === ruleId);
        if (!rule || !rule.cycles.length) continue;

        if (anchor.defaultRoomIds && anchor.defaultRoomIds.length > 0) {
          assignedRoomIds = anchor.defaultRoomIds.filter(
            (rid) => activeRoomIds.has(rid) && selectedRoomIds.has(rid)
          );
          if (assignedRoomIds.length === 0) {
            assignedRoomIds = filteredRooms.map((r) => r.id);
          }
        } else if (anchor.defaultRoomId && activeRoomIds.has(anchor.defaultRoomId) && selectedRoomIds.has(anchor.defaultRoomId)) {
          assignedRoomIds = [anchor.defaultRoomId];
        } else {
          assignedRoomIds = filteredRooms.map((r) => r.id);
        }

        if (assignedRoomIds.length === 0) continue;

        const existingHours = existingSchedules
          .filter((s) => {
            if (s.anchorId !== anchor.id) return false;
            const sDate = new Date(s.date);
            return sDate.getMonth() === currentMonth && sDate.getFullYear() === currentYear;
          })
          .reduce((acc, s) => {
            const sTime = new Date(`2024-01-01T${s.startTime}`);
            const eTime = new Date(`2024-01-01T${s.endTime}`);
            return acc + (eTime.getTime() - sTime.getTime()) / (1000 * 60 * 60);
          }, 0);

        anchorConfigs.push({
          anchor,
          ruleId,
          rule,
          roomIds: assignedRoomIds,
          monthlyTotalHours: existingHours,
          cycleIndex: anchorSequenceIndex % Math.max(rule.cycles.length, 1),
        });
        anchorSequenceIndex++;
      }

      if (anchorConfigs.length === 0) {
        let errorMsg = '无法为选中的主播生成排班配置。';
        if (!globalRuleId) {
          errorMsg += '\n\n原因：未选择全局规则，且主播未设置默认规则或默认直播间';
          errorMsg += '\n\n解决方案：';
          errorMsg += '\n1. 在主播管理中为主播设置默认规则和默认直播间';
          errorMsg += '\n2. 或者在上方选择一个全局排班规则';
        } else {
          errorMsg += '\n\n请确保已选择直播间';
        }
        return { success: false, message: errorMsg, scheduleCount: 0 };
      }

      const hasRoomConflict = (roomId: string, dateStr: string, startTime: string, endTime: string) => {
        const checkList = [...existingSchedules, ...newSchedules];
        for (const s of checkList) {
          if (s.roomId !== roomId || s.date !== dateStr) continue;
          if (!(s.endTime <= startTime || s.startTime >= endTime)) return true;
        }
        return false;
      };

      const hasAnchorConflict = (anchorId: string, dateStr: string, startTime: string, endTime: string) => {
        const checkList = [...existingSchedules, ...newSchedules];
        for (const s of checkList) {
          if (s.anchorId !== anchorId || s.date !== dateStr) continue;
          if (!(s.endTime <= startTime || s.startTime >= endTime)) return true;
        }
        return false;
      };

      const timeToDate = (currentDate: Date, timeStr: string): Date => {
        const d = new Date(currentDate);
        const [h, m] = timeStr.split(':').map(Number);
        d.setHours(h, m, 0, 0);
        return d;
      };

      const formatTime = (d: Date): string => {
        const h = String(d.getHours()).padStart(2, '0');
        const m = String(d.getMinutes()).padStart(2, '0');
        return `${h}:${m}`;
      };

      let currentDate = new Date(start);
      while (currentDate <= end) {
        const dateStr = currentDate.toISOString().split('T')[0];

        for (const room of filteredRooms) {
          const roomOpen = timeToDate(currentDate, room.openTime);
          const roomCloseHour = parseInt(room.closeTime.split(':')[0]);
          const roomCloseMinute = parseInt(room.closeTime.split(':')[1]) || 0;
          const roomClose = new Date(currentDate);
          if (roomCloseHour === 24) {
            roomClose.setHours(23, 59, 0, 0);
          } else {
            roomClose.setHours(roomCloseHour, roomCloseMinute, 0, 0);
          }

          let timePointer = new Date(roomOpen);
          const roomId = room.id;

          let roomIterations = 0;
          const roomMaxLoops = 200;
          let roundRobinIndex = 0;

          const roomAnchors = anchorConfigs.filter((c) => {
            if (c.monthlyTotalHours >= c.anchor.monthlyHours) return false;
            if (!c.roomIds.includes(roomId)) return false;
            return true;
          });

          roomAnchors.sort((a, b) => {
            const ra = (a.anchor.monthlyHours - a.monthlyTotalHours) / a.anchor.monthlyHours;
            const rb = (b.anchor.monthlyHours - b.monthlyTotalHours) / b.anchor.monthlyHours;
            if (rb !== ra) return rb - ra;
            if (a.anchor.type !== b.anchor.type) {
              return a.anchor.type === 'fulltime' ? -1 : 1;
            }
            return a.anchor.name.localeCompare(b.anchor.name);
          });

          while (timePointer < roomClose && roomIterations < roomMaxLoops && newSchedules.length <= 1000) {
            roomIterations++;

            const availableAnchors = roomAnchors.filter((c) => {
              return c.monthlyTotalHours < c.anchor.monthlyHours;
            });

            if (availableAnchors.length === 0) break;

            let scheduled = false;
            let tryCount = 0;

            while (!scheduled && tryCount < availableAnchors.length) {
              const config = availableAnchors[roundRobinIndex % availableAnchors.length];
              roundRobinIndex++;
              tryCount++;

              if (config.monthlyTotalHours >= config.anchor.monthlyHours) continue;

              const cycleCount = config.rule.cycles.length;
              const currentCycle = config.rule.cycles[config.cycleIndex % cycleCount];
              const cycleWorkHours = currentCycle.workHours;
              const remainingAllowed = config.anchor.monthlyHours - config.monthlyTotalHours;
              const remainingRoomHours = (roomClose.getTime() - timePointer.getTime()) / (1000 * 60 * 60);

              if (remainingAllowed <= 0) continue;
              if (remainingRoomHours <= 0) continue;

              let workHours = Math.min(cycleWorkHours, remainingAllowed, remainingRoomHours);
              if (workHours < 1) {
                if (remainingAllowed >= 1 && remainingRoomHours >= 1) {
                  workHours = Math.min(remainingAllowed, remainingRoomHours);
                } else {
                  continue;
                }
              }

              const workMinutes = Math.round(workHours * 60);
              const endTime = new Date(timePointer);
              endTime.setMinutes(timePointer.getMinutes() + workMinutes);

              if (endTime > roomClose) {
                endTime.setTime(roomClose.getTime());
              }

              const actualHours = (endTime.getTime() - timePointer.getTime()) / (1000 * 60 * 60);
              if (actualHours < 1) continue;

              const startTimeStr = formatTime(timePointer);
              const endTimeStr = formatTime(endTime);

              if (hasRoomConflict(roomId, dateStr, startTimeStr, endTimeStr)) {
                config.cycleIndex++;
                continue;
              }
              if (hasAnchorConflict(config.anchor.id, dateStr, startTimeStr, endTimeStr)) {
                config.cycleIndex++;
                continue;
              }

              newSchedules.push({
                id: generateId(),
                anchorId: config.anchor.id,
                roomId: room.id,
                ruleId: config.ruleId,
                date: dateStr,
                startTime: startTimeStr,
                endTime: endTimeStr,
                status: 'pending',
                anchorName: config.anchor.name,
                roomName: room.name,
                ruleName: config.rule.name,
                createdAt: getNow(),
                updatedAt: getNow(),
              });

              config.monthlyTotalHours += actualHours;
              config.cycleIndex++;
              timePointer = new Date(endTime);
              scheduled = true;
              break;
            }

            if (!scheduled) {
              const allOnDay = [...existingSchedules, ...newSchedules].filter(
                (s) => s.date === dateStr && s.roomId === roomId
              );
              let nextTime: Date | null = null;
              for (const s of allOnDay) {
                const sStart = timeToDate(currentDate, s.startTime);
                const sEnd = timeToDate(currentDate, s.endTime);
                if (timePointer >= sStart && timePointer < sEnd) {
                  if (nextTime === null || sEnd < nextTime) nextTime = sEnd;
                }
              }

              if (nextTime) {
                timePointer = new Date(nextTime);
              } else {
                timePointer = new Date(timePointer.getTime() + 30 * 60 * 1000);
              }
            }
          }
        }

        currentDate.setDate(currentDate.getDate() + 1);
      }

      if (newSchedules.length === 0) {
        let errorMsg = '无法为选中的主播生成任何排班。\n\n可能原因：';
        errorMsg += '\n1. 主播已达到月度直播时长上限';
        errorMsg += '\n2. 直播间开放时间范围内已被其他排班占用';
        errorMsg += '\n3. 排班规则与直播间开放时间不匹配（例如休息时间过长）';
        errorMsg += '\n\n建议：';
        errorMsg += '\n- 调整排班日期范围';
        errorMsg += '\n- 选择不同的排班规则';
        errorMsg += '\n- 提高主播的月度时长上限';
        return { success: false, message: errorMsg, scheduleCount: 0 };
      }

      // 保存到状态
      set((state) => {
        const newState = { ...state, schedules: [...state.schedules, ...newSchedules] };
        saveToStorage(newState);
        return newState;
      });

      // 生成详细的成功信息
      const anchorStats = new Map<string, number>();
      newSchedules.forEach((s) => {
        const current = anchorStats.get(s.anchorName) || 0;
        const hours =
          (new Date(`2024-01-01T${s.endTime}`).getTime() -
            new Date(`2024-01-01T${s.startTime}`).getTime()) /
          (1000 * 60 * 60);
        anchorStats.set(s.anchorName, current + hours);
      });

      let successMsg = `✅ 成功生成 ${newSchedules.length} 条排班！\n\n`;
      successMsg += '📊 排班统计：\n';
      anchorStats.forEach((hours, anchorName) => {
        const config = anchorConfigs.find((c) => c.anchor.name === anchorName);
        const targetHours = config?.anchor.monthlyHours || 0;
        successMsg += `• ${anchorName}: ${Math.round(hours * 10) / 10}小时 (本次新增，目标 ${targetHours}小时)\n`;
      });

      const roomStats = new Map<string, number>();
      newSchedules.forEach((s) => {
        roomStats.set(s.roomName, (roomStats.get(s.roomName) || 0) + 1);
      });
      if (roomStats.size > 1) {
        successMsg += '\n🏠 直播间分布：\n';
        roomStats.forEach((count, roomName) => {
          successMsg += `• ${roomName}: ${count}条\n`;
        });
      }

      const fullAnchors = anchorConfigs.filter((c) => c.monthlyTotalHours >= c.anchor.monthlyHours);
      if (fullAnchors.length > 0) {
        successMsg += '\n⚠️ 已达月度上限的主播：\n';
        fullAnchors.forEach((c) => {
          successMsg += `• ${c.anchor.name}: 已排 ${Math.round(c.monthlyTotalHours * 10) / 10}小时 (上限 ${c.anchor.monthlyHours}小时)\n`;
        });
      }

      successMsg += '\n💡 提示：可在"排班管理"界面查看详细排班并进行调整';
      return { success: true, message: successMsg, scheduleCount: newSchedules.length };
    },
  };
});
