/**
 * Deterministic layout for the workflow map.
 *
 *  start
 *    │
 *  [Module 01] ──(expanded)──▶ groups in a row, each group's topics stacked below it
 *    │
 *  [Module 02] …
 *
 * Module dependencies that skip the spine (e.g. Auth depends on Databases AND Dependencies)
 * are drawn as dashed curves on the right of the spine.
 */
import { MarkerType, type Edge, type Node } from '@xyflow/react';
import { modules, topicsOfGroup } from '../../data/registry';
import { accent } from '../../lib/colors';
import type { Module, ModuleGroup, TopicMeta } from '../../types/content';

export const SIZE = {
  module: { w: 330, h: 80 },
  group: { w: 244, h: 56 },
  topic: { w: 232, h: 46 },
  start: { w: 280, h: 56 },
};
const GAP_X = 26;
const TOPIC_GAP = 10;
const SPINE_GAP = 70;

export type StartNodeData = { kind: 'start' };
export type ModuleNodeData = { kind: 'module'; module: Module; expanded: boolean };
export type GroupNodeData = { kind: 'group'; module: Module; group: ModuleGroup; count: number; expanded: boolean };
export type TopicNodeData = { kind: 'topic'; module: Module; topic: TopicMeta };
export type FlowNodeData = StartNodeData | ModuleNodeData | GroupNodeData | TopicNodeData;
export type FlowNode = Node<FlowNodeData>;

export interface LayoutInput {
  expandedModules: Set<string>;
  expandedGroups: Set<string>;
  visibleModules?: Set<string>; // module filter
  showModuleLinks: boolean;
}

export function buildLayout({ expandedModules, expandedGroups, visibleModules, showModuleLinks }: LayoutInput) {
  const nodes: FlowNode[] = [];
  const edges: Edge[] = [];
  let y = 0;

  const mods = modules.filter((m) => !visibleModules || visibleModules.size === 0 || visibleModules.has(m.id));

  nodes.push({ id: 'start', type: 'start', position: { x: -SIZE.start.w / 2, y }, data: { kind: 'start' }, width: SIZE.start.w, height: SIZE.start.h });
  y += SIZE.start.h + SPINE_GAP - 20;
  let prevId = 'start';

  for (const m of mods) {
    const mid = `module:${m.id}`;
    const expanded = expandedModules.has(m.id);
    nodes.push({ id: mid, type: 'module', position: { x: -SIZE.module.w / 2, y }, data: { kind: 'module', module: m, expanded }, width: SIZE.module.w, height: SIZE.module.h });
    edges.push({
      id: `spine:${prevId}->${mid}`,
      source: prevId,
      target: mid,
      sourceHandle: 'b',
      targetHandle: 't',
      type: 'smoothstep',
      style: { stroke: 'var(--line-strong)', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--line-strong)', width: 16, height: 16 },
    });
    prevId = mid;
    y += SIZE.module.h;

    if (expanded) {
      const groups = m.groups;
      const rowW = groups.length * SIZE.group.w + (groups.length - 1) * GAP_X;
      let gx = -rowW / 2;
      const gy = y + 46;
      let maxColumn = 0;
      for (const g of groups) {
        const gid = `group:${g.id}`;
        const ts = topicsOfGroup(m.id, g.id);
        const gExpanded = expandedGroups.has(g.id);
        nodes.push({ id: gid, type: 'group', position: { x: gx, y: gy }, data: { kind: 'group', module: m, group: g, count: ts.length, expanded: gExpanded }, width: SIZE.group.w, height: SIZE.group.h });
        edges.push({
          id: `mg:${mid}->${gid}`,
          source: mid,
          target: gid,
          sourceHandle: 'b',
          targetHandle: 't',
          type: 'smoothstep',
          style: { stroke: accent(m.color), strokeOpacity: 0.55, strokeWidth: 1.5 },
          markerEnd: { type: MarkerType.ArrowClosed, color: accent(m.color), width: 14, height: 14 },
        });
        if (gExpanded) {
          let ty = gy + SIZE.group.h + 16;
          for (const t of ts) {
            const tid = `topic:${t.id}`;
            nodes.push({ id: tid, type: 'topic', position: { x: gx + 12, y: ty }, data: { kind: 'topic', module: m, topic: t }, width: SIZE.topic.w, height: SIZE.topic.h });
            edges.push({
              id: `gt:${gid}->${tid}`,
              source: gid,
              target: tid,
              sourceHandle: 'bl',
              targetHandle: 'l',
              type: 'smoothstep',
              style: { stroke: accent(m.color), strokeOpacity: 0.35, strokeWidth: 1.2 },
            });
            ty += SIZE.topic.h + TOPIC_GAP;
          }
          maxColumn = Math.max(maxColumn, ts.length);
        }
        gx += SIZE.group.w + GAP_X;
      }
      const columnH = maxColumn ? 16 + maxColumn * (SIZE.topic.h + TOPIC_GAP) : 0;
      y = gy + SIZE.group.h + columnH + 20;
    }
    y += SPINE_GAP;
  }

  // module dependency links that skip the spine
  if (showModuleLinks) {
    const order = mods.map((m) => m.id);
    for (const m of mods) {
      for (const dep of m.dependsOn) {
        const i = order.indexOf(dep);
        const j = order.indexOf(m.id);
        if (i < 0 || j < 0 || j - i === 1) continue;
        edges.push({
          id: `dep:${dep}->${m.id}`,
          source: `module:${dep}`,
          target: `module:${m.id}`,
          sourceHandle: 'r',
          targetHandle: 'rt',
          type: 'default',
          data: { kind: 'module-dep' },
          style: { stroke: '#f59e0b', strokeOpacity: 0.45, strokeWidth: 1.3, strokeDasharray: '5 5' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#f59e0b', width: 12, height: 12 },
        });
      }
    }
  }

  return { nodes, edges };
}
