import type { MachineResource, ExceptionCalendar, ProjectOrder, ScheduledTask, ScheduleResult, OrderSummary } from './types';

// ============================================================
// 梯度决策排产引擎 - 标准模式 → 自动加班 → 外发建议
// ============================================================

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** 获取某机台某天的有效产能 (mode: 'standard' | 'overtime') */
function getDailyCapacity(
  machineId: string,
  date: Date,
  machines: MachineResource[],
  exceptions: ExceptionCalendar[],
  mode: 'standard' | 'overtime'
): number {
  const dateStr = toDateStr(date);
  const machine = machines.find(m => m.id === machineId);
  if (!machine) return 0;

  // 优先读取例外日历
  const exc = exceptions.find(e => e.date === dateStr && e.machineId === machineId);
  if (exc !== undefined) {
    // 例外日历在加班模式下也受 maxHours 上限约束
    if (mode === 'overtime' && machine.allowOvertime) {
      return Math.min(exc.overrideHours, machine.maxHours);
    }
    return exc.overrideHours;
  }

  if (mode === 'overtime' && machine.allowOvertime) {
    // 加班模式: 直接使用 maxHours (忽略 plannedRatio)
    return machine.maxHours;
  }
  // 标准模式
  return machine.standardHours * machine.plannedRatio;
}

interface SimulateStepResult {
  startDate: Date;
  endDate: Date;
}

/**
 * 模拟单工序在指定机台上的排产
 * 返回开始和结束日期，但不修改占用表（dry-run 可用）
 */
function simulateStep(
  machineId: string,
  estimatedHours: number,
  earliest: Date,
  occupancy: Record<string, Record<string, number>>,
  machines: MachineResource[],
  exceptions: ExceptionCalendar[],
  mode: 'standard' | 'overtime'
): SimulateStepResult {
  // 找最早有产能的天
  let d = new Date(earliest);
  let maxSearch = 365;
  while (maxSearch-- > 0) {
    const cap = getDailyCapacity(machineId, d, machines, exceptions, mode);
    const used = occupancy[machineId]?.[toDateStr(d)] ?? 0;
    if (cap - used > 0.01) break;
    d = addDays(d, 1);
  }

  const startDate = new Date(d);
  let remaining = estimatedHours;
  let currentDay = new Date(d);
  let maxDays = 365;

  while (remaining > 0.01 && maxDays-- > 0) {
    const cap = getDailyCapacity(machineId, currentDay, machines, exceptions, mode);
    const used = occupancy[machineId]?.[toDateStr(currentDay)] ?? 0;
    const avail = Math.max(0, cap - used);
    if (avail > 0.01) {
      remaining -= Math.min(remaining, avail);
    }
    if (remaining > 0.01) {
      currentDay = addDays(currentDay, 1);
    }
  }

  return { startDate, endDate: currentDay };
}

/** 实际占用机台资源 */
function occupyStep(
  machineId: string,
  estimatedHours: number,
  earliest: Date,
  occupancy: Record<string, Record<string, number>>,
  machines: MachineResource[],
  exceptions: ExceptionCalendar[],
  mode: 'standard' | 'overtime'
): SimulateStepResult {
  let d = new Date(earliest);
  let maxSearch = 365;
  while (maxSearch-- > 0) {
    const cap = getDailyCapacity(machineId, d, machines, exceptions, mode);
    const used = occupancy[machineId]?.[toDateStr(d)] ?? 0;
    if (cap - used > 0.01) break;
    d = addDays(d, 1);
  }

  const startDate = new Date(d);
  let remaining = estimatedHours;
  let currentDay = new Date(d);
  let maxDays = 365;

  while (remaining > 0.01 && maxDays-- > 0) {
    const cap = getDailyCapacity(machineId, currentDay, machines, exceptions, mode);
    const dateStr = toDateStr(currentDay);
    const used = occupancy[machineId]?.[dateStr] ?? 0;
    const avail = Math.max(0, cap - used);
    if (avail > 0.01) {
      const use = Math.min(remaining, avail);
      if (!occupancy[machineId]) occupancy[machineId] = {};
      occupancy[machineId][dateStr] = used + use;
      remaining -= use;
    }
    if (remaining > 0.01) {
      currentDay = addDays(currentDay, 1);
    }
  }

  return { startDate, endDate: currentDay };
}

