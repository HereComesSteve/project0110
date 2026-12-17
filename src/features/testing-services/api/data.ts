// 入驻申请：服务端 JSON 存储（server-only）
// 独立于机构档案，外部机构提交后进入待审核队列，不直接写入 institutions。

import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createInstitution } from '@/features/institutions/api/data';
import type { OnboardingPayload } from '@/features/testing-services/schemas/onboarding';

export type ApplicationStatus = '待审核' | '已通过' | '已驳回';

export type OnboardingApplication = Omit<OnboardingPayload, 'status'> & {
  id: string;
  submittedAt: string;
  status: ApplicationStatus;
  reviewedAt?: string;
  reviewNote?: string;
};

type Db = { applications: OnboardingApplication[] };

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'onboarding-applications.json');

let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function loadDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Db;
    if (!Array.isArray(parsed?.applications)) throw new Error('bad shape');
    return parsed;
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code !== 'ENOENT' &&
      !(error as Error).message?.includes('bad shape') &&
      !(error instanceof SyntaxError)
    )
      throw error;
    return { applications: [] };
  }
}

async function persist(db: Db): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, DB_FILE);
}

export function listApplications(): Promise<OnboardingApplication[]> {
  return serialize(async () => {
    const db = await loadDb();
    return db.applications.toSorted((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  });
}

export function createApplication(payload: OnboardingPayload): Promise<OnboardingApplication> {
  return serialize(async () => {
    const db = await loadDb();
    const application: OnboardingApplication = {
      id: randomBytes(8).toString('hex'),
      ...payload,
      submittedAt: new Date().toISOString(),
      status: '待审核'
    };
    db.applications.push(application);
    await persist(db);
    return application;
  });
}

export type ReviewResult =
  | { ok: true; application: OnboardingApplication }
  | { ok: false; error: string };

/** 审核申请：通过时写入正式机构档案，驳回时只记录原因。 */
export function reviewApplication(
  id: string,
  decision: '通过' | '驳回',
  reviewNote: string
): Promise<ReviewResult> {
  return serialize(async () => {
    const db = await loadDb();
    const index = db.applications.findIndex((item) => item.id === id);
    if (index === -1) return { ok: false as const, error: '申请不存在' };

    const application = db.applications[index];
    if (application.status !== '待审核') return { ok: false as const, error: '该申请已处理' };

    if (decision === '通过') {
      const result = await createInstitution({
        name: application.name,
        contact: application.contact,
        phone: application.phone,
        address: application.address,
        status: '启用',
        accreditation: application.accreditation,
        capabilities: application.capabilities
      });
      if (!result.ok) return { ok: false as const, error: result.error };
    }

    const reviewed: OnboardingApplication = {
      ...application,
      status: decision === '通过' ? '已通过' : '已驳回',
      reviewedAt: new Date().toISOString(),
      reviewNote: reviewNote.trim() || undefined
    };
    db.applications[index] = reviewed;
    await persist(db);
    return { ok: true as const, application: reviewed };
  });
}
