import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { allRows } from '@/features/standards/standards-all';
import type { StandardRow } from '@/features/standards/types';
import { documentIdFromFilename, type DocumentEntry } from '../types';

const OCR_DIR = path.join(process.cwd(), 'storage', 'documents', 'standards', 'ocr');

/** 元数据里的 pdf_file 可能是多个版本，用竖线分隔。 */
function rowByFilename(): Map<string, StandardRow> {
  const map = new Map<string, StandardRow>();
  for (const row of allRows) {
    if (!row.pdf_file) continue;
    for (const name of row.pdf_file.split('|').map((item) => item.trim())) {
      if (name && !map.has(name)) map.set(name, row);
    }
  }
  return map;
}

/**
 * 读取 OCR 目录下的 PDF 并映射标准元数据。
 * 未在元数据里登记的 PDF 仍按文件名展示，便于后续直接放文件入库。
 */
export async function listDocuments(): Promise<DocumentEntry[]> {
  let filenames: string[];
  try {
    const entries = await fs.readdir(OCR_DIR, { withFileTypes: true });
    filenames = entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.pdf'))
      .map((entry) => entry.name);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }

  const metadata = rowByFilename();
  const documents = await Promise.all(
    filenames.map(async (filename): Promise<DocumentEntry> => {
      const stats = await fs.stat(path.join(OCR_DIR, filename));
      const row = metadata.get(filename);
      return {
        id: documentIdFromFilename(filename),
        filename,
        standardNo: row?.standard_no ?? filename.replace(/\.pdf$/i, ''),
        title: row?.standard_title ?? filename.replace(/\.pdf$/i, ''),
        year: row?.standard_year ?? '',
        status: row?.status ?? '',
        size: stats.size
      };
    })
  );

  return documents.toSorted(
    (a, b) =>
      a.standardNo.localeCompare(b.standardNo, 'zh', { numeric: true }) ||
      a.filename.localeCompare(b.filename, 'zh', { numeric: true })
  );
}

/** 只按 id 匹配已扫描出的文件，绝不接受客户端传入路径。 */
export async function getDocumentFile(
  id: string
): Promise<{ document: DocumentEntry; absolutePath: string } | null> {
  const documents = await listDocuments();
  const document = documents.find((item) => item.id === id);
  if (!document) return null;
  return { document, absolutePath: path.join(OCR_DIR, document.filename) };
}
