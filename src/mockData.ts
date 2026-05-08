import type { MachineResource, ExceptionCalendar, ProjectOrder, StepTemplate, MoldGrade } from './types';

// ============================================================
// 车间实况数据 - 52台机台/人员
// ============================================================
export const defaultMachines: MachineResource[] = [
  // --- 线割 ---
  { id: 'm1', code: 'WEDM-SDK', name: '沙迪克', department: '线割', group: 'WEDM_Slow', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm2', code: 'WEDM-XME', name: '夏米尔', department: '线割', group: 'WEDM_Slow', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm3', code: 'WEDM-MID', name: '中走丝', department: '线割', group: 'WEDM_Mid', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm4', code: 'WEDM-F1', name: '快走丝1号机', department: '线割', group: 'WEDM_Fast', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm5', code: 'WEDM-F2', name: '快走丝2号机', department: '线割', group: 'WEDM_Fast', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  // --- CNC ---
  { id: 'm6', code: 'CNC-6', name: 'CNC6号机', department: 'CNC', group: 'CNC_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm7', code: 'CNC-7', name: 'CNC7号机', department: 'CNC', group: 'CNC_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm8', code: 'CNC-8', name: 'CNC8号机', department: 'CNC', group: 'CNC_Day', standardHours: 10, maxHours: 10, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm9', code: 'CNC-4', name: 'CNC4号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm10', code: 'CNC-3', name: 'CNC3号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm11', code: 'CNC-1', name: 'CNC1号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm12', code: 'CNC-2', name: 'CNC2号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm13', code: 'CNC-9', name: 'CNC9号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm14', code: 'CNC-5', name: 'CNC5号机', department: 'CNC', group: 'CNC_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  // --- 铣磨 ---
  { id: 'm15', code: 'MILL-LCD', name: '李超达', department: '铣床', group: 'Mill', standardHours: 10, maxHours: 11, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm16', code: 'MILL-LZM', name: '赖祖茂', department: '铣床', group: 'Mill', standardHours: 10, maxHours: 11, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm17', code: 'GRD-ZFP', name: '曾凡平', department: '磨床', group: 'Grind', standardHours: 10, maxHours: 11, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm18', code: 'GRD-HY', name: '黄毅', department: '磨床', group: 'Grind', standardHours: 10, maxHours: 11, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm19', code: 'GRD-THH', name: '唐鹤慧', department: '磨床', group: 'Grind', standardHours: 10, maxHours: 11, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  // --- 装配 ---
  { id: 'm20', code: 'ASS-HTL', name: '黄增林', department: '装配', group: 'Assembly_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm21', code: 'ASS-ZYR', name: '张育荣', department: '装配', group: 'Assembly_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm22', code: 'ASS-GDD', name: '郭冬东', department: '装配', group: 'Assembly_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm23', code: 'ASS-LHJ', name: '梁华均', department: '装配', group: 'Assembly_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm24', code: 'ASS-WJH', name: '汪江华', department: '装配', group: 'Assembly_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm25', code: 'ASS-QJ', name: '钱嘉', department: '装配', group: 'Assembly_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  // --- EDM ---
  { id: 'm26', code: 'EDM-9', name: 'EDM9号机', department: 'EDM', group: 'EDM_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm27', code: 'EDM-5', name: 'EDM5号机', department: 'EDM', group: 'EDM_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm28', code: 'EDM-6', name: 'EDM6号机', department: 'EDM', group: 'EDM_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm29', code: 'EDM-7', name: 'EDM7号机', department: 'EDM', group: 'EDM_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm30', code: 'EDM-8', name: 'EDM8号机', department: 'EDM', group: 'EDM_24H', standardHours: 21, maxHours: 21, plannedRatio: 0.8, allowOvertime: false, isActive: true },
  { id: 'm31', code: 'EDM-1', name: 'EDM1号机', department: 'EDM', group: 'EDM_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm32', code: 'EDM-3', name: 'EDM3号机', department: 'EDM', group: 'EDM_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm33', code: 'EDM-4', name: 'EDM4号机', department: 'EDM', group: 'EDM_Day', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  // --- 设计 ---
  { id: 'm34', code: 'DES-ZWD', name: '张伟东', department: '设计', group: 'Design_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm35', code: 'DES-WXT', name: '吴信甜', department: '设计', group: 'Design_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm36', code: 'DES-ZG', name: '钟贵', department: '设计', group: 'Design_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm37', code: 'DES-LZ', name: '梁柱', department: '设计', group: 'Design_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm38', code: 'DES-CWB', name: '陈文彬', department: '设计', group: 'Design_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm39', code: 'DES-HHW', name: '胡鹤文', department: '设计', group: 'Design_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm40', code: 'DES-LBQ', name: '梁伯钦', department: '设计', group: 'Design_Huang', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm41', code: 'DES-QWJ', name: '秦文健', department: '设计', group: 'Design_Zeng', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  // --- CAM/省模/测量 ---
  { id: 'm42', code: 'CAM-ZZQ', name: '张振强', department: '编程', group: 'CAM', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm43', code: 'CAM-LXH', name: '刘小辉', department: '编程', group: 'CAM', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm44', code: 'CAM-CJK', name: '陈健坤', department: '编程', group: 'CAM', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm45', code: 'CAM-XM', name: '许敏', department: '编程', group: 'CAM', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm46', code: 'POL-CQC', name: '程庆春', department: '省模', group: 'Polish', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm47', code: 'POL-CZY', name: '陈宗英', department: '省模', group: 'Polish', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm48', code: 'POL-MHL', name: '毛红莲', department: '省模', group: 'Polish', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm49', code: 'MEA-ZHX', name: '赵海霞', department: '测量', group: 'Measure', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm50', code: 'MEA-HHB', name: '黄浩波', department: '测量', group: 'Measure', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm51', code: 'MEA-ZDH', name: '周杜辉', department: '测量', group: 'Measure', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
  { id: 'm52', code: 'MEA-CHJ', name: '陈海静', department: '测量', group: 'Measure', standardHours: 10, maxHours: 12, plannedRatio: 0.8, allowOvertime: true, isActive: true },
];

// ============================================================
// 工序模板 (按等级) - 适配新资源组
// ============================================================
const baseSteps: StepTemplate[] = [
  { stepName: '模具设计', defaultGroup: 'Design_Zeng', defaultHours: 80, dependsOn: null },
  { stepName: 'CAM编程', defaultGroup: 'CAM', defaultHours: 24, dependsOn: '模具设计' },
  { stepName: 'CNC加工', defaultGroup: 'CNC_24H', defaultHours: 48, dependsOn: 'CAM编程' },
  { stepName: '铣床加工', defaultGroup: 'Mill', defaultHours: 16, dependsOn: 'CNC加工' },
  { stepName: '磨床加工', defaultGroup: 'Grind', defaultHours: 16, dependsOn: '铣床加工' },
  { stepName: 'EDM加工', defaultGroup: 'EDM_24H', defaultHours: 36, dependsOn: '磨床加工' },
  { stepName: '慢走丝', defaultGroup: 'WEDM_Slow', defaultHours: 24, dependsOn: '磨床加工' },
  { stepName: '装配', defaultGroup: 'Assembly_Zeng', defaultHours: 40, dependsOn: 'EDM加工' },
  { stepName: '省模', defaultGroup: 'Polish', defaultHours: 16, dependsOn: '装配' },
  { stepName: '测量', defaultGroup: 'Measure', defaultHours: 8, dependsOn: '省模' },
  { stepName: '试模T0', defaultGroup: 'Assembly_Zeng', defaultHours: 8, dependsOn: '测量' },
];

export const stepTemplates: Record<MoldGrade, StepTemplate[]> = {
  S: baseSteps.map(s => ({ ...s, defaultHours: Math.round(s.defaultHours * 1.5) })),
  A: baseSteps,
  B: baseSteps.map(s => ({ ...s, defaultHours: Math.round(s.defaultHours * 0.7) })),
  C: baseSteps.filter(s => !['EDM加工', '慢走丝', '测量'].includes(s.stepName)).map(s => ({ ...s, defaultHours: Math.round(s.defaultHours * 0.5) })),
};

// ============================================================
// 预置例外日历
// ============================================================
export const defaultExceptions: ExceptionCalendar[] = [
  // 五一假期 - 全员休息
  { date: '2026-05-01', machineId: 'm34', overrideHours: 0 },
  { date: '2026-05-01', machineId: 'm35', overrideHours: 0 },
  { date: '2026-05-01', machineId: 'm20', overrideHours: 0 },
  { date: '2026-05-01', machineId: 'm21', overrideHours: 0 },
];

// ============================================================
// 预置 2 套模具工单 (带完整工序链)
// ============================================================
export const defaultOrders: ProjectOrder[] = [
  {
    id: 'ORD-001',
    customer: '比亚迪',
    projectName: '前保险杠模具',
    targetT0: '2026-06-15',
    startDate: '2026-04-23',
    moldNumber: 'BYD-2026-001',
    priorityIndex: 1,
    steps: [
      { id: 'S001-01', stepName: '模具设计', estimatedHours: 80, targetMachine: 'm34', dependencyId: null, isOutsourced: false },
      { id: 'S001-02', stepName: 'CAM编程', estimatedHours: 24, targetMachine: 'm42', dependencyId: 'S001-01', isOutsourced: false },
      { id: 'S001-03', stepName: 'CNC加工', estimatedHours: 48, targetMachine: 'm9', dependencyId: 'S001-02', isOutsourced: false },
      { id: 'S001-04', stepName: '铣床加工', estimatedHours: 16, targetMachine: 'm15', dependencyId: 'S001-03', isOutsourced: false },
      { id: 'S001-05', stepName: '磨床加工', estimatedHours: 16, targetMachine: 'm17', dependencyId: 'S001-04', isOutsourced: false },
      { id: 'S001-06', stepName: 'EDM加工', estimatedHours: 36, targetMachine: 'm27', dependencyId: 'S001-05', isOutsourced: false },
      { id: 'S001-07', stepName: '慢走丝', estimatedHours: 24, targetMachine: 'm1', dependencyId: 'S001-05', isOutsourced: false },
      { id: 'S001-08', stepName: '装配', estimatedHours: 40, targetMachine: 'm20', dependencyId: 'S001-06', isOutsourced: false },
      { id: 'S001-09', stepName: '省模', estimatedHours: 16, targetMachine: 'm46', dependencyId: 'S001-08', isOutsourced: false },
      { id: 'S001-10', stepName: '测量', estimatedHours: 8, targetMachine: 'm49', dependencyId: 'S001-09', isOutsourced: false },
      { id: 'S001-11', stepName: '试模T0', estimatedHours: 8, targetMachine: 'm20', dependencyId: 'S001-10', isOutsourced: false },
    ],
  },
  {
    id: 'ORD-002',
    customer: '特斯拉',
    projectName: '中控台模具',
    targetT0: '2026-06-01',
    startDate: '2026-04-23',
    moldNumber: 'TSL-2026-002',
    priorityIndex: 2,
    steps: [
      { id: 'S002-01', stepName: '模具设计', estimatedHours: 60, targetMachine: 'm37', dependencyId: null, isOutsourced: false },
      { id: 'S002-02', stepName: 'CAM编程', estimatedHours: 20, targetMachine: 'm43', dependencyId: 'S002-01', isOutsourced: false },
      { id: 'S002-03', stepName: 'CNC加工', estimatedHours: 36, targetMachine: 'm11', dependencyId: 'S002-02', isOutsourced: false },
      { id: 'S002-04', stepName: '铣床加工', estimatedHours: 12, targetMachine: 'm16', dependencyId: 'S002-03', isOutsourced: false },
      { id: 'S002-05', stepName: '磨床加工', estimatedHours: 12, targetMachine: 'm18', dependencyId: 'S002-04', isOutsourced: false },
      { id: 'S002-06', stepName: 'EDM加工', estimatedHours: 24, targetMachine: 'm28', dependencyId: 'S002-05', isOutsourced: false },
      { id: 'S002-07', stepName: '装配', estimatedHours: 32, targetMachine: 'm21', dependencyId: 'S002-06', isOutsourced: false },
      { id: 'S002-08', stepName: '省模', estimatedHours: 12, targetMachine: 'm47', dependencyId: 'S002-07', isOutsourced: false },
      { id: 'S002-09', stepName: '试模T0', estimatedHours: 8, targetMachine: 'm21', dependencyId: 'S002-08', isOutsourced: false },
    ],
  },
];
