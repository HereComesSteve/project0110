import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
// import { persist } from 'zustand/middleware';

export type Priority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  description?: string;
  assignee?: string;
  dueDate?: string;
};

type KanbanState = {
  columns: Record<string, Task[]>;
  setColumns: (columns: Record<string, Task[]>) => void;
  addTask: (title: string, description?: string) => void;
};

const initialColumns: Record<string, Task[]> = {
  backlog: [
    {
      id: '1',
      title: '账单系统切换到新的支付接口',
      priority: 'high',
      assignee: '陈晓',
      dueDate: '2026-04-08'
    },
    {
      id: '2',
      title: '报表支持导出 CSV',
      priority: 'medium',
      assignee: '李默',
      dueDate: '2026-04-12'
    },
    {
      id: '3',
      title: '调整新用户引导文案',
      priority: 'low',
      assignee: '周妍',
      dueDate: '2026-04-15'
    },
    {
      id: '9',
      title: '排查角色权限配置',
      priority: 'medium',
      assignee: '金诚',
      dueDate: '2026-04-10'
    }
  ],
  inProgress: [
    {
      id: '4',
      title: '重构消息通知服务',
      priority: 'high',
      assignee: '林川',
      dueDate: '2026-04-03'
    },
    {
      id: '5',
      title: '完成团队邀请流程',
      priority: 'medium',
      assignee: '叶宁',
      dueDate: '2026-04-06'
    },
    {
      id: '10',
      title: '修正定时任务的时区处理',
      priority: 'high',
      assignee: '陈晓',
      dueDate: '2026-04-04'
    }
  ],
  done: [
    {
      id: '6',
      title: '接入统一身份登录',
      priority: 'high',
      assignee: '金诚',
      dueDate: '2026-03-22'
    },
    {
      id: '7',
      title: '首页数据图表',
      priority: 'medium',
      assignee: '李默',
      dueDate: '2026-03-20'
    },
    {
      id: '8',
      title: '回调失败重试机制',
      priority: 'low',
      assignee: '林川',
      dueDate: '2026-03-18'
    }
  ]
};

export const useTaskStore = create<KanbanState>()(
  // To enable persistence across refreshes, uncomment the persist wrapper below:
  // persist(
  (set) => ({
    columns: initialColumns,

    setColumns: (columns) => set({ columns }),

    addTask: (title, description) =>
      set((state) => ({
        columns: {
          ...state.columns,
          backlog: [
            {
              id: uuid(),
              title,
              description,
              priority: 'medium' as Priority,
              assignee: undefined,
              dueDate: undefined
            },
            ...(state.columns.backlog ?? [])
          ]
        }
      }))
  })
  //   ,
  //   { name: 'kanban-store' }
  // )
);
