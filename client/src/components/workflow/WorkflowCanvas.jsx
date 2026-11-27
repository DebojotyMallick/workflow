import { Background, BackgroundVariant, Controls, MiniMap, ReactFlow } from '@xyflow/react';
import WorkflowNode from './WorkflowNode.jsx';
import { NODE_TYPES } from '../../constants/nodeTypes';

// Defined at module level so the object identity is stable (React Flow warns otherwise).
const nodeTypes = { workflow: WorkflowNode };

export default function WorkflowCanvas({ nodes, edges, onNodesChange, onEdgesChange, onConnect }) {
  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      nodeTypes={nodeTypes}
      colorMode="dark"
      fitView
      fitViewOptions={{ padding: 0.25 }}
      minZoom={0.2}
      deleteKeyCode={['Backspace', 'Delete']}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="#1e293b" />
      <Controls />
      <MiniMap pannable zoomable nodeColor={(n) => NODE_TYPES[n.data?.type]?.hex || '#64748b'} maskColor="rgba(2,6,23,0.7)" />
    </ReactFlow>
  );
}
