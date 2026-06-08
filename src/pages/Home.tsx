import { Users, Radio, CalendarDays, CheckCircle } from 'lucide-react';
import { useScheduleStore } from '../store';

export function Home() {
  const { anchors, rooms, schedules } = useScheduleStore();

  const fulltimeCount = anchors.filter((a) => a.type === 'fulltime').length;
  const parttimeCount = anchors.filter((a) => a.type === 'parttime').length;
  const activeRooms = rooms.filter((r) => r.status === 'active').length;
  const pendingSchedules = schedules.filter((s) => s.status === 'pending').length;
  const confirmedSchedules = schedules.filter((s) => s.status === 'confirmed').length;

  const stats = [
    { icon: Users, label: '全职主播', value: fulltimeCount, color: 'bg-blue-500' },
    { icon: Users, label: '兼职主播', value: parttimeCount, color: 'bg-green-500' },
    { icon: Radio, label: '活跃直播间', value: activeRooms, color: 'bg-purple-500' },
    { icon: CalendarDays, label: '待确认排班', value: pendingSchedules, color: 'bg-yellow-500' },
    { icon: CheckCircle, label: '已确认排班', value: confirmedSchedules, color: 'bg-orange-500' },
  ];

  const recentSchedules = schedules.slice(-5).reverse();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">仪表盘</h1>
        <p className="text-slate-500 mt-2">欢迎使用主播排班系统</p>
      </div>

      <div className="grid grid-cols-5 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-xl p-6 shadow-md">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center mb-4`}>
                <Icon className="text-white" size={24} />
              </div>
              <div className="text-3xl font-bold text-slate-800">{stat.value}</div>
              <div className="text-slate-500">{stat.label}</div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">最近排班</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">主播</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">直播间</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">日期</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">时段</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {recentSchedules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">暂无排班记录</td>
                </tr>
              ) : (
                recentSchedules.map((schedule) => (
                  <tr key={schedule.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm text-slate-800">{schedule.anchorName}</td>
                    <td className="px-6 py-4 text-sm text-slate-800">{schedule.roomName}</td>
                    <td className="px-6 py-4 text-sm text-slate-800">{schedule.date}</td>
                    <td className="px-6 py-4 text-sm text-slate-800">
                      {schedule.startTime} - {schedule.endTime}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          schedule.status === 'confirmed'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {schedule.status === 'confirmed' ? '已确认' : '待确认'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}