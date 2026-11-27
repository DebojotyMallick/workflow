import { useCallback, useState } from 'react';
import { deleteWorkflow, listWorkflows, saveWorkflow } from '../utils/storage';
import { newId } from '../utils/workflowFactory';

export function useWorkflows() {
  const [items, setItems] = useState(() => listWorkflows());
  const refresh = useCallback(() => setItems(listWorkflows()), []);

  const save = useCallback((wf) => { const s = saveWorkflow(wf); refresh(); return s; }, [refresh]);
  const remove = useCallback((id) => { deleteWorkflow(id); refresh(); }, [refresh]);
  const duplicate = useCallback((wf) => {
    const copy = saveWorkflow({ ...wf, id: newId('wf'), name: `${wf.name} (copy)`, createdAt: new Date().toISOString() });
    refresh();
    return copy;
  }, [refresh]);

  return { items, save, remove, duplicate };
}
