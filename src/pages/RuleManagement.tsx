import { useState } from 'react';
import { Plus, Edit, Trash2, X, Save, PlusCircle, MinusCircle } from 'lucide-react';
import { useScheduleStore } from '../store';
import type { Rule, Cycle } from '../types';

export function RuleManagement() {
  const { rules, addRule, updateRule, deleteRule } = useScheduleStore();
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    cycles: [{ workHours: 3, restHours: 2 } as Cycle],
  });

  const handleOpenModal = (rule?: Rule) => {
    if (rule) {
      setEditingRule(rule);
      setFormData({
        name: rule.name,
        cycles: [...rule.cycles],
      });
    } else {
      setEditingRule(null);
      setFormData({
        name: '',
        cycles: [{ workHours: 3, restHours: 2 }],
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingRule(null);
  };

  const handleAddCycle = () => {
    setFormData({
      ...formData,
      cycles: [...formData.cycles, { workHours: 3, restHours: 2 }],
    });
  };

  const handleRemoveCycle = (index: number) => {
    if (formData.cycles.length > 1) {
      setFormData({
        ...formData,
        cycles: formData.cycles.filter((_, i) => i !== index),
      });
    }
  };

  const handleCycleChange = (index: number, field: 'workHours' | 'restHours', value: number) => {
    const newCycles = [...formData.cycles];
    newCycles[index] = {
      ...newCycles[index],
      [field]: value,
    };
    setFormData({ ...formData, cycles: newCycles });
  };

  const handleSubmit = () => {
    if (!formData.name.trim() || formData.cycles.some((c) => c.workHours <= 0)) return;

    if (editingRule) {
      updateRule(editingRule.id, formData);
    } else {
      addRule(formData);
    }
    handleCloseModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('确定要删除该排班规则吗？')) {
      deleteRule(id);
    }
  };

  const formatCycle = (cycle: Cycle) => {
    return `工作${cycle.workHours}小时${cycle.restHours > 0 ? `，休息${cycle.restHours}小时` : ''}`;
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">排班规则管理</h1>
          <p className="text-slate-500 mt-2">设置周期性工作时段规则，如播3小时休2小时再播2小时</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors"
        >
          <Plus size={20} />
          新增规则
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {rules.map((rule) => (
          <div key={rule.id} className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold text-slate-800">{rule.name}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handleOpenModal(rule)}
                  className="text-slate-600 hover:text-orange-500 transition-colors"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => handleDelete(rule.id)}
                  className="text-slate-600 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-600 font-medium">工作周期:</p>
              {rule.cycles.map((cycle, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 text-sm text-slate-700"
                >
                  <span className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs">
                    {index + 1}
                  </span>
                  {formatCycle(cycle)}
                </div>
              ))}
            </div>
            <p className="text-sm text-slate-500 mt-4">
              创建时间: {new Date(rule.createdAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-[500px] max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingRule ? '编辑排班规则' : '新增排班规则'}
              </h2>
              <button onClick={handleCloseModal} className="text-slate-500 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">规则名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="请输入规则名称"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">工作周期设置</label>
                <div className="space-y-3">
                  {formData.cycles.map((cycle, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                      <span className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </span>
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">工作时长(小时)</label>
                          <input
                            type="number"
                            value={cycle.workHours}
                            onChange={(e) => handleCycleChange(index, 'workHours', parseInt(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                            min="1"
                            max="24"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">休息时长(小时)</label>
                          <input
                            type="number"
                            value={cycle.restHours}
                            onChange={(e) => handleCycleChange(index, 'restHours', parseInt(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                            min="0"
                            max="24"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveCycle(index)}
                        disabled={formData.cycles.length <= 1}
                        className="text-slate-400 hover:text-red-500 transition-colors disabled:opacity-30"
                      >
                        <MinusCircle size={20} />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={handleAddCycle}
                    className="flex items-center gap-2 text-orange-500 hover:text-orange-600 transition-colors"
                  >
                    <PlusCircle size={20} />
                    添加周期
                  </button>
                </div>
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
                disabled={!formData.name.trim() || formData.cycles.some((c) => c.workHours <= 0)}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save size={16} />
                {editingRule ? '保存' : '添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}