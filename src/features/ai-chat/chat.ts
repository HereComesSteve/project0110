import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';

type Tools = {
  getRevenue: {
    input: { period: string };
    output: {
      period: string;
      revenue: number;
      changePct: number;
      topDriver: string;
    };
  };
};

/** The message shape for this demo (typed tools, no data parts). */
export type DemoUIMessage = UIMessage<unknown, Record<string, never>, Tools>;

/**
 * A scripted AI conversation. It streams through the real `useChat` lifecycle
 * via `transport()` — no model, API route, network request, or API key. The
 * script shows off reasoning, a tool call, and streamed text across two turns.
 */
export const demoChat = createChat<DemoUIMessage>()
  .user('上个月营收怎么样？接下来我该抓哪一块？')
  .sleep(500)
  .assistant(({ writer }) => {
    writer.reasoning(
      '用户问了两件事：上月营收走势，以及下一步建议。先从指标工具取数，再根据数据给建议。'
    );
    writer
      .tool('getRevenue', {
        title: '正在获取营收指标',
        input: { period: 'last-month' }
      })
      .sleep(900)
      .output({
        period: 'last-month',
        revenue: 1250,
        changePct: 12.5,
        topDriver: '回访客户'
      });
    writer.text(
      '上个月营收 ¥1,250，环比增长 12.5%，上升趋势明确。'
    );
    writer.text('增长主要来自回访客户。');
  })
  .user('不错。那接下来重点放哪里？')
  .sleep(500)
  .assistant(({ writer }) => {
    writer.reasoning(
      '营收健康、靠留存拉动，短板在获客。给出一个具体、成本低的动作建议。'
    );
    writer.text(
      '既然增长主要靠回访客户，建议把重心转向新客获取——本期新客下滑约 20%。做一个老带新激励，或一次小范围定向投放，就能把漏斗补回来，投入也不大。'
    );
  });

/** Empty initial transcript — the demo streams as the user presses Send. */
export const initialMessages = demoChat.get(0);

/** Local transport that streams the scripted responses through `useChat`. */
export const chatTransport = demoChat.transport({ delayMs: 30 });
