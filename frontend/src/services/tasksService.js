// Single entry point for task/tag data. Components call useTasksService()
// and never need to know whether they are in demo mode.
import { useAuth } from '../AuthContext';
import { apiTasksService } from './apiTasksService';
import { demoTasksService } from './demoTasksService';

export function useTasksService() {
  const { demo } = useAuth();
  return demo ? demoTasksService : apiTasksService;
}
