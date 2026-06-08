import { useState } from 'react';
import { Plus, Edit, Trash2, X, Save, Copy, Users, Clock, Tv, Calendar } from 'lucide-react';
import { useScheduleStore } from '../store';
import type { Anchor, AnchorType } from '../types';

export function AnchorManagement() {
  const { anchors, rules, rooms, addAnchor, updateAnchor, deleteAnchor, duplicateAnchor } = useScheduleStore();
  const [showModal, setShowModal] = useState(false);
  const [editingAnchor, setEditingAnchor] = useState<Anchor | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'fulltime' as AnchorType,
    monthlyHours: 0,
    defaultRuleId: '',
    defaultRoomIds: [] as string[],
  });

  const handleOpenModal = (anchor?: Anchor) => {
    if (anchor) {
      setEditingAnchor(anchor);
      setFormData({
        name: anchor.name,
        type: anchor.type,
        monthlyHours: anchor.monthlyHours,
        defaultRuleId: anchor.defaultRuleId || '',
        defaultRoomIds: anchor.defaultRoomIds || (anchor.defaultRoomId ? [anchor.defaultRoomId] : []),
      });
    } else {
      setEditingAnchor(null);
      setFormData({
        name: '',
        type: 'fulltime',
        monthlyHours: 0,
        defaultRuleId: '',
        defaultRoomIds: [],
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAnchor(null);
  };

  const handleSubmit = () => {
    if (!formData.name.trim() || formData.monthlyHours <= 0) return;

    if (editingAnchor) {
      updateAnchor(editingAnchor.id, formData);
    } else {
      addAnchor(formData);
    }
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('确定要删除该主播吗？')) {
      deleteAnchor(id);
    }
  };

  const handleDuplicate = (anchor: Anchor) => {
    duplicateAnchor(anchor.id);
  };

  const handleToggleRoom = (roomId: string) => {
    setFormData((prev) => ({
      ...prev,
      defaultRoomIds: prev.defaultRoomIds.includes(roomId)
        ? prev.defaultRoomIds.filter((id) => id !== roomId)
        : [...prev.defaultRoomIds, roomId],
    }));
  };

  const getRuleName = (ruleId?: string) => {
    if (!ruleId) return '未设置';
    const rule = rules.find((r) => r.id === ruleId);
    return rule?.name || '未设置';
  };

  const getRoomNames = (roomIds?: string[]) => {
    if (!roomIds || roomIds.length === 0) return '未设置';
    return roomIds.map((id) => rooms.find((r) => r.id === id)?.name || '').filter(Boolean).join(', ');
  };

  const activeRooms = rooms.filter((r) => r.status === 'active');

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">主播管理</h1>
            <p className="text-slate-500 mt-2">管理主播信息、每月直播时长及默认直播间设置</p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white px-5 py-2.5 rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all shadow-md hover:shadow-lg font-medium"
          >
            <Plus size={20} />
            新增主播
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-orange-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">总主播数</p>
                <p className="text-3xl font-bold text-slate-800">{anchors.length}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-xl">
                <Users className="text-orange-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-blue-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">全职主播</p>
                <p className="text-3xl font-bold text-blue-600">{anchors.filter((a) => a.type === 'fulltime').length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-xl">
                <Calendar className="text-blue-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-green-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">兼职主播</p>
                <p className="text-3xl font-bold text-green-600">{anchors.filter((a) => a.type === 'parttime').length}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-xl">
                <Clock className="text-green-500" size={24} />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-amber-100 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">绑定直播间</p>
                <p className="text-3xl font-bold text-amber-600">{anchors.filter((a) => a.defaultRoomIds?.length > 0 || a.defaultRoomId).length}</p>
              </div>
              <div className="bg-amber-100 p-3 rounded-xl">
                <Tv className="text-amber-500" size={24} />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-orange-50">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">姓名</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">类型</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">每月直播时长</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">绑定直播间</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">默认规则</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">创建时间</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {anchors.map((anchor) => (
                  <tr key={anchor.id} className="hover:bg-orange-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-orange-400 to-amber-500 rounded-full flex items-center justify-center text-white font-semibold">
                          {anchor.name.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-800">{anchor.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1.5 text-xs font-semibold rounded-full ${anchor.type === 'fulltime' ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-green-100 text-green-700 border border-green-200'}`}
                      >
                        {anchor.type === 'fulltime' ? '全职' : '兼职'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">{anchor.monthlyHours}</span>
                        <span className="text-slate-500 text-sm">小时/月</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(anchor.defaultRoomIds || (anchor.defaultRoomId ? [anchor.defaultRoomId] : []))
                          .map((roomId) => rooms.find((r) => r.id === roomId)?.name || '')
                          .filter(Boolean)
                          .map((roomName, idx) => (
                            <span key={idx} className="px-2.5 py-1 bg-amber-100 text-amber-700 text-xs rounded-full border border-amber-200 font-medium">
                              {roomName}
                            </span>
                          ))}
                        {(!anchor.defaultRoomIds || anchor.defaultRoomIds.length === 0) && !anchor.defaultRoomId && (
                          <span className="text-slate-400 text-sm">未绑定</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs rounded-full border border-slate-200 font-medium">
                        {getRuleName(anchor.defaultRuleId)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(anchor.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleDuplicate(anchor)}
                          className="text-slate-500 hover:text-blue-600 p-2 rounded-lg hover:bg-blue-50 transition-all"
                          title="复制该主播"
                        >
                          <Copy size={18} />
                        </button>
                        <button
                          onClick={() => handleOpenModal(anchor)}
                          className="text-slate-500 hover:text-orange-600 p-2 rounded-lg hover:bg-orange-50 transition-all"
                          title="编辑"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(anchor.id)}
                          className="text-slate-500 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-all"
                          title="删除"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-8 w-[520px] shadow-2xl">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-800">
                  {editingAnchor ? '编辑主播' : '新增主播'}
                </h2>
                <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">主播姓名</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    placeholder="请输入主播姓名"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">类型</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setFormData({ ...formData, type: 'fulltime' })}
                      className={`px-4 py-3 rounded-xl border-2 transition-all font-medium ${formData.type === 'fulltime' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      全职主播
                    </button>
                    <button
                      onClick={() => setFormData({ ...formData, type: 'parttime' })}
                      className={`px-4 py-3 rounded-xl border-2 transition-all font-medium ${formData.type === 'parttime' ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                    >
                      兼职主播
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">每月直播时长（小时）</label>
                  <input
                    type="number"
                    value={formData.monthlyHours}
                    onChange={(e) => setFormData({ ...formData, monthlyHours: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    placeholder="请输入每月直播时长"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    绑定直播间 <span className="text-slate-400 font-normal">(可多选，自动排班时可选择这些直播间)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 border border-slate-200 rounded-xl bg-slate-50">
                    {activeRooms.map((room) => (
                      <label
                        key={room.id}
                        className={`flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all ${formData.defaultRoomIds.includes(room.id) ? 'bg-amber-100 border-2 border-amber-300' : 'bg-white border-2 border-slate-200 hover:border-amber-200'}`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.defaultRoomIds.includes(room.id)}
                          onChange={() => handleToggleRoom(room.id)}
                          className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500"
                        />
                        <span className="text-sm text-slate-700 font-medium">{room.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5">已选择 {formData.defaultRoomIds.length} 个直播间</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">默认排班规则 (可选)</label>
                  <select
                    value={formData.defaultRuleId}
                    onChange={(e) => setFormData({ ...formData, defaultRuleId: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  >
                    <option value="">不设置默认规则</option>
                    {rules.map((rule) => (
                      <option key={rule.id} value={rule.id}>
                        {rule.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100">
                <button
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-medium"
                >
                  取消
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!formData.name.trim() || formData.monthlyHours <= 0}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg font-medium"
                >
                  <Save size={18} />
                  {editingAnchor ? '保存' : '添加'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
