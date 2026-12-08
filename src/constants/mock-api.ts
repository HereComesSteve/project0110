////////////////////////////////////////////////////////////////////////////////
// 🛑 Nothing in here has anything to do with Nextjs, it's just a fake database
////////////////////////////////////////////////////////////////////////////////

import { matchSorter } from 'match-sorter'; // For filtering

export const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Define the shape of Product data
export type Product = {
  photo_url: string;
  name: string;
  description: string;
  created_at: string;
  price: number;
  id: number;
  category: string;
  updated_at: string;
};

// 练习用示例商品：名称、描述、价格都是编的，只为了让页面有东西可看
const productCatalog: Omit<Product, 'id' | 'photo_url' | 'created_at' | 'updated_at'>[] = [
  {
    name: '无线降噪耳机 Pro',
    description: '入耳式主动降噪，续航 30 小时，支持双设备切换。',
    price: 1299,
    category: '电子数码'
  },
  {
    name: '智能手表 S2',
    description: '1.9 英寸屏幕，支持心率与睡眠监测，续航 14 天。',
    price: 899,
    category: '电子数码'
  },
  {
    name: 'USB-C 十一合一扩展坞',
    description: '含 HDMI、网口、读卡器与 100W 充电口，铝合金外壳。',
    price: 359,
    category: '电子数码'
  },
  {
    name: '机械键盘 87 键',
    description: '热插拔轴座，支持三模连接，PBT 键帽。',
    price: 469,
    category: '电子数码'
  },
  {
    name: '人体工学办公椅',
    description: '可调腰托与头枕，网布坐垫，静音脚轮。',
    price: 1599,
    category: '家居家具'
  },
  {
    name: '实木电动升降桌',
    description: '电动升降，高度记忆，桌面 120×60 厘米。',
    price: 2199,
    category: '家居家具'
  },
  {
    name: '记忆棉护颈枕',
    description: '慢回弹记忆棉，可拆洗枕套，侧睡也贴合。',
    price: 199,
    category: '家居家具'
  },
  {
    name: '纯棉宽松卫衣',
    description: '380 克重纯棉面料，落肩版型，四色可选。',
    price: 259,
    category: '服装鞋帽'
  },
  {
    name: '轻量缓震跑鞋',
    description: '回弹中底，透气网面，适合日常 5-10 公里。',
    price: 499,
    category: '服装鞋帽'
  },
  {
    name: '加厚帆布托特包',
    description: '加厚帆布，内置电脑夹层，可装 15 寸笔记本。',
    price: 139,
    category: '服装鞋帽'
  },
  {
    name: '木质拼装建筑模型',
    description: '1:80 比例，含 300 余块激光切割木片。',
    price: 328,
    category: '玩具乐器'
  },
  {
    name: '入门尤克里里',
    description: '23 寸桃花芯木面板，配琴包与调音器。',
    price: 299,
    category: '玩具乐器'
  },
  {
    name: '手冲咖啡入门套装',
    description: '含滤杯、分享壶与滤纸，适合 1-2 人份。',
    price: 258,
    category: '食品饮料'
  },
  {
    name: '云南日晒咖啡豆',
    description: '中度烘焙，坚果与红糖风味，250 克装。',
    price: 88,
    category: '食品饮料'
  },
  {
    name: '坚果每日礼盒',
    description: '7 种坚果分装共 30 小包，独立充氮保鲜。',
    price: 129,
    category: '食品饮料'
  },
  {
    name: 'A5 硬壳笔记本',
    description: '100 克重米白内页，可平摊，点阵内格。',
    price: 59,
    category: '图书文具'
  },
  {
    name: '中性笔 12 支装',
    description: '0.5 毫米子弹头，速干墨水，磨砂笔杆。',
    price: 36,
    category: '图书文具'
  },
  {
    name: '银质细链项链',
    description: '925 银材质，链长 45 厘米，附鉴定证书。',
    price: 699,
    category: '珠宝配饰'
  },
  {
    name: '氨基酸洁面乳',
    description: '温和表活含烟酰胺，适合敏感肌日常清洁。',
    price: 89,
    category: '美妆个护'
  },
  {
    name: '保湿修护面霜',
    description: '含神经酰胺与角鲨烷，50 克装，无香精。',
    price: 168,
    category: '美妆个护'
  }
];

