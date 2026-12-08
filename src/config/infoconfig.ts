import type { InfobarContent } from '@/components/ui/infobar';

export const productInfoContent: InfobarContent = {
  title: '商品管理',
  sections: [
    {
      title: '概览',
      description:
        '商品页用来维护商品台账。表格支持服务端排序、筛选、分页和搜索，点右上角「新增商品」可以建档。',
      links: [
        {
          title: '商品管理说明',
          url: '#'
        }
      ]
    },
    {
      title: '新增商品',
      description:
        '点页头的「新增商品」进入表单，填写名称、描述、价格、分类，并上传商品图片。标 * 的字段为必填。',
      links: [
        {
          title: '新增商品文档',
          url: '#'
        }
      ]
    },
    {
      title: '编辑商品',
      description:
        '在表格里点某一行的操作菜单，选择「编辑」即可修改该商品信息。提交后自动保存，并刷新列表缓存。',
      links: [
        {
          title: '编辑商品说明',
          url: '#'
        }
      ]
    },
    {
      title: '删除商品',
      description:
        '在操作菜单里选择「删除」，确认后该商品会从台账中移除。删除不可恢复，请谨慎操作。',
      links: [
        {
          title: '删除规则',
          url: '#'
        }
      ]
    },
    {
      title: '表格能力',
      description:
        '点列头可以排序；用工具栏的筛选控件按名称、分类过滤；底部分页切换页码；搜索框支持模糊匹配。',
      links: [
        {
          title: '表格功能说明',
          url: '#'
        },
        {
          title: '排序与筛选指南',
          url: '#'
        }
      ]
    },
    {
      title: '字段说明',
      description:
        '商品包含这些字段：名称（必填）、描述（选填）、价格（数字）、分类（用于归类）、商品图片（上传照片）。新增和修改时都可编辑。',
      links: [
        {
          title: '字段规范',
          url: '#'
        }
      ]
    }
  ]
};
