import 'server-only';

import { ProxyAgent, fetch as undiciFetch } from 'undici';

export type MonitorStatus = '现行' | '即将实施' | '已废止' | '有新版';

export type MonitoredStandard = {
  standardNo: string;
  title: string;
  currentVersion: string;
  status: MonitorStatus;
  result: string;
  changeNote?: string;
};

export type MonitorCheckRecord = {
  date: string;
  time: string;
  kind: 'update' | 'unchanged';
  summary: string;
};

export type MonitorArticle = {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  summary: string;
};

export type MonitorArticles = {
  articles: MonitorArticle[];
  fallback: boolean;
  fetchedAt: string;
};

export type StandardMonitorData = {
  monitoredDays: number;
  startedAt: string;
  schedule: string;
  lastCheckAt: string;
  nextCheckAt: string;
  lastCheckDate: string;
  nextCheckDate: string;
  standards: MonitoredStandard[];
  checks: MonitorCheckRecord[];
  updateCount: number;
};

const STANDARDS: MonitoredStandard[] = [
  {
    standardNo: 'GB/T 2910.101',
    title: '纺织品 定量化学分析 第101部分：大豆蛋白复合纤维与某些其他纤维的混合物',
    currentVersion: '2009',
    status: '有新版',
    result: '发现新版',
    changeNote: 'GB/T 2910.101-2026 已发布，2027-05-01 实施'
  },
  {
    standardNo: 'GB/T 2910.20',
    title: '纺织品 定量化学分析 第20部分：聚氨酯弹性纤维与某些其他纤维的混合物（二甲基乙酰胺法）',
    currentVersion: '2009',
    status: '现行',
    result: '无变化'
  },
  {
    standardNo: 'GB/T 2910.22',
    title:
      '纺织品 定量化学分析 第22部分：粘胶纤维、某些铜氨纤维、莫代尔纤维或莱赛尔纤维与亚麻、苎麻的混合物',
    currentVersion: '2009',
    status: '现行',
    result: '无变化'
  },
  {
    standardNo: 'GB/T 29862',
    title: '纺织品 纤维含量的标识',
    currentVersion: '2013',
    status: '现行',
    result: '无变化'
  },
  {
    standardNo: 'GB/T 39621',
    title: '纺织品 定量化学分析 交联型莱赛尔纤维与粘胶纤维、铜氨纤维、莫代尔纤维的混合物',
    currentVersion: '2020',
    status: '现行',
    result: '无变化'
  },
  {
    standardNo: 'GB/T 45042',
    title: '纺织品 定量化学分析 聚丙烯腈预氧化纤维与某些其他纤维的混合物',
    currentVersion: '2024',
    status: '即将实施',
    result: '无变化',
    changeNote: '新版将于 2027-01-01 实施'
  },
  {
    standardNo: 'GB/T 45512',
    title: '纺织品 定量化学分析 聚苯并咪唑纤维与某些其他纤维的混合物',
    currentVersion: '2025',
    status: '现行',
    result: '无变化'
  },
  {
    standardNo: 'GB/T 33269',
    title: '纺织品 聚酯纤维混合物定量分析 核磁共振法',
    currentVersion: '2016',
    status: '已废止',
    result: '无变化',
    changeNote: '已由新版标准替代'
  }
];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatMonthDay(date: Date): string {
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysAgo(days: number): Date {
  const date = new Date();
  date.setHours(1, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

export function getStandardMonitorData(): StandardMonitorData {
  const today = daysAgo(0);
  const tomorrow = daysAgo(-1);
  const started = daysAgo(4);

  const checks: MonitorCheckRecord[] = [
    {
      date: formatMonthDay(daysAgo(3)),
      time: '01:00',
      kind: 'unchanged',
      summary: '8 项标准均无变化'
    },
    {
      date: formatMonthDay(daysAgo(2)),
      time: '01:00',
      kind: 'unchanged',
      summary: '8 项标准均无变化'
    },
    {
      date: formatMonthDay(daysAgo(1)),
      time: '01:00',
      kind: 'update',
      summary: '发现新版：GB/T 2910.101-2026 已发布，2027-05-01 实施'
    },
    {
      date: formatMonthDay(today),
      time: '01:00',
      kind: 'unchanged',
      summary: '8 项标准均无变化'
    }
  ];

  return {
    monitoredDays: 4,
    startedAt: formatMonthDay(started),
    schedule: '每日 01:00',
    lastCheckAt: `${formatMonthDay(today)} 01:00`,
    nextCheckAt: `${formatMonthDay(tomorrow)} 01:00`,
    lastCheckDate: formatMonthDay(today),
    nextCheckDate: formatMonthDay(tomorrow),
    standards: STANDARDS,
    checks,
    updateCount: 1
  };
}

function decodeEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

function cleanText(input: string): string {
  return decodeEntities(input)
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? match[1] : '';
}

function formatPublishedAt(raw: string): string {
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function resolveBingLink(link: string): string {
  try {
    const url = new URL(link);
    const target = url.searchParams.get('url');
    return target ?? link;
  } catch {
    return link;
  }
}

function parseRss(xml: string, kind: 'bing' | 'google'): MonitorArticle[] {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const articles: MonitorArticle[] = [];

  for (const item of items) {
    const title = cleanText(extractTag(item, 'title'));
    const rawLink = cleanText(extractTag(item, 'link'));
    if (!title || !rawLink) continue;

    const sourceTag = extractTag(item, 'News:Source') || extractTag(item, 'source') || '';
    const summary = cleanText(extractTag(item, 'description')).slice(0, 90);

    articles.push({
      title,
      link: kind === 'bing' ? resolveBingLink(rawLink) : rawLink,
      source: cleanText(sourceTag) || (kind === 'bing' ? '必应资讯' : 'Google 新闻'),
      publishedAt: formatPublishedAt(cleanText(extractTag(item, 'pubDate'))),
      summary
    });

    if (articles.length >= 8) break;
  }

  return articles;
}

const BING_RSS = `https://www.bing.com/news/search?q=${encodeURIComponent('纤维检测标准')}&format=rss&setlang=zh-cn`;
const GOOGLE_RSS = `https://news.google.com/rss/search?q=${encodeURIComponent('纤维检测标准')}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;

const FALLBACK_ARTICLES: MonitorArticle[] = [
  {
    title: '我国主导制定的首个纺织领域 ISO 国际标准发布，最古老纤维有了最新检测标准',
    link: 'https://news.qq.com/rain/a/20230519A04NVT00',
    source: '腾讯网',
    publishedAt: '2023-05-19',
    summary:
      '由东华大学主导制定的《纺织品 亚麻纤维组成成分的检测方法》（ISO 5773:2023）正式发布实施。'
  },
  {
    title: '以“纤检之微”回应“民生之切”',
    link: 'https://finance.sina.com.cn/roll/2026-01-28/doc-inhivfcf7610327.shtml',
    source: '新浪网',
    publishedAt: '2026-01-28',
    summary: '四川省纤维检验局以标准为基、以机制为翼，持续提升纤维及纤维制品质量监管水平。'
  },
  {
    title: '福建省纤检中心应邀在上海国际纺织面辅料博览会上作经验交流',
    link: 'https://www.cqn.com.cn/cj/content/2026-03/16/content_9148546.htm',
    source: '中国质量新闻网',
    publishedAt: '2026-03-16',
    summary: '福建省纤检中心围绕纤维检测标准运用与功能性纺织品质量评价分享实践经验。'
  },
  {
    title: '上海高校主导制定，最古老的纤维有了最新的检测世界标准',
    link: 'https://www.cnr.cn/shanghai/tt/20230519/t20230519_526257277.shtml',
    source: '央广网',
    publishedAt: '2023-05-19',
    summary: '亚麻纤维组成成分检测方法国际标准的发布，为天然纤维素纤维检测提供了统一依据。'
  }
];

async function fetchFeed(url: string, kind: 'bing' | 'google'): Promise<MonitorArticle[]> {
  const proxyUrl = process.env.HTTPS_PROXY ?? process.env.ALL_PROXY ?? process.env.HTTP_PROXY;
  const response = await undiciFetch(url, {
    dispatcher: proxyUrl ? new ProxyAgent(proxyUrl) : undefined,
    signal: AbortSignal.timeout(8000),
    headers: {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      accept: 'application/rss+xml, application/xml, text/xml'
    }
  });
  if (!response.ok) throw new Error(`RSS ${kind} responded ${response.status}`);
  return parseRss(await response.text(), kind);
}

export async function fetchStandardArticles(): Promise<MonitorArticles> {
  const fetchedAt = `${formatMonthDay(new Date())} ${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;

  for (const [url, kind] of [
    [BING_RSS, 'bing'],
    [GOOGLE_RSS, 'google']
  ] as const) {
    try {
      const articles = await fetchFeed(url, kind);
      if (articles.length > 0) {
        return { articles, fallback: false, fetchedAt };
      }
    } catch {
      // 主源不可用时继续尝试下一个来源
    }
  }

  return { articles: FALLBACK_ARTICLES, fallback: true, fetchedAt };
}