function buildSampleProduct(id: number): Product {
  const seed = productCatalog[(id - 1) % productCatalog.length];

  return {
    ...seed,
    id,
    photo_url: `https://api.slingacademy.com/public/sample-products/${id}.png`,
    created_at: new Date(Date.UTC(2023, (id - 1) % 12, ((id - 1) % 27) + 1)).toISOString(),
    updated_at: new Date(Date.UTC(2024, 0, ((id - 1) % 27) + 1)).toISOString()
  };
}


// Mock product data store
const fakeProductsStore = {
  records: [] as Product[], // Holds the list of product objects

  // Initialize with sample data
  initialize() {
    const sampleProducts: Product[] = [];
    // Generate remaining records
    for (let i = 1; i <= 20; i++) {
      sampleProducts.push(buildSampleProduct(i));
    }

    this.records = sampleProducts;
  },

  // Get all products with optional category filtering and search
  async getAll({ categories = [], search }: { categories?: string[]; search?: string }) {
    let products = [...this.records];

    // Filter products based on selected categories
    if (categories.length > 0) {
      products = products.filter((product) => categories.includes(product.category));
    }

    // Search functionality across multiple fields
    if (search) {
      products = matchSorter(products, search, {
        keys: ['name', 'description', 'category']
      });
    }

    return products;
  },

  // Get paginated results with optional category filtering, search, and sorting
  async getProducts({
    page = 1,
    limit = 10,
    categories,
    search,
    sort
  }: {
    page?: number;
    limit?: number;
    categories?: string | string[];
    search?: string;
    sort?: string;
  }) {
    await delay(1000);
    const categoriesArray = categories
      ? Array.isArray(categories)
        ? categories
        : String(categories).split(/[.,]/)
      : [];
    const allProducts = await this.getAll({
      categories: categoriesArray,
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
          allProducts.sort((a, b) => {
            const aVal = (a as Record<string, unknown>)[id];
            const bVal = (b as Record<string, unknown>)[id];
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

    const totalProducts = allProducts.length;

    // Pagination logic
    const offset = (page - 1) * limit;
    const paginatedProducts = allProducts.slice(offset, offset + limit);

    // Mock current time
    const currentTime = new Date().toISOString();

    // Return paginated response
    return {
      success: true,
      time: currentTime,
      message: '练习用示例数据，请勿当作真实数据',
      total_products: totalProducts,
      offset,
      limit,
      products: paginatedProducts
    };
  },

  // Get a specific product by its ID
  async getProductById(id: number) {
    await delay(3000); // Simulate a slow API call

    // Find the product by its ID
    const product = this.records.find((product) => product.id === id);

    if (!product) {
      return {
        success: false,
        message: `未找到 ID 为 ${id} 的商品`
      };
    }

    // Mock current time
    const currentTime = new Date().toISOString();

    return {
      success: true,
      time: currentTime,
      message: `已找到 ID 为 ${id} 的商品`,
      product
    };
  },

  // Create a new product
  async createProduct(data: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'photo_url'>) {
    await delay(1000);

    const newProduct: Product = {
      ...data,
      id: this.records.length + 1,
      photo_url: `https://api.slingacademy.com/public/sample-products/${this.records.length + 1}.png`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.records.push(newProduct);

    return {
      success: true,
      message: '商品创建成功',
      product: newProduct
    };
  },

  // Update an existing product
  async updateProduct(
    id: number,
    data: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'photo_url'>
  ) {
    await delay(1000);

    const index = this.records.findIndex((product) => product.id === id);

    if (index === -1) {
      return {
        success: false,
        message: `未找到 ID 为 ${id} 的商品`
      };
    }

    this.records[index] = {
      ...this.records[index],
      ...data,
      updated_at: new Date().toISOString()
    };

    return {
      success: true,
      message: '商品更新成功',
      product: this.records[index]
    };
  },

  // Delete a product
  async deleteProduct(id: number) {
    await delay(1000);

    const index = this.records.findIndex((product) => product.id === id);

    if (index === -1) {
      return { success: false, message: `未找到 ID 为 ${id} 的商品` };
    }

    this.records.splice(index, 1);

    return {
      success: true,
      message: '商品删除成功'
    };
  }
};

// Route handlers and pages are separate server bundles, each with its own copy of
// this module. Keep one store per server process on globalThis so they share data
// (the same singleton pattern Prisma documents for its client in Next.js).
const globalForMock = globalThis as typeof globalThis & { fakeProducts?: typeof fakeProductsStore };
if (!globalForMock.fakeProducts) {
  fakeProductsStore.initialize();
  globalForMock.fakeProducts = fakeProductsStore;
}

export const fakeProducts = globalForMock.fakeProducts;