/**
 * 核心排产函数 - 梯度决策
 * 第一步：标准模式排产
 * 第二步：若延期则自动激活加班(maxHours)
 * 第三步：若仍延期则标记外发建议
 */
export function runScheduler(
  orders: ProjectOrder[],
  machines: MachineResource[],
  exceptions: ExceptionCalendar[]
): ScheduleResult {
  // 仅使用 active 机台
  const activeMachines = machines.filter(m => m.isActive);

  // 解析目标机台
  function resolveMachine(target: string): string {
    const direct = activeMachines.find(m => m.id === target);
    if (direct) return direct.id;
    const group = activeMachines.filter(m => m.group === target);
    if (group.length > 0) return group[0].id;
    return target;
  }

  const sorted = [...orders].sort((a, b) => a.priorityIndex - b.priorityIndex);

  // ========== PASS 1: 标准模式排产 ==========
  const stdOccupancy: Record<string, Record<string, number>> = {};
  const stdTasks: Map<string, ScheduledTask> = new Map(); // stepId -> task
  const stdStepEndDates: Record<string, Date> = {};

  for (const order of sorted) {
    for (const step of order.steps) {
      if (step.isOutsourced) {
        let earliest = parseDate(order.startDate);
        if (step.dependencyId && stdStepEndDates[step.dependencyId]) {
          earliest = stdStepEndDates[step.dependencyId];
        }
        const days = Math.max(1, Math.ceil(step.estimatedHours / 8));
        const endDate = addDays(earliest, days);
        stdStepEndDates[step.id] = endDate;
        stdTasks.set(step.id, {
          stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
          stepName: step.stepName, machineId: 'OUTSOURCE', machineName: '外发加工',
          startDate: toDateStr(earliest), endDate: toDateStr(endDate),
          estimatedHours: step.estimatedHours, isOutsourced: true,
          isOvertimeActivated: false, isSuggestOutsource: false,
        });
        continue;
      }

      const machineId = resolveMachine(step.targetMachine);
      const machine = activeMachines.find(m => m.id === machineId);
      const machineName = machine?.name ?? step.targetMachine;

      if (step.estimatedHours <= 0) {
        let start = parseDate(order.startDate);
        if (step.dependencyId && stdStepEndDates[step.dependencyId]) {
          start = stdStepEndDates[step.dependencyId];
        }
        stdStepEndDates[step.id] = start;
        stdTasks.set(step.id, {
          stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
          stepName: step.stepName, machineId, machineName,
          startDate: toDateStr(start), endDate: toDateStr(start),
          estimatedHours: 0, isOutsourced: false,
          isOvertimeActivated: false, isSuggestOutsource: false,
        });
        continue;
      }

      let earliest = parseDate(order.startDate);
      if (step.dependencyId && stdStepEndDates[step.dependencyId]) {
        const depEnd = stdStepEndDates[step.dependencyId];
        if (depEnd > earliest) earliest = depEnd;
      }

      const res = occupyStep(machineId, step.estimatedHours, earliest, stdOccupancy, activeMachines, exceptions, 'standard');
      stdStepEndDates[step.id] = addDays(res.endDate, 1);

      stdTasks.set(step.id, {
        stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
        stepName: step.stepName, machineId, machineName,
        startDate: toDateStr(res.startDate), endDate: toDateStr(res.endDate),
        estimatedHours: step.estimatedHours, isOutsourced: false,
        isOvertimeActivated: false, isSuggestOutsource: false,
      });
    }
  }

  // ========== 检查哪些工单延期并需要梯度升级 ==========
  // 找出每个 order 的实际结束日
  function getOrderActualT0(orderId: string, taskMap: Map<string, ScheduledTask>, order: ProjectOrder): string {
    let maxEnd = parseDate(order.startDate);
    for (const step of order.steps) {
      const t = taskMap.get(step.id);
      if (t) {
        const d = parseDate(t.endDate);
        if (d > maxEnd) maxEnd = d;
      }
    }
    return toDateStr(maxEnd);
  }

  // 识别延期工单
  const delayedOrderIds = new Set<string>();
  for (const order of sorted) {
    const actualT0 = getOrderActualT0(order.id, stdTasks, order);
    if (actualT0 > order.targetT0) {
      delayedOrderIds.add(order.id);
    }
  }

  // ========== PASS 2: 对延期工单用加班模式完整重排 ==========
  // 全部重排（因为资源互相竞争，改变一个工单的用时会影响其他工单）
  const otOccupancy: Record<string, Record<string, number>> = {};
  const finalTasks: Map<string, ScheduledTask> = new Map();
  const otStepEndDates: Record<string, Date> = {};

  for (const order of sorted) {
    const needOvertime = delayedOrderIds.has(order.id);

    for (const step of order.steps) {
      if (step.isOutsourced) {
        let earliest = parseDate(order.startDate);
        if (step.dependencyId && otStepEndDates[step.dependencyId]) {
          earliest = otStepEndDates[step.dependencyId];
        }
        const days = Math.max(1, Math.ceil(step.estimatedHours / 8));
        const endDate = addDays(earliest, days);
        otStepEndDates[step.id] = endDate;
        finalTasks.set(step.id, {
          stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
          stepName: step.stepName, machineId: 'OUTSOURCE', machineName: '外发加工',
          startDate: toDateStr(earliest), endDate: toDateStr(endDate),
          estimatedHours: step.estimatedHours, isOutsourced: true,
          isOvertimeActivated: false, isSuggestOutsource: false,
        });
        continue;
      }

      const machineId = resolveMachine(step.targetMachine);
      const machine = activeMachines.find(m => m.id === machineId);
      const machineName = machine?.name ?? step.targetMachine;
      const mode = (needOvertime && machine?.allowOvertime) ? 'overtime' as const : 'standard' as const;
      const isOT = mode === 'overtime';

      if (step.estimatedHours <= 0) {
        let start = parseDate(order.startDate);
        if (step.dependencyId && otStepEndDates[step.dependencyId]) {
          start = otStepEndDates[step.dependencyId];
        }
        otStepEndDates[step.id] = start;
        finalTasks.set(step.id, {
          stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
          stepName: step.stepName, machineId, machineName,
          startDate: toDateStr(start), endDate: toDateStr(start),
          estimatedHours: 0, isOutsourced: false,
          isOvertimeActivated: isOT, isSuggestOutsource: false,
        });
        continue;
      }

      let earliest = parseDate(order.startDate);
      if (step.dependencyId && otStepEndDates[step.dependencyId]) {
        const depEnd = otStepEndDates[step.dependencyId];
        if (depEnd > earliest) earliest = depEnd;
      }

      const res = occupyStep(machineId, step.estimatedHours, earliest, otOccupancy, activeMachines, exceptions, mode);
      otStepEndDates[step.id] = addDays(res.endDate, 1);

      finalTasks.set(step.id, {
        stepId: step.id, orderId: order.id, moldNumber: order.moldNumber,
        stepName: step.stepName, machineId, machineName,
        startDate: toDateStr(res.startDate), endDate: toDateStr(res.endDate),
        estimatedHours: step.estimatedHours, isOutsourced: false,
        isOvertimeActivated: isOT, isSuggestOutsource: false,
      });
    }
  }

  // ========== PASS 3: 检查仍然延期的工单，标记外发建议 ==========
  const allTasks: ScheduledTask[] = [];
  const summaries: OrderSummary[] = [];

  for (const order of sorted) {
    const actualT0 = getOrderActualT0(order.id, finalTasks, order);
    const isDelayed = actualT0 > order.targetT0;

    // 标记延期工单中贡献延期的工序为 isSuggestOutsource
    for (const step of order.steps) {
      const task = finalTasks.get(step.id)!;
      if (isDelayed && !task.isOutsourced && task.endDate >= order.targetT0) {
        task.isSuggestOutsource = true;
      }
      allTasks.push(task);
    }

    summaries.push({
      orderId: order.id,
      moldNumber: order.moldNumber,
      customer: order.customer,
      targetT0: order.targetT0,
      actualT0,
      isDelayed,
    });
  }

  return { tasks: allTasks, orderSummaries: summaries };
}
