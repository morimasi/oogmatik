import React, { useMemo } from 'react';
import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    type Node,
    type Edge,
    Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from '@dagrejs/dagre';
import type { Curriculum } from '../../types';

interface CurriculumKnowledgeGraphProps {
    curriculum: Curriculum;
}

const NODE_WIDTH = 220;
const NODE_HEIGHT = 84;

function buildDagLayout(curriculum: Curriculum): { nodes: Node[]; edges: Edge[] } {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({ rankdir: 'LR', nodesep: 40, ranksep: 70 });

    const rawNodes: Node[] = [];
    const rawEdges: Edge[] = [];

    curriculum.schedule.forEach((dayPlan, idx) => {
        const nodeId = `day-${dayPlan.day}`;
        const completedCount = dayPlan.activities.filter((a) => a.status === 'completed').length;
        const totalCount = dayPlan.activities.length;
        const isCompleted = totalCount > 0 && completedCount === totalCount;

        dagreGraph.setNode(nodeId, { width: NODE_WIDTH, height: NODE_HEIGHT });

        rawNodes.push({
            id: nodeId,
            position: { x: 0, y: 0 },
            sourcePosition: Position.Right,
            targetPosition: Position.Left,
            data: {
                label: `Gün ${dayPlan.day}: ${dayPlan.focus} (${completedCount}/${totalCount})`,
            },
            style: {
                width: NODE_WIDTH,
                borderRadius: '16px',
                padding: '10px 12px',
                fontFamily: 'Lexend, sans-serif',
                fontSize: '12px',
                fontWeight: 600,
                border: isCompleted ? '2px solid #0D9488' : '1px solid rgba(148, 163, 184, 0.35)',
                background: isCompleted ? 'rgba(13, 148, 136, 0.14)' : 'rgba(15, 23, 42, 0.78)',
                color: '#F8FAFC',
                backdropFilter: 'blur(10px)',
            },
        });

        if (idx > 0) {
            const prevId = `day-${curriculum.schedule[idx - 1].day}`;
            rawEdges.push({
                id: `edge-${prevId}-${nodeId}`,
                source: prevId,
                target: nodeId,
                animated: !isCompleted,
                style: { stroke: isCompleted ? '#0D9488' : '#6366F1', strokeWidth: 2 },
            });
            dagreGraph.setEdge(prevId, nodeId);
        }
    });

    dagre.layout(dagreGraph);

    const layoutedNodes = rawNodes.map((node) => {
        const pos = dagreGraph.node(node.id);
        return {
            ...node,
            position: {
                x: pos.x - NODE_WIDTH / 2,
                y: pos.y - NODE_HEIGHT / 2,
            },
        };
    });

    return { nodes: layoutedNodes, edges: rawEdges };
}

export const CurriculumKnowledgeGraph: React.FC<CurriculumKnowledgeGraphProps> = ({ curriculum }) => {
    const { nodes, edges } = useMemo(() => buildDagLayout(curriculum), [curriculum]);

    return (
        <div className="w-full h-[460px] rounded-[2rem] border border-white/15 bg-slate-950/60 backdrop-blur-xl overflow-hidden">
            <ReactFlow nodes={nodes} edges={edges} fitView>
                <Background gap={18} size={1} color="rgba(148,163,184,0.2)" />
                <Controls />
                <MiniMap
                    nodeColor="#4F46E5"
                    maskColor="rgba(15, 23, 42, 0.7)"
                    style={{ background: 'rgba(15, 23, 42, 0.9)' }}
                />
            </ReactFlow>
        </div>
    );
};
