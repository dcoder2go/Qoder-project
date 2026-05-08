// ============================================================
// 模具智能 APS 排产系统 - TypeScript 数据模型
// ============================================================

/** 资源库 - 机台/人员 */
export interface MachineResource {
  id: string;
  code: string;
  name: string;
  department: string;
  group: string;
  standardHours: number;
  maxHours: number;
  plannedRatio: number;
  allowOvertime: boolean;
  isActive: boolean;
}

/** 例外日历条目 */
export interface ExceptionCalendar {
  date: string; // YYYY-MM-DD
  machineId: string;
  overrideHours: number;
}

/** 单模工序实例 */
export interface MoldStepInstance {
  id: string;
  stepName: string;
  estimatedHours: number;
  targetMachine: string; // machineId or group name
  dependencyId: string | null;
  isOutsourced: boolean;
}

/** 项目工单 */
export interface ProjectOrder {
  id: string;
  customer: string;
  projectName: string;
  targetT0: string; // YYYY-MM-DD
  startDate: string; // YYYY-MM-DD 排产基准日
  moldNumber: string;
  steps: MoldStepInstance[];
  priorityIndex: number;
}

/** 排产引擎输出 - 排程结果 */
export interface ScheduledTask {
  stepId: string;
  orderId: string;
  moldNumber: string;
  stepName: string;
  machineId: string;
  machineName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  estimatedHours: number;
  isOutsourced: boolean;
  isOvertimeActivated: boolean;
  isSuggestOutsource: boolean;
}

/** 排产引擎输出 - 完整排产结果 */
export interface ScheduleResult {
  tasks: ScheduledTask[];
  orderSummaries: OrderSummary[];
}

/** 工单排产摘要 */
export interface OrderSummary {
  orderId: string;
  moldNumber: string;
  customer: string;
  targetT0: string;
  actualT0: string;
  isDelayed: boolean;
}

/** 工序模板等级 */
export type MoldGrade = 'S' | 'A' | 'B' | 'C';

/** 工序模板条目 */
export interface StepTemplate {
  stepName: string;
  defaultGroup: string;
  defaultHours: number;
  dependsOn: string | null; // stepName of dependency
}

/** 应用全局状态 */
export interface AppState {
  machines: MachineResource[];
  exceptions: ExceptionCalendar[];
  orders: ProjectOrder[];
  publishedResult: ScheduleResult | null;
}
