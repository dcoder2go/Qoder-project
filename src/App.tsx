import { useState, useCallback } from 'react';
import type { MachineResource, ExceptionCalendar, ProjectOrder, ScheduleResult, MoldStepInstance, MoldGrade } from './types';
import { defaultMachines, defaultExceptions, defaultOrders, stepTemplates } from './mockData';
import { runScheduler } from './scheduler';
import {
  Settings, CalendarDays, ClipboardList, Play, Save, ChevronUp, ChevronDown,
  Plus, Trash2, ExternalLink, RotateCcw, CheckSquare, Square, Factory,
  ChevronLeft, ChevronRight, X, Edit2, Power, AlertTriangle
} from 'lucide-react';

type ViewTab = 'settings' | 'wizard' | 'sandbox' | 'dashboard';

export default function App() {
  const [tab, setTab] = useState<ViewTab>('dashboard');
  const [machines, setMachines] = useState<MachineResource[]>(defaultMachines);
  const [exceptions, setExceptions] = useState<ExceptionCalendar[]>(defaultExceptions);
  const [orders, setOrders] = useState<ProjectOrder[]>(defaultOrders);
  const [publishedResult, setPublishedResult] = useState<ScheduleResult | null>(null);

  const tabs: { key: ViewTab; label: string; icon: React.ReactNode }[] = [
    { key: 'settings', label: '产能基建', icon: <Settings size={16} /> },
    { key: 'wizard', label: '录入向导', icon: <ClipboardList size={16} /> },
    { key: 'sandbox', label: '排产沙盘', icon: <Play size={16} /> },
    { key: 'dashboard', label: '排程大表', icon: <Factory size={16} /> },
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-gray-100">
      <header className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-3">
          <Factory size={20} className="text-blue-400" />
          <h1 className="text-base font-bold tracking-wide">模具智能 APS 排产系统</h1>
        </div>
        <nav className="flex gap-1">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${tab === t.key ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}>
              {t.icon}{t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="flex-1 overflow-auto">
        {tab === 'settings' && <SettingsView machines={machines} setMachines={setMachines} exceptions={exceptions} setExceptions={setExceptions} />}
        {tab === 'wizard' && <WizardView machines={machines} orders={orders} setOrders={setOrders} onDone={() => setTab('sandbox')} />}
        {tab === 'sandbox' && <SandboxView machines={machines} exceptions={exceptions} orders={orders} setOrders={setOrders} setPublishedResult={setPublishedResult} />}
        {tab === 'dashboard' && <DashboardView publishedResult={publishedResult} orders={orders} />}
      </main>
    </div>
  );
}

// ============================================================
// 1. 产能基建与日历视图 (含CRUD + 软删除)
// ============================================================
function SettingsView({ machines, setMachines, exceptions, setExceptions }: {
  machines: MachineResource[];
  setMachines: React.Dispatch<React.SetStateAction<MachineResource[]>>;
  exceptions: ExceptionCalendar[];
  setExceptions: React.Dispatch<React.SetStateAction<ExceptionCalendar[]>>;
}) {
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(false);

  // Add form state
  const [newM, setNewM] = useState<Partial<MachineResource>>({
    code: '', name: '', department: '', group: '', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true,
  });

  const departments = [...new Set(machines.map(m => m.department))];
  const displayMachines = showInactive ? machines : machines.filter(m => m.isActive);

  const updateMachine = (id: string, field: keyof MachineResource, value: number | boolean | string) => {
    setMachines(prev => prev.map(m => m.id === id ? { ...m, [field]: value } : m));
  };

  const addMachine = () => {
    if (!newM.code || !newM.name || !newM.department || !newM.group) return;
    const id = `m${Date.now()}`;
    setMachines(prev => [...prev, {
      id, code: newM.code!, name: newM.name!, department: newM.department!, group: newM.group!,
      standardHours: newM.standardHours ?? 10, maxHours: newM.maxHours ?? 12,
      plannedRatio: newM.plannedRatio ?? 0.8, allowOvertime: newM.allowOvertime ?? true, isActive: true,
    }]);
    setNewM({ code: '', name: '', department: '', group: '', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true });
    setShowAddForm(false);
  };

  const toggleActive = (id: string) => {
    setMachines(prev => prev.map(m => m.id === id ? { ...m, isActive: !m.isActive } : m));
  };

  // Calendar
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
  const startDow = new Date(calMonth.year, calMonth.month, 1).getDay();
  const monthLabel = `${calMonth.year}年${calMonth.month + 1}月`;
  const prevMonth = () => setCalMonth(p => p.month === 0 ? { year: p.year - 1, month: 11 } : { ...p, month: p.month - 1 });
  const nextMonth = () => setCalMonth(p => p.month === 11 ? { year: p.year + 1, month: 0 } : { ...p, month: p.month + 1 });
  const getDateStr = (day: number) => `${calMonth.year}-${String(calMonth.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const hasException = (day: number) => exceptions.some(e => e.date === getDateStr(day));

  const inputCls = "bg-gray-800 border border-gray-700 rounded px-1.5 py-0.5 text-xs focus:border-blue-500 focus:outline-none";

  return (
    <div className="flex h-full">
      {/* Left: Machine Table */}
      <div className="w-3/5 border-r border-gray-800 overflow-auto p-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-blue-400">机台资源表 ({displayMachines.length}/{machines.length})</h2>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 text-[10px] text-gray-400 cursor-pointer">
              <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} className="rounded" />
              显示已禁用
            </label>
            <button onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1 px-2 py-1 bg-green-600 text-white text-[10px] rounded hover:bg-green-500">
              <Plus size={10} /> 新增资源
            </button>
          </div>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-gray-900 border border-gray-700 rounded p-3 mb-3">
            <h3 className="text-xs font-bold text-green-400 mb-2">新增资源</h3>
            <div className="grid grid-cols-4 gap-2 text-xs">
              <input value={newM.code ?? ''} onChange={e => setNewM(p => ({ ...p, code: e.target.value }))} className={inputCls} placeholder="编号" />
              <input value={newM.name ?? ''} onChange={e => setNewM(p => ({ ...p, name: e.target.value }))} className={inputCls} placeholder="名称" />
              <input value={newM.department ?? ''} onChange={e => setNewM(p => ({ ...p, department: e.target.value }))} className={inputCls} placeholder="部门" list="dept-list" />
              <datalist id="dept-list">{departments.map(d => <option key={d} value={d} />)}</datalist>
              <input value={newM.group ?? ''} onChange={e => setNewM(p => ({ ...p, group: e.target.value }))} className={inputCls} placeholder="资源组" />
              <input type="number" value={newM.standardHours ?? 10} onChange={e => setNewM(p => ({ ...p, standardHours: +e.target.value }))} className={inputCls} placeholder="正常工时" />
              <input type="number" value={newM.maxHours ?? 12} onChange={e => setNewM(p => ({ ...p, maxHours: +e.target.value }))} className={inputCls} placeholder="最大工时" />
              <input type="number" step="0.05" value={newM.plannedRatio ?? 0.8} onChange={e => setNewM(p => ({ ...p, plannedRatio: +e.target.value }))} className={inputCls} placeholder="排产率" />
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <button onClick={() => setShowAddForm(false)} className="px-3 py-1 text-gray-400 text-xs rounded hover:bg-gray-800">取消</button>
              <button onClick={addMachine} disabled={!newM.code || !newM.name}
                className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-500 disabled:opacity-40">确认添加</button>
            </div>
          </div>
        )}

        {departments.map(dept => {
          const deptMachines = displayMachines.filter(m => m.department === dept);
          if (deptMachines.length === 0) return null;
          return (
            <div key={dept} className="mb-3">
              <div className="text-xs font-semibold text-gray-500 mb-1 uppercase">{dept} ({deptMachines.length})</div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="text-left py-1 px-1 w-6"></th>
                    <th className="text-left py-1 px-1">编号</th>
                    <th className="text-left py-1 px-1">名称</th>
                    <th className="text-left py-1 px-1">资源组</th>
                    <th className="text-center py-1 px-1">正常时</th>
                    <th className="text-center py-1 px-1">最大时</th>
                    <th className="text-center py-1 px-1">排产率</th>
                    <th className="text-center py-1 px-1">有效时</th>
                    <th className="text-center py-1 px-1 w-16">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {deptMachines.map(m => {
                    const isEditing = editingId === m.id;
                    return (
                      <tr key={m.id} className={`border-b border-gray-800/50 hover:bg-gray-900 ${!m.isActive ? 'opacity-40' : ''}`}>
                        <td className="py-1 px-1">
                          <button onClick={() => toggleActive(m.id)} title={m.isActive ? '禁用' : '启用'}
                            className={`p-0.5 rounded ${m.isActive ? 'text-green-400 hover:text-red-400' : 'text-red-400 hover:text-green-400'}`}>
                            <Power size={10} />
                          </button>
                        </td>
                        <td className="py-1 px-1 text-gray-400 font-mono">{m.code}</td>
                        <td className="py-1 px-1">{m.name}</td>
                        <td className="py-1 px-1 text-gray-400">{m.group}</td>
                        <td className="py-1 px-1 text-center">
                          {isEditing ? (
                            <input type="number" value={m.standardHours} onChange={e => updateMachine(m.id, 'standardHours', +e.target.value)}
                              className="w-12 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-center text-xs" />
                          ) : <span>{m.standardHours}h</span>}
                        </td>
                        <td className="py-1 px-1 text-center">
                          {isEditing ? (
                            <input type="number" value={m.maxHours} onChange={e => updateMachine(m.id, 'maxHours', +e.target.value)}
                              className="w-12 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-center text-xs" />
                          ) : <span className="text-orange-400">{m.maxHours}h</span>}
                        </td>
                        <td className="py-1 px-1 text-center">
                          {isEditing ? (
                            <input type="number" step="0.05" value={m.plannedRatio} onChange={e => updateMachine(m.id, 'plannedRatio', +e.target.value)}
                              className="w-14 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-center text-xs" min="0" max="1" />
                          ) : <span>{(m.plannedRatio * 100).toFixed(0)}%</span>}
                        </td>
                        <td className="py-1 px-1 text-center font-mono text-yellow-400">{(m.standardHours * m.plannedRatio).toFixed(1)}h</td>
                        <td className="py-1 px-1 text-center">
                          <button onClick={() => setEditingId(isEditing ? null : m.id)}
                            className={`p-0.5 rounded ${isEditing ? 'text-blue-400' : 'text-gray-500 hover:text-gray-300'}`}>
                            <Edit2 size={10} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      {/* Right: Calendar */}
      <div className="w-2/5 overflow-auto p-3">
        <h2 className="text-sm font-bold mb-2 text-blue-400">月历视图 · 例外日历</h2>
        <div className="flex items-center justify-between mb-2">
          <button onClick={prevMonth} className="p-1 hover:bg-gray-800 rounded"><ChevronLeft size={16} /></button>
          <span className="text-sm font-semibold">{monthLabel}</span>
          <button onClick={nextMonth} className="p-1 hover:bg-gray-800 rounded"><ChevronRight size={16} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-xs mb-1">
          {['日', '一', '二', '三', '四', '五', '六'].map(d => (
            <div key={d} className="text-center text-gray-500 py-1">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-xs">
          {Array.from({ length: startDow }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
            const ds = getDateStr(day);
            const isSelected = ds === selectedDate;
            const hasExc = hasException(day);
            return (
              <button key={day} onClick={() => setSelectedDate(ds)}
                className={`h-9 rounded text-center transition-colors relative
                  ${isSelected ? 'bg-blue-600 text-white' : hasExc ? 'bg-amber-900/40 text-amber-300' : 'hover:bg-gray-800 text-gray-300'}`}>
                {day}
                {hasExc && !isSelected && <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>

        {selectedDate && (
          <div className="mt-3 bg-gray-900 border border-gray-700 rounded p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-400">📅 {selectedDate} 资源配置</span>
              <button onClick={() => setSelectedDate(null)} className="text-gray-500 hover:text-gray-300"><X size={14} /></button>
            </div>
            <div className="space-y-1 max-h-72 overflow-auto">
              {machines.filter(m => m.isActive).map(m => {
                const exc = exceptions.find(e => e.date === selectedDate && e.machineId === m.id);
                const defaultH = m.standardHours * m.plannedRatio;
                return (
                  <div key={m.id} className="flex items-center gap-2 text-xs">
                    <span className="w-20 text-gray-400 truncate" title={m.name}>{m.name}</span>
                    <span className="w-12 text-gray-600 font-mono text-[10px]">{m.code}</span>
                    <input type="number" step="0.5"
                      value={exc !== undefined ? exc.overrideHours : ''}
                      placeholder={defaultH.toFixed(1)}
                      onChange={e => {
                        const val = e.target.value;
                        setExceptions(prev => {
                          const filtered = prev.filter(ex => !(ex.date === selectedDate && ex.machineId === m.id));
                          if (val !== '') return [...filtered, { date: selectedDate!, machineId: m.id, overrideHours: parseFloat(val) }];
                          return filtered;
                        });
                      }}
                      className="w-14 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-center text-xs" />
                    <span className="text-gray-600">h</span>
                    {exc !== undefined && (
                      <span className={`text-[10px] ${exc.overrideHours === 0 ? 'text-red-400' : 'text-amber-400'}`}>
                        {exc.overrideHours === 0 ? '休息' : '特殊'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 2. 分步式录入向导
// ============================================================
function WizardView({ machines, orders, setOrders, onDone }: {
  machines: MachineResource[];
  orders: ProjectOrder[];
  setOrders: React.Dispatch<React.SetStateAction<ProjectOrder[]>>;
  onDone: () => void;
}) {
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState('');
  const [projectName, setProjectName] = useState('');
  const [moldNumber, setMoldNumber] = useState('');
  const [startDate, setStartDate] = useState('2026-04-23');
  const [targetT0, setTargetT0] = useState('2026-06-30');
  const [grade, setGrade] = useState<MoldGrade>('A');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [moldSteps, setMoldSteps] = useState<MoldStepInstance[]>([]);

  const activeMachines = machines.filter(m => m.isActive);
  const template = stepTemplates[grade];
  const groups = [...new Set(activeMachines.map(m => m.group))];

  const initChecks = useCallback(() => {
    const checks: Record<string, boolean> = {};
    template.forEach(t => { checks[t.stepName] = true; });
    setCheckedSteps(checks);
  }, [template]);

  const goStep2 = () => { initChecks(); setStep(2); };

  const goStep3 = () => {
    const selected = template.filter(t => checkedSteps[t.stepName]);
    const orderId = `ORD-${String(orders.length + 1).padStart(3, '0')}`;
    const steps: MoldStepInstance[] = selected.map((t, i) => {
      const depStep = t.dependsOn ? selected.find(s => s.stepName === t.dependsOn) : null;
      const depId = depStep ? `${orderId}-S${String(selected.indexOf(depStep) + 1).padStart(2, '0')}` : null;
      const targetM = activeMachines.find(m => m.group === t.defaultGroup)?.id ?? '';
      return {
        id: `${orderId}-S${String(i + 1).padStart(2, '0')}`,
        stepName: t.stepName, estimatedHours: t.defaultHours, targetMachine: targetM,
        dependencyId: depId, isOutsourced: false,
      };
    });
    setMoldSteps(steps);
    setStep(3);
  };

  const saveOrder = () => {
    const orderId = moldSteps[0]?.id.split('-S')[0] ?? `ORD-${Date.now()}`;
    const newOrder: ProjectOrder = {
      id: orderId, customer, projectName, targetT0, startDate, moldNumber,
      steps: moldSteps, priorityIndex: orders.length + 1,
    };
    setOrders(prev => [...prev, newOrder]);
    setStep(1); setCustomer(''); setProjectName(''); setMoldNumber('');
    onDone();
  };

  const updateStep = (id: string, field: string, value: string | number | boolean) => {
    setMoldSteps(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const splitStep = (id: string) => {
    setMoldSteps(prev => {
      const idx = prev.findIndex(s => s.id === id);
      if (idx < 0) return prev;
      const orig = prev[idx];
      const newStep: MoldStepInstance = { ...orig, id: `${orig.id}-SPL${Date.now()}`, estimatedHours: 0 };
      const arr = [...prev]; arr.splice(idx + 1, 0, newStep); return arr;
    });
  };

  const removeStep = (id: string) => { setMoldSteps(prev => prev.filter(s => s.id !== id)); };

  const inputCls = "bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs w-full focus:border-blue-500 focus:outline-none";

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="flex items-center gap-2 mb-4">
        {[1, 2, 3, 4].map(s => (
          <div key={s} className={`flex items-center gap-1 text-xs ${step >= s ? 'text-blue-400' : 'text-gray-600'}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${step >= s ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-500'}`}>{s}</span>
            <span>{['基础信息', '工序勾选', '预估派工', '保存入队'][s - 1]}</span>
            {s < 4 && <span className="text-gray-700 mx-1">›</span>}
          </div>
        ))}
      </div>

      {step === 1 && (
        <div className="bg-gray-900 border border-gray-800 rounded p-4 space-y-3">
          <h3 className="text-sm font-bold text-blue-400">步骤一：基础信息</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-[10px] text-gray-500 mb-1">客户名称</label><input value={customer} onChange={e => setCustomer(e.target.value)} className={inputCls} placeholder="如: 比亚迪" /></div>
            <div><label className="block text-[10px] text-gray-500 mb-1">项目名称</label><input value={projectName} onChange={e => setProjectName(e.target.value)} className={inputCls} placeholder="如: 前保险杠模具" /></div>
            <div><label className="block text-[10px] text-gray-500 mb-1">模号</label><input value={moldNumber} onChange={e => setMoldNumber(e.target.value)} className={inputCls} placeholder="如: BYD-2026-003" /></div>
            <div>
              <label className="block text-[10px] text-gray-500 mb-1">参照等级</label>
              <select value={grade} onChange={e => setGrade(e.target.value as MoldGrade)} className={inputCls}>
                <option value="S">S - 超大型精密模</option><option value="A">A - 标准精密模</option>
                <option value="B">B - 中型模</option><option value="C">C - 简易模</option>
              </select>
            </div>
            <div><label className="block text-[10px] text-gray-500 mb-1">排产基准日</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputCls} /></div>
            <div><label className="block text-[10px] text-gray-500 mb-1">T0交期要求</label><input type="date" value={targetT0} onChange={e => setTargetT0(e.target.value)} className={inputCls} /></div>
          </div>
          <div className="flex justify-end">
            <button onClick={goStep2} disabled={!customer || !moldNumber}
              className="px-4 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-500 disabled:opacity-40">下一步 ›</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="bg-gray-900 border border-gray-800 rounded p-4 space-y-3">
          <h3 className="text-sm font-bold text-blue-400">步骤二：工序勾选（{grade}级模板）</h3>
          <div className="space-y-1">
            {template.map(t => (
              <label key={t.stepName} className="flex items-center gap-2 text-xs py-1 px-2 rounded hover:bg-gray-800 cursor-pointer">
                <button onClick={() => setCheckedSteps(p => ({ ...p, [t.stepName]: !p[t.stepName] }))}>
                  {checkedSteps[t.stepName] ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} className="text-gray-600" />}
                </button>
                <span className={checkedSteps[t.stepName] ? 'text-gray-200' : 'text-gray-500 line-through'}>{t.stepName}</span>
                <span className="text-gray-600 ml-auto">{t.defaultGroup} · {t.defaultHours}h</span>
              </label>
            ))}
          </div>
          <div className="flex justify-between">
            <button onClick={() => setStep(1)} className="px-4 py-1.5 text-gray-400 text-xs rounded hover:bg-gray-800">‹ 上一步</button>
            <button onClick={goStep3} className="px-4 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-500">下一步 ›</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="bg-gray-900 border border-gray-800 rounded p-4 space-y-3">
          <h3 className="text-sm font-bold text-blue-400">步骤三：预估与派工</h3>
          <div className="space-y-2">
            {moldSteps.map(s => (
              <div key={s.id} className="flex items-center gap-2 text-xs bg-gray-800/50 rounded p-2">
                <span className="w-20 text-gray-300 font-medium truncate">{s.stepName}</span>
                <select value={s.targetMachine} onChange={e => updateStep(s.id, 'targetMachine', e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded px-1 py-1 text-xs flex-1">
                  <option value="">选择机台/资源组</option>
                  {groups.map(g => (
                    <optgroup key={g} label={`── ${g} ──`}>
                      {activeMachines.filter(m => m.group === g).map(m => (
                        <option key={m.id} value={m.id}>{m.code} {m.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <input type="number" value={s.estimatedHours} onChange={e => updateStep(s.id, 'estimatedHours', +e.target.value)}
                  className="w-16 bg-gray-800 border border-gray-700 rounded px-1 py-1 text-xs text-center" placeholder="小时" />
                <span className="text-gray-600">h</span>
                <button onClick={() => splitStep(s.id)} title="拆分工序" className="p-1 hover:bg-gray-700 rounded text-green-400"><Plus size={12} /></button>
                <button onClick={() => removeStep(s.id)} title="删除" className="p-1 hover:bg-gray-700 rounded text-red-400"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
          <div className="flex justify-between">
            <button onClick={() => setStep(2)} className="px-4 py-1.5 text-gray-400 text-xs rounded hover:bg-gray-800">‹ 上一步</button>
            <button onClick={() => setStep(4)} className="px-4 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-500">下一步 ›</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="bg-gray-900 border border-gray-800 rounded p-4 space-y-3">
          <h3 className="text-sm font-bold text-blue-400">步骤四：确认保存入队</h3>
          <div className="text-xs space-y-1 text-gray-300">
            <p>客户: <span className="text-white font-semibold">{customer}</span> · 项目: <span className="text-white font-semibold">{projectName}</span></p>
            <p>模号: <span className="text-yellow-400 font-mono">{moldNumber}</span> · 等级: {grade} · 工序数: {moldSteps.length}</p>
            <p>排产基准日: {startDate} · T0交期: {targetT0}</p>
          </div>
          <div className="text-xs text-gray-500">共 {moldSteps.length} 道工序, 总预估 {moldSteps.reduce((s, t) => s + t.estimatedHours, 0)} 小时</div>
          <div className="flex justify-between">
            <button onClick={() => setStep(3)} className="px-4 py-1.5 text-gray-400 text-xs rounded hover:bg-gray-800">‹ 上一步</button>
            <button onClick={saveOrder} className="px-4 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-500 flex items-center gap-1">
              <Save size={12} /> 保存入队
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 3. 排产推演沙盘
// ============================================================
function SandboxView({ machines, exceptions, orders, setOrders, setPublishedResult }: {
  machines: MachineResource[];
  exceptions: ExceptionCalendar[];
  orders: ProjectOrder[];
  setOrders: React.Dispatch<React.SetStateAction<ProjectOrder[]>>;
  setPublishedResult: React.Dispatch<React.SetStateAction<ScheduleResult | null>>;
}) {
  const [result, setResult] = useState<ScheduleResult | null>(null);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const activeMachines = machines.filter(m => m.isActive);

  const run = () => {
    const r = runScheduler(orders, machines, exceptions);
    setResult(r);
  };

  const publish = () => {
    if (result) { setPublishedResult(result); alert('排产结果已保存为正式排产！'); }
  };

  const moveOrder = (idx: number, dir: -1 | 1) => {
    setOrders(prev => {
      const arr = [...prev]; const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= arr.length) return arr;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr.map((o, i) => ({ ...o, priorityIndex: i + 1 }));
    });
  };

  const updateOrderStep = (orderId: string, stepId: string, field: string, value: string | number | boolean) => {
    setOrders(prev => prev.map(o => {
      if (o.id !== orderId) return o;
      return { ...o, steps: o.steps.map(s => s.id === stepId ? { ...s, [field]: value } : s) };
    }));
  };

  const removeOrder = (orderId: string) => {
    setOrders(prev => prev.filter(o => o.id !== orderId).map((o, i) => ({ ...o, priorityIndex: i + 1 })));
  };

  const fmtDate = (d: string) => { const [, m, day] = d.split('-'); return `${day}/${m}`; };

  return (
    <div className="flex h-full">
      <div className="w-80 border-r border-gray-800 overflow-auto p-3 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-blue-400">排产队列</h2>
          <div className="flex gap-1">
            <button onClick={run} className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-[10px] rounded hover:bg-blue-500">
              <Play size={10} /> 运行排产
            </button>
            <button onClick={run} className="flex items-center gap-1 px-2 py-1 bg-amber-600 text-white text-[10px] rounded hover:bg-amber-500">
              <RotateCcw size={10} /> 重算
            </button>
          </div>
        </div>
        <div className="space-y-1">
          {orders.map((o, idx) => {
            const summary = result?.orderSummaries.find(s => s.orderId === o.id);
            return (
              <div key={o.id}
                className={`bg-gray-900 border rounded p-2 text-xs cursor-pointer transition-colors
                  ${expandedOrder === o.id ? 'border-blue-500' : summary?.isDelayed ? 'border-red-700' : 'border-gray-800'}`}
                onClick={() => setExpandedOrder(expandedOrder === o.id ? null : o.id)}>
                <div className="flex items-center gap-1">
                  <span className="text-gray-500 font-mono w-4">{o.priorityIndex}</span>
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="font-semibold text-yellow-400 font-mono truncate">{o.moldNumber}</span>
                    <span className="text-gray-400 truncate">{o.customer} · {o.projectName}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <button onClick={e => { e.stopPropagation(); moveOrder(idx, -1); }} className="p-0.5 hover:bg-gray-700 rounded"><ChevronUp size={10} /></button>
                    <button onClick={e => { e.stopPropagation(); moveOrder(idx, 1); }} className="p-0.5 hover:bg-gray-700 rounded"><ChevronDown size={10} /></button>
                  </div>
                </div>
                {summary && (
                  <div className={`mt-1 text-[10px] ${summary.isDelayed ? 'text-red-400 font-bold' : 'text-green-400'}`}>
                    实际T0: {fmtDate(summary.actualT0)} {summary.isDelayed ? `⚠ 超期(要求 ${fmtDate(summary.targetT0)})` : '✓ 按期'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {orders.length === 0 && <div className="text-xs text-gray-600 text-center mt-8">暂无工单，请先通过录入向导添加</div>}
      </div>

      <div className="flex-1 overflow-auto p-3">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-blue-400">沙盘推演结果</h2>
          {result && (
            <button onClick={publish} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-500">
              <Save size={12} /> 保存正式排产 (Publish)
            </button>
          )}
        </div>

        {expandedOrder && (() => {
          const order = orders.find(o => o.id === expandedOrder);
          if (!order) return null;
          return (
            <div className="bg-gray-900 border border-gray-700 rounded p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-yellow-400">{order.moldNumber} - 工序配置</span>
                <button onClick={() => removeOrder(order.id)} className="text-red-400 text-[10px] hover:text-red-300 flex items-center gap-1">
                  <Trash2 size={10} /> 移除
                </button>
              </div>
              <div className="space-y-1">
                {order.steps.map(s => {
                  const task = result?.tasks.find(t => t.stepId === s.id);
                  return (
                    <div key={s.id} className={`flex items-center gap-2 text-xs rounded p-1.5 ${task?.isSuggestOutsource ? 'bg-red-950/40 border border-red-800' : task?.isOvertimeActivated ? 'bg-orange-950/30 border border-orange-900' : 'bg-gray-800/50'}`}>
                      <span className="w-16 truncate text-gray-300">{s.stepName}</span>
                      <input type="number" value={s.estimatedHours}
                        onChange={e => updateOrderStep(order.id, s.id, 'estimatedHours', +e.target.value)}
                        className="w-14 bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-xs text-center" />
                      <span className="text-gray-600 text-[10px]">h</span>
                      <select value={s.targetMachine}
                        onChange={e => updateOrderStep(order.id, s.id, 'targetMachine', e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded px-1 py-0.5 text-xs flex-1">
                        {activeMachines.map(m => <option key={m.id} value={m.id}>{m.code} {m.name}</option>)}
                      </select>
                      <label className="flex items-center gap-1 text-[10px] text-gray-400 cursor-pointer shrink-0">
                        <input type="checkbox" checked={s.isOutsourced}
                          onChange={e => updateOrderStep(order.id, s.id, 'isOutsourced', e.target.checked)} className="rounded" />
                        <ExternalLink size={10} /> 外发
                      </label>
                      {task && (
                        <span className="text-[10px] shrink-0 flex items-center gap-1">
                          <span className="text-gray-500">{fmtDate(task.startDate)}→{fmtDate(task.endDate)}</span>
                          {task.isOvertimeActivated && <span className="text-orange-400" title="已激活加班">⏰</span>}
                          {task.isSuggestOutsource && <span className="text-red-400 font-bold" title="建议外发">⚠外</span>}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {result ? (
          <div>
            <h3 className="text-xs font-semibold text-gray-400 mb-2">排产明细 ({result.tasks.length} 道工序)</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-gray-800">
                  <th className="text-left py-1 px-1">模号</th>
                  <th className="text-left py-1 px-1">工序</th>
                  <th className="text-left py-1 px-1">机台</th>
                  <th className="text-center py-1 px-1">耗时</th>
                  <th className="text-center py-1 px-1">开始</th>
                  <th className="text-center py-1 px-1">结束</th>
                  <th className="text-center py-1 px-1">状态</th>
                </tr>
              </thead>
              <tbody>
                {result.tasks.map(t => (
                  <tr key={t.stepId} className={`border-b border-gray-800/50 hover:bg-gray-900 ${t.isSuggestOutsource ? 'bg-red-950/20' : ''}`}>
                    <td className="py-1 px-1 font-mono text-yellow-400">{t.moldNumber}</td>
                    <td className="py-1 px-1">{t.stepName}</td>
                    <td className="py-1 px-1 text-gray-400">{t.machineName}</td>
                    <td className="py-1 px-1 text-center">{t.estimatedHours}h</td>
                    <td className="py-1 px-1 text-center font-mono">{fmtDate(t.startDate)}</td>
                    <td className="py-1 px-1 text-center font-mono">{fmtDate(t.endDate)}</td>
                    <td className="py-1 px-1 text-center">
                      {t.isOutsourced ? <span className="text-purple-400">外发</span>
                        : t.isSuggestOutsource ? <span className="text-red-400 font-bold flex items-center justify-center gap-0.5"><AlertTriangle size={10} />建议外发</span>
                        : t.isOvertimeActivated ? <span className="text-orange-400">加班中</span>
                        : <span className="text-green-400">标准</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-xs text-gray-600 text-center mt-16">
            <Play size={24} className="mx-auto mb-2 text-gray-700" />
            点击【运行排产】开始沙盘推演
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 4. 全局排程大表 (含外发建议标记)
// ============================================================
function DashboardView({ publishedResult, orders }: {
  publishedResult: ScheduleResult | null;
  orders: ProjectOrder[];
}) {
  if (!publishedResult) {
    return (
      <div className="flex items-center justify-center h-full text-gray-600 text-sm">
        <div className="text-center">
          <CalendarDays size={32} className="mx-auto mb-2 text-gray-700" />
          <p>暂无正式排产数据</p>
          <p className="text-xs mt-1">请在【排产沙盘】中运行推演并保存</p>
        </div>
      </div>
    );
  }

  const { tasks, orderSummaries } = publishedResult;
  const allStepNames = [...new Set(tasks.map(t => t.stepName))];
  const stepOrder = ['模具设计', 'CAM编程', 'CNC加工', '铣床加工', '磨床加工', 'EDM加工', '慢走丝', '装配', '省模', '测量', '试模T0'];
  const sortedStepNames = allStepNames.sort((a, b) => {
    const ia = stepOrder.indexOf(a); const ib = stepOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  const fmtDate = (d: string) => { const [, m, day] = d.split('-'); return `${day}/${m}`; };

  return (
    <div className="p-3 overflow-auto h-full">
      <h2 className="text-sm font-bold text-blue-400 mb-3">全局排程大表 (正式)</h2>
      <div className="overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-gray-900">
              <th className="text-left py-2 px-2 border border-gray-800 sticky left-0 bg-gray-900 z-10 min-w-[120px]">模号</th>
              <th className="text-left py-2 px-2 border border-gray-800 min-w-[80px]">客户</th>
              {sortedStepNames.map(sn => (
                <th key={sn} className="text-center py-2 px-2 border border-gray-800 min-w-[70px] whitespace-nowrap">{sn}</th>
              ))}
              <th className="text-center py-2 px-2 border border-gray-800 min-w-[70px] bg-gray-800 font-bold">T0交期</th>
              <th className="text-center py-2 px-2 border border-gray-800 min-w-[70px] bg-gray-800 font-bold">实际T0</th>
            </tr>
          </thead>
          <tbody>
            {orderSummaries.map(os => {
              const orderTasks = tasks.filter(t => t.orderId === os.orderId);
              return (
                <tr key={os.orderId} className={`hover:bg-gray-900/50 ${os.isDelayed ? 'bg-red-950/20' : ''}`}>
                  <td className="py-1.5 px-2 border border-gray-800 sticky left-0 bg-gray-950 z-10 font-mono font-bold text-yellow-400">
                    {os.moldNumber}
                  </td>
                  <td className="py-1.5 px-2 border border-gray-800 text-gray-400">{os.customer}</td>
                  {sortedStepNames.map(sn => {
                    const task = orderTasks.find(t => t.stepName === sn);
                    if (!task) return <td key={sn} className="py-1.5 px-2 border border-gray-800 text-center text-gray-800">-</td>;

                    const isBottleneck = os.isDelayed && task.endDate >= os.targetT0;
                    return (
                      <td key={sn} className={`py-1.5 px-2 border border-gray-800 text-center font-mono
                        ${task.isOutsourced ? 'text-purple-400 italic' : ''}
                        ${task.isSuggestOutsource ? 'text-red-400 font-bold bg-red-950/30 border-red-700' : ''}
                        ${!task.isSuggestOutsource && task.isOvertimeActivated ? 'text-orange-400 bg-orange-950/20' : ''}
                        ${isBottleneck && !task.isSuggestOutsource ? 'text-red-400 font-bold bg-red-950/30' : ''}`}>
                        <span>{fmtDate(task.startDate)}</span>
                        {task.isOutsourced && <span className="text-[8px] ml-0.5">外</span>}
                        {task.isSuggestOutsource && !task.isOutsourced && (
                          <span className="ml-0.5 text-yellow-400 inline-flex items-center" title="建议外发">
                            <AlertTriangle size={9} />
                          </span>
                        )}
                        {task.isOvertimeActivated && !task.isSuggestOutsource && (
                          <span className="text-[8px] ml-0.5 text-orange-400" title="加班模式">⏰</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-1.5 px-2 border border-gray-800 text-center font-mono text-gray-300">{fmtDate(os.targetT0)}</td>
                  <td className={`py-1.5 px-2 border border-gray-800 text-center font-mono font-bold
                    ${os.isDelayed ? 'text-red-400 bg-red-950/40 border-red-700' : 'text-green-400'}`}>
                    {fmtDate(os.actualT0)}
                    {os.isDelayed && <span className="ml-1 text-[10px]">⚠</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-4 text-[10px] text-gray-500 flex-wrap">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> 按期(标准)</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400 inline-block" /> 加班赶工⏰</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> 延期/建议外发⚠</span>
        <span className="flex items-center gap-1"><span className="text-purple-400">斜体</span> 已外发工序</span>
        <span>日期格式: DD/MM</span>
      </div>
    </div>
  );
}
