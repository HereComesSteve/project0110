import type { Conversation } from './types';

export const initialConversations: Conversation[] = [
  {
    id: 'billing-issue',
    name: '客服 小林',
    title: '账单问题 #4821',
    status: 'online',
    unread: 2,
    initials: '林',
    messages: [
      {
        id: 'billing-1',
        sender: 'contact',
        author: '小林',
        text: '你好！我看到你这个月的专业版被扣了两次费用，重复扣的那笔我已经提交退款了。',
        timestamp: '10:02'
      },
      {
        id: 'billing-2',
        sender: 'user',
        author: '我',
        text: '谢谢帮我发现。退款大概多久能到账？',
        timestamp: '10:05'
      },
      {
        id: 'billing-3',
        sender: 'contact',
        author: '小林',
        text: '一般 3 到 5 个工作日，具体看开户行。24 小时内你应该就能看到一笔待入账的金额。还有其他需要帮忙的吗？',
        timestamp: '10:08'
      }
    ],
    quickReplies: ['好的，谢谢！', '能给我一份退款凭证吗？', '我还想问一下升级套餐的事。'],
    autoReplies: [
      '不客气！为表歉意，我还给下个账期打了 9 折。',
      '当然可以，退款确认单已经发到你注册邮箱了。',
      '没问题，我可以把现有套餐逐个给你讲一下。'
    ]
  },
  {
    id: 'api-integration',
    name: '技术 小周',
    title: '接口对接咨询',
    status: 'online',
    unread: 0,
    initials: '周',
    messages: [
      {
        id: 'api-1',
        sender: 'user',
        author: '我',
        text: '调用 /api/products 的时候一直报 429 限流，我们每分钟才 50 个请求。',
        timestamp: '09:15'
      },
      {
        id: 'api-2',
        sender: 'contact',
        author: '小周',
        text: '我查了你的密钥，现在是最低档，限制是每分钟 30 次。要每分钟 200 次得升级套餐，需要我帮你升吗？',
        timestamp: '09:18'
      },
      {
        id: 'api-3',
        sender: 'user',
        author: '我',
        text: '麻烦帮我升一下。另外重试逻辑能识别 Retry-After 响应头吗？',
        timestamp: '09:22'
      },
      {
        id: 'api-4',
        sender: 'contact',
        author: '小周',
        text: '可以的，配置里打开 autoRetry 就会自动按 Retry-After 退避。我把示例代码发你。',
        timestamp: '09:25'
      }
    ],
    quickReplies: ['那太好了。', '能顺便发下限流说明吗？', '我们的回调地址偶尔也会超时。'],
    autoReplies: [
      '示例代码在这里：客户端配置加了 autoRetry 和 maxRetries 就够了。',
      '已经发到你邮箱了，里面也写了突发流量的处理办法。',
      '我看一下回调日志，麻烦把你用的回调地址发我。'
    ]
  },
  {
    id: 'account-access',
    name: '安全 小陈',
    title: '账号访问申请',
    status: 'offline',
    unread: 1,
    initials: '陈',
    messages: [
      {
        id: 'access-1',
        sender: 'contact',
        author: '小陈',
        text: '我们发现有一次来自陌生设备的登录尝试。是你本人操作吗？为保险起见，这个会话我先锁了。',
        timestamp: '昨天'
      },
      {
        id: 'access-2',
        sender: 'user',
        author: '我',
        text: '不是我。麻烦把这个会话注销，并给我的账号开启两步验证。',
        timestamp: '昨天'
      }
    ],
    quickReplies: ['能看一下当前所有登录会话吗？', '顺便帮我重置密码。', '那个会话有读到数据吗？'],
    autoReplies: [
      '除当前会话外的登录都已注销，两步验证也开好了，设置二维码会发到你邮箱。',
      '已经处理，重置链接马上发出，建议换一个没有用过的密码。',
      '没有读到数据，会话在调用接口前就被拦住了，账号是安全的。'
    ]
  }
];
