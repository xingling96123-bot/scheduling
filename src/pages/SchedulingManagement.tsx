import { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, X, Save, Calendar, Download, RefreshCw, CheckCircle, Bell, Users, BarChart3, ChevronLeft, ChevronRight, LayoutGrid, List, Trash, Tv, Clock } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useScheduleStore } from '../store';
import type { ScheduleDetail, AnchorMonthlyStats } from '../types';

export function SchedulingManagement() {
  const {
    anchors,
    rooms,
    rules,
    schedules,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    deleteSchedulesByDate,
    deleteSchedulesByMonth,
    confirmSchedule,
    confirmAllSchedules,
    generateSchedule,
  } = useScheduleStore();

  const [showModal, setShowModal] = useState(false);
  const [showAutoModal, setShowAutoModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleDetail | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'day' | 'month'>('day');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [formData, setFormData] = useState({
    anchorId: '',
    roomId: '',
    ruleId: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '08:00',
    endTime: '11:00',
  });
  const [autoFormData, setAutoFormData] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    ruleId: '',
    anchorIds: [] as string[],
    roomIds: [] as string[],
  });
  const [showReminder, setShowReminder] = useState(false);
  const [autoScheduleMessage, setAutoScheduleMessage] = useState<{ success: boolean; message: string } | null>(null);

  const pendingCount = useMemo(
    () => schedules.filter((s) => s.status === 'pending').length,
    [schedules]
  );
  const confirmedCount = useMemo(
    () => schedules.filter((s) => s.status === 'confirmed').length,
    [schedules]
  );
  const activeRooms = useMemo(() => rooms.filter((r) => r.status === 'active'), [rooms]);

  const filteredSchedules = useMemo(() => {
    let result = schedules.filter((s) => s.date === selectedDate);
    if (selectedRoomId !== 'all') {
      result = result.filter((s) => s.roomId === selectedRoomId);
    }
    return result.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedules, selectedDate, selectedRoomId]);

  const monthDates = useMemo(() => {
    const { year, month } = currentMonth;
    if (isNaN(year) || isNaN(month)) {
      return [];
    }
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    if (isNaN(firstDay.getTime()) || isNaN(lastDay.getTime())) {
      return [];
    }
    const dates: Date[] = [];

    const startDayOfWeek = firstDay.getDay();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      if (!isNaN(date.getTime())) {
        dates.push(date);
      }
    }

    for (let d = 1; d <= lastDay.getDate(); d++) {
      const date = new Date(year, month, d);
      if (!isNaN(date.getTime())) {
        dates.push(date);
      }
    }

    const endDayOfWeek = lastDay.getDay();
    for (let i = 1; i < 7 - endDayOfWeek; i++) {
      const date = new Date(year, month + 1, i);
      if (!isNaN(date.getTime())) {
        dates.push(date);
      }
    }

    return dates;
  }, [currentMonth]);

  const schedulesByRoom = useMemo(() => {
    const grouped: Record<string, ScheduleDetail[]> = {};
    schedules.forEach((s) => {
      if (!grouped[s.roomId]) {
        grouped[s.roomId] = [];
      }
      grouped[s.roomId].push(s);
    });
    return grouped;
  }, [schedules]);

  const anchorMonthlyStats = useMemo((): AnchorMonthlyStats[] => {
    const { year, month } = currentMonth;

    return anchors.map((anchor) => {
      const monthSchedules = schedules.filter((s) => {
        if (s.anchorId !== anchor.id) return false;
        const sDate = new Date(s.date);
        return sDate.getMonth() === month && sDate.getFullYear() === year;
      });

      const scheduledHours = monthSchedules.reduce((acc, s) => {
        const start = new Date(`2024-01-01T${s.startTime}`);
        const end = new Date(`2024-01-01T${s.endTime}`);
        return acc + (end.getTime() - start.getTime()) / (1000 * 60 * 60);
      }, 0);

      return {
        anchorId: anchor.id,
        anchorName: anchor.name,
        type: anchor.type,
        targetHours: anchor.monthlyHours,
        scheduledHours: Math.round(scheduledHours * 10) / 10,
        remainingHours: Math.max(0, Math.round((anchor.monthlyHours - scheduledHours) * 10) / 10),
      };
    });
  }, [anchors, schedules, currentMonth]);

  const monthStats = useMemo(() => {
    const { year, month } = currentMonth;
    const monthSchedules = schedules.filter((s) => {
      const sDate = new Date(s.date);
      return sDate.getMonth() === month && sDate.getFullYear() === year;
    });
    return {
      total: monthSchedules.length,
      confirmed: monthSchedules.filter((s) => s.status === 'confirmed').length,
      pending: monthSchedules.filter((s) => s.status === 'pending').length,
    };
  }, [schedules, currentMonth]);

  const getAnchorColorStyle = (anchorId: string) => {
    const colorMap: Record<string, { bg: string; text: string; border: string }> = {
      '1': { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
      '2': { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
      '3': { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
      '4': { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' },
      '5': { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
      '6': { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-200' },
      '7': { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-200' },
      '8': { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-200' },
      '9': { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
      '10': { bg: 'bg-cyan-100', text: 'text-cyan-800', border: 'border-cyan-200' },
    };
    const colorPalettes = [
      { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' },
      { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
      { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
      { bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' },
      { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-200' },
      { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-200' },
      { bg: 'bg-indigo-100', text: 'text-indigo-800', border: 'border-indigo-200' },
      { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-200' },
      { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
      { bg: 'bg-cyan-100', text: 'text-cyan-800', border: 'border-cyan-200' },
    ];
    if (!anchorId) {
      return { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-200' };
    }
    if (colorMap[anchorId]) return colorMap[anchorId];
    const fallbackIndex = parseInt(anchorId) % colorPalettes.length;
    return colorPalettes[isNaN(fallbackIndex) ? 0 : fallbackIndex];
  };

  const getProgressPercent = (stats: AnchorMonthlyStats) => {
    if (stats.targetHours === 0) return 0;
    return Math.min(100, Math.round((stats.scheduledHours / stats.targetHours) * 100));
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 100) return 'bg-gradient-to-r from-green-400 to-emerald-500';
    if (percent >= 80) return 'bg-gradient-to-r from-blue-400 to-cyan-500';
    if (percent >= 50) return 'bg-gradient-to-r from-yellow-400 to-amber-500';
    return 'bg-gradient-to-r from-orange-400 to-red-400';
  };

  const getMonthName = () => {
    const months = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
    return `${currentMonth.year}年 ${months[currentMonth.month]}`;
  };

  const getSchedulesForDate = (date: Date) => {
    if (!date || isNaN(date.getTime())) {
      return [];
    }
    const dateStr = date.toISOString().split('T')[0];
    return schedules.filter((s) => s.date === dateStr);
  };

  const handleOpenModal = (schedule?: ScheduleDetail, date?: string) => {
    if (schedule) {
      setEditingSchedule(schedule);
      setFormData({
        anchorId: schedule.anchorId,
        roomId: schedule.roomId,
        ruleId: schedule.ruleId || '',
        date: schedule.date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
      });
    } else {
      const firstAnchor = anchors[0];
      const defaultRoomId = firstAnchor?.defaultRoomId || rooms[0]?.id || '';
      const defaultRuleId = firstAnchor?.defaultRuleId || '';
      setEditingSchedule(null);
      setFormData({
        anchorId: firstAnchor?.id || '',
        roomId: defaultRoomId,
        ruleId: defaultRuleId,
        date: date || selectedDate,
        startTime: '08:00',
        endTime: '11:00',
      });
    }
    setShowModal(true);
  };

  const handleAnchorChange = (anchorId: string) => {
    const anchor = anchors.find((a) => a.id === anchorId);
    setFormData((prev) => ({
      ...prev,
      anchorId,
      roomId: anchor?.defaultRoomId || prev.roomId,
      ruleId: anchor?.defaultRuleId || prev.ruleId,
    }));
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingSchedule(null);
  };

  const handleSubmit = () => {
    if (!formData.anchorId || !formData.roomId) return;

    if (editingSchedule) {
      const result = updateSchedule(editingSchedule.id, formData);
      if (result.success) {
        handleCloseModal();
      } else {
        alert(result.message || '更新失败');
      }
    } else {
      const result = addSchedule(formData);
      if (result.success) {
        handleCloseModal();
      } else {
        alert(result.message || '添加失败');
      }
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('确定要删除该排班吗？')) {
      deleteSchedule(id);
    }
  };

  const handleGenerateSchedule = () => {
    const result = generateSchedule({
      startDate: autoFormData.startDate,
      endDate: autoFormData.endDate,
      ruleId: autoFormData.ruleId || undefined,
      anchorIds: autoFormData.anchorIds,
      roomIds: autoFormData.roomIds,
    });

    if (result.success) {
      setShowAutoModal(false);
      setAutoFormData({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        ruleId: '',
        anchorIds: [],
        roomIds: [],
      });
      setAutoScheduleMessage({ success: true, message: result.message });
      setTimeout(() => setAutoScheduleMessage(null), 5000);
    } else {
      setAutoScheduleMessage({ success: false, message: result.message });
    }
  };

  const handleExportExcel = () => {
    const data = schedules.map((s) => ({
      主播: s.anchorName,
      直播间: s.roomName,
      规则: s.ruleName || '-',
      日期: s.date,
      开始时间: s.startTime,
      结束时间: s.endTime,
      状态: s.status === 'confirmed' ? '已确认' : '待确认',
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '排班表');
    XLSX.writeFile(workbook, `主播排班表_${new Date().toLocaleDateString()}.xlsx`);
  };

  const handleConfirmAll = () => {
    confirmAllSchedules(selectedDate);
    setShowReminder(true);
    setTimeout(() => setShowReminder(false), 3000);
  };

  const handleClearDay = () => {
    if (confirm(`确定要清除 ${selectedDate} 的所有排班吗？此操作不可撤销。`)) {
      deleteSchedulesByDate(selectedDate);
    }
  };

  const handleClearMonth = () => {
    const months = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
    const monthName = `${currentMonth.year}年${months[currentMonth.month]}`;
    if (confirm(`确定要清除 ${monthName} 的所有排班吗？此操作不可撤销。`)) {
      deleteSchedulesByMonth(currentMonth.year, currentMonth.month);
    }
  };

  const toggleAnchorSelection = (anchorId: string) => {
    setAutoFormData((prev) => ({
      ...prev,
      anchorIds: prev.anchorIds.includes(anchorId)
        ? prev.anchorIds.filter((id) => id !== anchorId)
        : [...prev.anchorIds, anchorId],
    }));
  };

  const toggleRoomSelection = (roomId: string) => {
    setAutoFormData((prev) => ({
      ...prev,
      roomIds: prev.roomIds.includes(roomId)
        ? prev.roomIds.filter((id) => id !== roomId)
        : [...prev.roomIds, roomId],
    }));
  };

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 0) {
        return { year: prev.year - 1, month: 11 };
      }
      return { ...prev, month: prev.month - 1 };
    });
  };

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 11) {
        return { year: prev.year + 1, month: 0 };
      }
      return { ...prev, month: prev.month + 1 };
    });
  };

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      <div className="p-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">排班管理</h1>
            <p className="text-slate-500 mt-2">预览与管理主播排班，支持自动排班和Excel导出</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-white rounded-2xl shadow-md p-1.5 border border-orange-100">
              <button
                onClick={() => setViewMode('day')}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${viewMode === 'day' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md' : 'text-slate-600 hover:bg-orange-50'}`}
              >
                <List size={16} />
                日视图
              </button>
              <button
                onClick={() => setViewMode('month')}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${viewMode === 'month' ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md' : 'text-slate-600 hover:bg-orange-50'}`}
              >
                <LayoutGrid size={16} />
                月视图
              </button>
            </div>
            <button
              onClick={() => setShowAutoModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-5 py-2.5 rounded-2xl hover:from-blue-600 hover:to-cyan-600 transition-all shadow-md hover:shadow-lg font-medium"
            >
              <RefreshCw size={18} />
              自动排班
            </button>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white px-5 py-2.5 rounded-2xl hover:from-orange-600 hover:to-amber-600 transition-all shadow-md hover:shadow-lg font-medium"
            >
              <Plus size={18} />
              手动添加
            </button>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-5 py-2.5 rounded-2xl hover:from-green-600 hover:to-emerald-600 transition-all shadow-md hover:shadow-lg font-medium"
            >
              <Download size={18} />
              导出
            </button>
            <button
              onClick={handleClearDay}
              className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-rose-500 text-white px-5 py-2.5 rounded-2xl hover:from-red-600 hover:to-rose-600 transition-all shadow-md hover:shadow-lg font-medium"
              title="清除当日排班"
            >
              <Trash size={18} />
              清除当日
            </button>
            <button
              onClick={handleClearMonth}
              className="flex items-center gap-2 bg-gradient-to-r from-red-700 to-red-800 text-white px-5 py-2.5 rounded-2xl hover:from-red-800 hover:to-red-900 transition-all shadow-md hover:shadow-lg font-medium"
              title="清除当月排班"
            >
              <Trash2 size={18} />
              清除当月
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">总排班次</p>
                <p className="text-3xl font-bold text-slate-800">{schedules.length}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-xl">
                <Calendar className="text-orange-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-yellow-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">待确认</p>
                <p className="text-3xl font-bold text-yellow-600">{pendingCount}</p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-xl">
                <Bell className="text-yellow-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-green-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">已确认</p>
                <p className="text-3xl font-bold text-green-600">{confirmedCount}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-xl">
                <CheckCircle className="text-green-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-blue-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">总主播数</p>
                <p className="text-3xl font-bold text-blue-600">{anchors.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-xl">
                <Users className="text-blue-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-amber-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">总直播间数</p>
                <p className="text-3xl font-bold text-amber-600">{activeRooms.length}</p>
              </div>
              <div className="bg-amber-100 p-3 rounded-xl">
                <Tv className="text-amber-500" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Reminder Toast */}
        {showReminder && (
          <div className="fixed top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg flex items-center gap-2 z-50 animate-pulse">
            <Bell size={20} />
            排班已提交并发送提醒！
          </div>
        )}
        {autoScheduleMessage && (
          <div className="fixed top-4 right-4 text-white px-6 py-3 rounded-2xl shadow-lg flex items-center gap-2 z-50 animate-pulse">
            <Bell size={20} />
            {autoScheduleMessage.message}
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          <div className="xl:col-span-3 space-y-6">
            {viewMode === 'day' ? (
              <>
                {/* Day View Controls */}
                <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Calendar className="text-orange-500" size={20} />
                        <input
                          type="date"
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="px-4 py-2 border-2 border-orange-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm font-medium bg-orange-50"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Tv className="text-amber-500" size={20} />
                        <select
                          value={selectedRoomId}
                          onChange={(e) => setSelectedRoomId(e.target.value)}
                          className="px-4 py-2 border-2 border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm font-medium bg-amber-50"
                        >
                          <option value="all">全部直播间</option>
                          {activeRooms.map((room) => (
                            <option key={room.id} value={room.id}>
                              {room.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 bg-yellow-50 px-4 py-2 rounded-xl border border-yellow-200">
                        <Bell className="text-yellow-600" size={16} />
                        <span className="text-sm text-yellow-700 font-medium">
                          待确认: {filteredSchedules.filter((s) => s.status === 'pending').length}
                        </span>
                      </div>
                      <button
                        onClick={handleConfirmAll}
                        className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-xl hover:from-green-600 hover:to-emerald-600 transition-all shadow-md font-medium text-sm"
                      >
                        <CheckCircle size={16} />
                        确认今日
                      </button>
                    </div>
                  </div>
                </div>

                {/* Schedules by Room */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-100">
                  <div className="p-5 bg-gradient-to-r from-slate-50 to-orange-50 border-b border-orange-100">
                    <h2 className="font-bold text-slate-800 text-lg">
                      {selectedDate} 排班安排
                      <span className="text-sm font-normal text-slate-500 ml-2">（按直播间分列显示）</span>
                    </h2>
                  </div>
                  <div className="p-5">
                    {(() => {
                      const displayRooms =
                        selectedRoomId === 'all' ? activeRooms : activeRooms.filter((r) => r.id === selectedRoomId);

                      if (displayRooms.length === 0) {
                        return (
                          <div className="text-center py-12">
                            <Tv className="text-slate-300 mx-auto mb-3" size={48} />
                            <p className="text-slate-500">没有可用的直播间</p>
                          </div>
                        );
                      }

                      return (
                        <div className={`grid gap-4 ${displayRooms.length === 1 ? 'grid-cols-1' : displayRooms.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
                          {displayRooms.map((room) => {
                            const roomSchedules = schedules
                              .filter((s) => s.date === selectedDate && s.roomId === room.id)
                              .sort((a, b) => a.startTime.localeCompare(b.startTime));

                            return (
                              <div
                                key={room.id}
                                className="border border-slate-200 rounded-2xl overflow-hidden bg-white hover:shadow-lg transition-all"
                              >
                                <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-orange-100">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Tv className="text-amber-600" size={18} />
                                    <div className="font-bold text-slate-800">{room.name}</div>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs text-slate-600">
                                    <Clock size={12} />
                                    {room.openTime} - {room.closeTime}
                                    <span className="mx-1">|</span>
                                    <span className="text-orange-600 font-medium">{roomSchedules.length} 条排班</span>
                                  </div>
                                </div>
                                <div className="p-3 space-y-2 max-h-96 overflow-y-auto">
                                  {roomSchedules.length === 0 ? (
                                    <div className="text-center py-8">
                                      <Calendar className="text-slate-200 mx-auto mb-2" size={32} />
                                      <p className="text-sm text-slate-400">暂无排班</p>
                                      <button
                                        onClick={() =>
                                          handleOpenModal(undefined, selectedDate)
                                        }
                                        className="mt-2 text-xs text-orange-500 hover:text-orange-600 font-medium"
                                      >
                                        + 添加排班
                                      </button>
                                    </div>
                                  ) : (
                                    roomSchedules.map((schedule) => {
                                      const colorStyle = getAnchorColorStyle(schedule.anchorId);
                                      return (
                                        <div
                                          key={schedule.id}
                                          className={`p-3 rounded-xl border-2 transition-all ${schedule.status === 'confirmed' ? `border-green-200 ${colorStyle.bg} bg-opacity-60` : `border-yellow-200 ${colorStyle.bg} bg-opacity-40`}`}
                                        >
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                              <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <span
                                                  className={`inline-block w-2.5 h-2.5 rounded-full ${colorStyle.bg} ${colorStyle.border}`}
                                                ></span>
                                                <span
                                                  className={`font-semibold text-sm ${colorStyle.text} truncate`}
                                                >
                                                  {schedule.anchorName}
                                                </span>
                                                <span
                                                  className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${schedule.status === 'confirmed' ? 'bg-green-200 text-green-800' : 'bg-yellow-200 text-yellow-800'}`}
                                                >
                                                  {schedule.status === 'confirmed' ? '已确认' : '待确认'}
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-1.5 text-sm text-slate-700 font-medium">
                                                <Clock size={14} className="text-slate-400" />
                                                {schedule.startTime} - {schedule.endTime}
                                              </div>
                                              {schedule.ruleName && (
                                                <div className="text-xs text-slate-500 mt-1">
                                                  规则: {schedule.ruleName}
                                                </div>
                                              )}
                                            </div>
                                            <div className="flex gap-1 flex-shrink-0">
                                              {schedule.status === 'pending' && (
                                                <button
                                                  onClick={() => confirmSchedule(schedule.id)}
                                                  className="text-green-600 hover:text-green-700 hover:bg-green-100 p-1.5 rounded-lg transition-all"
                                                  title="确认"
                                                >
                                                  <CheckCircle size={16} />
                                                </button>
                                              )}
                                              <button
                                                onClick={() => handleOpenModal(schedule)}
                                                className="text-slate-600 hover:text-orange-500 hover:bg-orange-100 p-1.5 rounded-lg transition-all"
                                                title="编辑"
                                              >
                                                <Edit size={16} />
                                              </button>
                                              <button
                                                onClick={() => handleDelete(schedule.id)}
                                                className="text-slate-600 hover:text-red-500 hover:bg-red-100 p-1.5 rounded-lg transition-all"
                                                title="删除"
                                              >
                                                <Trash2 size={16} />
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Month View Header */}
                <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={prevMonth}
                        className="p-2.5 hover:bg-orange-100 rounded-xl transition-colors"
                      >
                        <ChevronLeft size={20} className="text-slate-600" />
                      </button>
                      <h2 className="text-xl font-bold text-slate-800">{getMonthName()}</h2>
                      <button
                        onClick={nextMonth}
                        className="p-2.5 hover:bg-orange-100 rounded-xl transition-colors"
                      >
                        <ChevronRight size={20} className="text-slate-600" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-full ring-2 ring-orange-400 bg-white"></span>
                        今日
                      </div>
                      <select
                        value={selectedRoomId}
                        onChange={(e) => setSelectedRoomId(e.target.value)}
                        className="px-3 py-2 border-2 border-amber-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm font-medium bg-amber-50"
                      >
                        <option value="all">全部直播间</option>
                        {activeRooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            {room.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-wrap">
                    <span className="text-xs text-slate-500">主播颜色:</span>
                    <div className="flex flex-wrap gap-2">
                      {anchors.map((anchor) => {
                        const colorStyle = getAnchorColorStyle(anchor.id);
                        return (
                          <div
                            key={anchor.id}
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${colorStyle.bg} ${colorStyle.border} border`}
                          >
                            <span className={`w-2 h-2 rounded-full ${colorStyle.bg} ${colorStyle.border} border`}></span>
                            <span className={`text-xs font-medium ${colorStyle.text}`}>{anchor.name}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="ml-auto flex items-center gap-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-3 h-3 rounded-full bg-green-200 ring-1 ring-green-400"></span>
                        已确认
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block w-3 h-3 rounded-full bg-yellow-100 ring-1 ring-yellow-300"></span>
                        待确认
                      </div>
                      <div className="px-3 py-1.5 bg-orange-50 rounded-lg border border-orange-200 text-orange-700 font-semibold">
                        当月: {monthStats.total} 条 (已确认 {monthStats.confirmed}/待确认 {monthStats.pending})
                      </div>
                    </div>
                  </div>
                </div>

                {/* Month Calendar */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-100 p-5">
                  <div className="grid grid-cols-7 gap-2 mb-3">
                    {weekDays.map((day, idx) => (
                      <div
                        key={day}
                        className={`p-3 text-center text-sm font-bold rounded-xl ${idx === 0 || idx === 6 ? 'text-red-500 bg-red-50' : 'text-slate-600 bg-slate-50'}`}
                      >
                        周{day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {monthDates.map((date, index) => {
                      if (!date || isNaN(date.getTime())) {
                        return <div key={`empty-${index}`} className="min-h-32 p-2"></div>;
                      }
                      const dateStr = date.toISOString().split('T')[0];
                      const daySchedules = getSchedulesForDate(date).filter(
                        (s) => selectedRoomId === 'all' || s.roomId === selectedRoomId
                      );
                      const isCurrentMonth = date.getMonth() === currentMonth.month;
                      const isToday = dateStr === todayStr;
                      const dayOfWeek = date.getDay();
                      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                      return (
                        <div
                          key={index}
                          className={`min-h-32 p-2.5 rounded-2xl border-2 transition-all cursor-pointer ${!isCurrentMonth ? 'bg-slate-50 border-slate-100 opacity-40' : isToday ? 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-400 ring-2 ring-orange-300' : 'bg-white border-slate-200 hover:border-orange-300 hover:shadow-md'}`}
                          onClick={() => handleOpenModal(undefined, dateStr)}
                        >
                          <div
                            className={`text-sm font-bold mb-2 flex items-center justify-between ${!isCurrentMonth ? 'text-slate-400' : isToday ? 'text-orange-600' : isWeekend ? 'text-red-500' : 'text-slate-700'}`}
                          >
                            <span
                              className={`${isToday ? 'inline-block w-7 h-7 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full flex items-center justify-center text-xs shadow-md' : ''}`}
                            >
                              {date.getDate()}
                            </span>
                            {daySchedules.length > 0 && (
                              <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full font-semibold">
                                {daySchedules.length}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1">
                            {daySchedules.slice(0, 4).map((s) => {
                              const colorStyle = getAnchorColorStyle(s.anchorId);
                              return (
                                <div
                                  key={s.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenModal(s);
                                  }}
                                  className={`text-[11px] px-1.5 py-1 rounded-lg cursor-pointer truncate border ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border} ${s.status === 'confirmed' ? 'ring-1 ring-offset-0 ring-green-400' : 'ring-1 ring-offset-0 ring-yellow-300'} hover:shadow-sm transition-shadow`}
                                  title={`${s.anchorName} ${s.startTime}-${s.endTime}${s.status === 'confirmed' ? ' (已确认)' : ' (待确认)'}`}
                                >
                                  <span className="font-medium truncate">{s.anchorName}</span>
                                  <span className="text-[10px] opacity-75 ml-1">
                                    {s.startTime}
                                  </span>
                                </div>
                              );
                            })}
                            {daySchedules.length > 4 && (
                              <div
                                className="text-[11px] text-slate-500 px-1.5 py-1 bg-slate-100 rounded-lg font-medium text-center hover:bg-slate-200 transition-colors"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDate(dateStr);
                                  setViewMode('day');
                                }}
                              >
                                +{daySchedules.length - 4} 更多
                              </div>
                            )}
                          </div>
                          {isCurrentMonth && daySchedules.length === 0 && (
                            <div className="text-[11px] text-slate-400 text-center mt-2 hover:text-orange-500 transition-colors">
                              + 添加
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="text-orange-500" size={20} />
                <h3 className="font-bold text-slate-800">主播月度直播时长</h3>
              </div>
              {anchors.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">暂无主播数据</div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {anchorMonthlyStats.map((stats) => {
                    const percent = getProgressPercent(stats);
                    const colorStyle = getAnchorColorStyle(stats.anchorId);
                    return (
                      <div key={stats.anchorId} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block w-2.5 h-2.5 rounded-full ${colorStyle.bg} ${colorStyle.border}`}
                            ></span>
                            <span className="text-sm text-slate-700 font-semibold truncate max-w-[100px]">
                              {stats.anchorName}
                            </span>
                          </div>
                          <span className="text-xs text-slate-600 font-medium">
                            {stats.scheduledHours}/{stats.targetHours}h
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`h-2.5 rounded-full ${getProgressColor(percent)} transition-all duration-500 ease-out`}
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">
                            完成 {percent}%
                          </span>
                          <span
                            className={`font-semibold ${percent >= 100 ? 'text-green-600' : percent >= 50 ? 'text-amber-600' : 'text-orange-600'}`}
                          >
                            {stats.remainingHours > 0 ? `剩余 ${stats.remainingHours}h` : '已完成'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100">
              <div className="flex items-center gap-2 mb-4">
                <Users className="text-blue-500" size={20} />
                <h3 className="font-bold text-slate-800">排班状态统计</h3>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-xl border border-yellow-200">
                  <div className="flex items-center gap-2">
                    <Bell className="text-yellow-600" size={16} />
                    <span className="text-sm font-medium text-yellow-800">待确认</span>
                  </div>
                  <span className="text-lg font-bold text-yellow-700">{pendingCount}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-xl border border-green-200">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="text-green-600" size={16} />
                    <span className="text-sm font-medium text-green-800">已确认</span>
                  </div>
                  <span className="text-lg font-bold text-green-700">{confirmedCount}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-orange-50 rounded-xl border border-orange-200">
                  <div className="flex items-center gap-2">
                    <Calendar className="text-orange-600" size={16} />
                    <span className="text-sm font-medium text-orange-800">总排班</span>
                  </div>
                  <span className="text-lg font-bold text-orange-700">{schedules.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100">
              <div className="flex items-center gap-2 mb-4">
                <Tv className="text-amber-500" size={20} />
                <h3 className="font-bold text-slate-800">直播间统计</h3>
              </div>
              {activeRooms.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">暂无直播间数据</div>
              ) : (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {activeRooms.map((room) => {
                    const roomSchedules = schedulesByRoom[room.id] || [];
                    const confirmed = roomSchedules.filter((s) => s.status === 'confirmed').length;
                    const pending = roomSchedules.length - confirmed;
                    return (
                      <div key={room.id} className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-slate-800">{room.name}</span>
                          <span className="text-xs text-slate-600 font-medium">{roomSchedules.length} 条</span>
                        </div>
                        <div className="flex gap-2 mb-1.5">
                          {pending > 0 && (
                            <span className="px-2 py-0.5 text-[11px] bg-yellow-100 text-yellow-800 rounded-full font-bold border border-yellow-200">
                              {pending}待
                            </span>
                          )}
                          {confirmed > 0 && (
                            <span className="px-2 py-0.5 text-[11px] bg-green-100 text-green-800 rounded-full font-bold border border-green-200">
                              {confirmed}已
                            </span>
                          )}
                          {roomSchedules.length === 0 && (
                            <span className="text-xs text-slate-400">暂无排班</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock size={11} />
                          {room.openTime} - {room.closeTime}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Manual Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  {editingSchedule ? (
                    <Edit size={22} className="text-orange-500" />
                  ) : (
                    <Plus size={22} className="text-orange-500" />
                  )}
                  {editingSchedule ? '编辑排班' : '新增排班'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-xl hover:bg-slate-100"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">主播</label>
                  <select
                    value={formData.anchorId}
                    onChange={(e) => handleAnchorChange(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                  >
                    {anchors.map((anchor) => (
                      <option key={anchor.id} value={anchor.id}>
                        {anchor.name} ({anchor.type === 'fulltime' ? '全职' : '兼职'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">直播间</label>
                  <select
                    value={formData.roomId}
                    onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                  >
                    {activeRooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name} ({room.openTime}-{room.closeTime})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    排班规则 <span className="text-slate-400 font-normal">(可选)</span>
                  </label>
                  <select
                    value={formData.ruleId}
                    onChange={(e) => setFormData({ ...formData, ruleId: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                  >
                    <option value="">不使用规则</option>
                    {rules.map((rule) => (
                      <option key={rule.id} value={rule.id}>
                        {rule.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">日期</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">开始时间</label>
                    <input
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">结束时间</label>
                    <input
                      type="time"
                      value={formData.endTime}
                      onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all text-sm font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium text-sm"
                >
                  取消
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!formData.anchorId || !formData.roomId}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg font-medium text-sm"
                >
                  <Save size={18} />
                  {editingSchedule ? '保存' : '添加'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Auto Schedule Modal */}
        {showAutoModal && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl p-8 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <RefreshCw size={22} className="text-blue-500" />
                  自动排班
                </h2>
                <button
                  onClick={() => {
                    setShowAutoModal(false);
                    setAutoScheduleMessage(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-xl hover:bg-slate-100"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">开始日期</label>
                    <input
                      type="date"
                      value={autoFormData.startDate}
                      onChange={(e) => setAutoFormData({ ...autoFormData, startDate: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">结束日期</label>
                    <input
                      type="date"
                      value={autoFormData.endDate}
                      onChange={(e) => setAutoFormData({ ...autoFormData, endDate: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    全局排班规则 <span className="text-slate-400 font-normal">(可选)</span>
                  </label>
                  <select
                    value={autoFormData.ruleId}
                    onChange={(e) => setAutoFormData({ ...autoFormData, ruleId: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm font-medium"
                  >
                    <option value="">不设置全局规则</option>
                    {rules.map((rule) => (
                      <option key={rule.id} value={rule.id}>
                        {rule.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {autoFormData.ruleId
                      ? '将使用此规则为所有选中主播排班，优先使用主播绑定的直播间'
                      : '未设置时，仅对已设置默认规则和默认直播间的主播进行排班'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    选择主播 <span className="text-slate-400 font-normal">(已选 {autoFormData.anchorIds.length}/{anchors.length})</span>
                  </label>
                  <div className="flex flex-wrap gap-2 p-4 border-2 border-slate-200 rounded-xl bg-slate-50 max-h-40 overflow-y-auto">
                    {anchors.length === 0 ? (
                      <span className="text-sm text-slate-400">暂无主播</span>
                    ) : (
                      anchors.map((anchor) => (
                        <button
                          key={anchor.id}
                          onClick={() => toggleAnchorSelection(anchor.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${autoFormData.anchorIds.includes(anchor.id)
                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                            : 'bg-white text-slate-600 hover:bg-orange-50 border border-slate-200 hover:border-orange-300'
                          }`}
                        >
                          {anchor.name}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    选择直播间 <span className="text-slate-400 font-normal">(已选 {autoFormData.roomIds.length}/{activeRooms.length})</span>
                  </label>
                  <div className="flex flex-wrap gap-2 p-4 border-2 border-slate-200 rounded-xl bg-slate-50 max-h-40 overflow-y-auto">
                    {activeRooms.length === 0 ? (
                      <span className="text-sm text-slate-400">暂无可用直播间</span>
                    ) : (
                      activeRooms.map((room) => (
                        <button
                          key={room.id}
                          onClick={() => toggleRoomSelection(room.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${autoFormData.roomIds.includes(room.id)
                            ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md'
                            : 'bg-white text-slate-600 hover:bg-purple-50 border border-slate-200 hover:border-purple-300'
                          }`}
                        >
                          {room.name}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {autoScheduleMessage && (
                <div
                  className={`mt-5 p-4 rounded-xl text-sm font-medium ${autoScheduleMessage.success
                    ? 'bg-green-50 border-2 border-green-300 text-green-800'
                    : 'bg-red-50 border-2 border-red-300 text-red-800'
                  }`}
                >
                  {autoScheduleMessage.message}
                </div>
              )}

              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowAutoModal(false);
                    setAutoScheduleMessage(null);
                  }}
                  className="px-5 py-2.5 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium text-sm"
                >
                  关闭
                </button>
                <button
                  onClick={handleGenerateSchedule}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all shadow-md hover:shadow-lg font-medium text-sm"
                >
                  <RefreshCw size={18} />
                  生成排班
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
