import { useState } from 'react';
import { Plus, Edit, Trash2, X, Save, Clock } from 'lucide-react';
import { useScheduleStore } from '../store';
import type { Room, RoomStatus } from '../types';

export function RoomManagement() {
  const { rooms, addRoom, updateRoom, deleteRoom } = useScheduleStore();
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    status: 'active' as RoomStatus,
    openTime: '08:00',
    closeTime: '22:00',
  });

  const handleOpenModal = (room?: Room) => {
    if (room) {
      setEditingRoom(room);
      setFormData({
        name: room.name,
        status: room.status,
        openTime: room.openTime,
        closeTime: room.closeTime,
      });
    } else {
      setEditingRoom(null);
      setFormData({
        name: '',
        status: 'active',
        openTime: '08:00',
        closeTime: '22:00',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingRoom(null);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    if (editingRoom) {
      updateRoom(editingRoom.id, formData);
    } else {
      addRoom(formData);
    }
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('确定要删除该直播间吗？')) {
      deleteRoom(id);
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">直播间管理</h1>
          <p className="text-slate-500 mt-2">管理直播间信息，支持设置开播时间和结束时间</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors"
        >
          <Plus size={20} />
          新增直播间
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {rooms.map((room) => (
          <div
            key={room.id}
            className={`bg-white rounded-xl shadow-md p-6 border-l-4 ${
              room.status === 'active' ? 'border-green-500' : 'border-slate-300'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-slate-800">{room.name}</h3>
              <span
                className={`px-2 py-1 text-xs font-medium rounded-full ${
                  room.status === 'active'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {room.status === 'active' ? '活跃' : '停用'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-2">
              <Clock size={16} className="text-slate-400" />
              <span>开播时间: {room.openTime}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 mb-4">
              <Clock size={16} className="text-slate-400" />
              <span>结束时间: {room.closeTime}</span>
            </div>
            <p className="text-sm text-slate-500 mb-4">
              创建时间: {new Date(room.createdAt).toLocaleDateString()}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => handleOpenModal(room)}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <Edit size={16} />
                编辑
              </button>
              <button
                onClick={() => handleDelete(room.id)}
                className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 size={16} />
                删除
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingRoom ? '编辑直播间' : '新增直播间'}
              </h2>
              <button onClick={handleCloseModal} className="text-slate-500 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">直播间名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="请输入直播间名称"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">开播时间</label>
                  <input
                    type="time"
                    value={formData.openTime}
                    onChange={(e) => setFormData({ ...formData, openTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">结束时间</label>
                  <input
                    type="time"
                    value={formData.closeTime}
                    onChange={(e) => setFormData({ ...formData, closeTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">状态</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as RoomStatus })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="active">活跃</option>
                  <option value="inactive">停用</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={!formData.name.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save size={16} />
                {editingRoom ? '保存' : '添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}