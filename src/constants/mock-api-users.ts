////////////////////////////////////////////////////////////////////////////////
// 🛑 Nothing in here has anything to do with Nextjs, it's just a fake database
////////////////////////////////////////////////////////////////////////////////

import { matchSorter } from 'match-sorter';

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: string;
  role: string;
  created_at: string;
  updated_at: string;
};

// 练习用示例用户：姓名、邮箱、电话都是编的
const SURNAMES = [
  '王',
  '李',
  '张',
  '刘',
  '陈',
  '杨',
  '黄',
  '赵',
  '周',
  '吴',
  '徐',
  '孙',
  '马',
  '朱',
  '胡',
  '郭',
  '何',
  '林',
  '高',
  '罗'
];
const GIVEN_NAMES = [
  '嘉怡',
  '子轩',
  '思远',
  '雨桐',
  '浩然',
  '若曦',
  '明哲',
  '静仪',
  '天佑',
  '佳琪',
  '文博',
  '雅楠',
  '星辰',
  '沐辰',
  '书瑶',
  '一鸣',
  '安然',
  '知远',
  '晓棠',
  '清和'
];

function buildSampleUser(id: number): User {
  const roles = ['开发', '设计', '经理', '测试', '运维', '产品负责人'];
  const statuses = ['在职', '停用', '待邀请'];
  const last_name = SURNAMES[(id - 1) % SURNAMES.length];
  const first_name = GIVEN_NAMES[((id - 1) * 7) % GIVEN_NAMES.length];
  const pinyin = `user${String(id).padStart(3, '0')}`;

  return {
    id,
    first_name,
    last_name,
    email: `${pinyin}@example.com`,
    phone: `1${[3, 5, 7, 8][id % 4]}${String(100000000 + id * 137911).slice(0, 9)}`,
    status: statuses[id % statuses.length],
    role: roles[id % roles.length],
    created_at: new Date(Date.UTC(2023, (id - 1) % 12, ((id - 1) % 27) + 1)).toISOString(),
    updated_at: new Date(Date.UTC(2024, 0, ((id - 1) % 27) + 1)).toISOString()
  };
}


// Mock user data store
const fakeUsersStore = {
  records: [] as User[],

  initialize() {
    const sampleUsers: User[] = [];
    for (let i = 1; i <= 50; i++) {
      sampleUsers.push(buildSampleUser(i));
    }

    this.records = sampleUsers;
  },

  async getAll({ roles = [], search }: { roles?: string[]; search?: string }) {
    let users = [...this.records];

    if (roles.length > 0) {
      users = users.filter((user) => roles.includes(user.role));
    }

    if (search) {
      users = matchSorter(users, search, {
        keys: ['first_name', 'last_name', 'email']
      });
    }

    return users;
  },

  async createUser(data: Omit<User, 'id' | 'created_at' | 'updated_at'>) {
    await delay(800);

    const newUser: User = {
      ...data,
      id: this.records.length + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.records.push(newUser);

    return {
      success: true,
      message: '用户创建成功',
      user: newUser
    };
  },

  async updateUser(id: number, data: Omit<User, 'id' | 'created_at' | 'updated_at'>) {
    await delay(800);

    const index = this.records.findIndex((user) => user.id === id);

    if (index === -1) {
      return { success: false, message: `未找到 ID 为 ${id} 的用户` };
    }

    this.records[index] = {
      ...this.records[index],
      ...data,
      updated_at: new Date().toISOString()
    };

    return {
      success: true,
      message: '用户更新成功',
      user: this.records[index]
    };
  },

  async deleteUser(id: number) {
    await delay(800);

    const index = this.records.findIndex((user) => user.id === id);

    if (index === -1) {
      return { success: false, message: `未找到 ID 为 ${id} 的用户` };
    }

    this.records.splice(index, 1);

    return {
      success: true,
      message: '用户删除成功'
    };
  },

  async getUsers({
    page = 1,
    limit = 10,
    roles,
    search,
    sort
  }: {
    page?: number;
    limit?: number;
    roles?: string | string[];
    search?: string;
    sort?: string;
  }) {
    await delay(800);
    const rolesArray = roles ? (Array.isArray(roles) ? roles : String(roles).split(/[.,]/)) : [];
    const allUsers = await this.getAll({
      roles: rolesArray,
      search
    });

    // Sorting
    if (sort) {
      try {
        const sortItems = JSON.parse(sort) as {
          id: string;
          desc: boolean;
        }[];
        if (sortItems.length > 0) {
          const { id, desc } = sortItems[0];
          allUsers.sort((a, b) => {
            // Handle computed 'name' column
            const aVal =
              id === 'name' ? `${a.first_name} ${a.last_name}` : (a as Record<string, unknown>)[id];
            const bVal =
              id === 'name' ? `${b.first_name} ${b.last_name}` : (b as Record<string, unknown>)[id];
            if (typeof aVal === 'number' && typeof bVal === 'number') {
              return desc ? bVal - aVal : aVal - bVal;
            }
            const aStr = String(aVal ?? '').toLowerCase();
            const bStr = String(bVal ?? '').toLowerCase();
            return desc ? bStr.localeCompare(aStr) : aStr.localeCompare(bStr);
          });
        }
      } catch {
        // Invalid sort param — ignore
      }
    }

    const totalUsers = allUsers.length;

    const offset = (page - 1) * limit;
    const paginatedUsers = allUsers.slice(offset, offset + limit);

    return {
      success: true,
      time: new Date().toISOString(),
      message: '练习用示例数据，请勿当作真实数据',
      total_users: totalUsers,
      offset,
      limit,
      users: paginatedUsers
    };
  }
};

// Route handlers and pages are separate server bundles, each with its own copy of
// this module. Keep one store per server process on globalThis so they share data
// (the same singleton pattern Prisma documents for its client in Next.js).
const globalForMock = globalThis as typeof globalThis & { fakeUsers?: typeof fakeUsersStore };
if (!globalForMock.fakeUsers) {
  fakeUsersStore.initialize();
  globalForMock.fakeUsers = fakeUsersStore;
}

export const fakeUsers = globalForMock.fakeUsers;
