import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { NextResponse, type NextRequest } from 'next/server';
import { getDocumentFile } from '@/features/documents/api/data';
import { getSession } from '@/lib/auth/session';
import { getAllowedRoutes } from '@/lib/auth/access';
import { isRouteAllowed } from '@/lib/auth/constants';

type Params = { params: Promise<{ docId: string }> };

type ByteRange = { start: number; end: number };

function parseRange(header: string, size: number): ByteRange | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return null;

  if (!rawStart) {
    const suffix = Number(rawEnd);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(rawStart);
  if (!Number.isSafeInteger(start) || start < 0 || start >= size) return null;
  if (!rawEnd) return { start, end: size - 1 };

  const end = Number(rawEnd);
  if (!Number.isSafeInteger(end) || end < start) return null;
  return { start, end: Math.min(end, size - 1) };
}

function unauthorized() {
  return NextResponse.json({ error: '未登录' }, { status: 401 });
}

function forbidden() {
  return NextResponse.json({ error: '无权访问文档管理' }, { status: 403 });
}

async function handle(request: NextRequest, { params }: Params, headOnly: boolean) {
  const session = await getSession();
  if (!session) return unauthorized();

  const allowed = await getAllowedRoutes(session.role);
  if (!isRouteAllowed('/dashboard/documents', allowed)) return forbidden();

  const { docId } = await params;
  const found = await getDocumentFile(docId);
  if (!found) return NextResponse.json({ error: '文档不存在' }, { status: 404 });

  const { document, absolutePath } = found;
  const size = document.size;
  const rangeHeader = request.headers.get('range');
  const range = rangeHeader ? parseRange(rangeHeader, size) : null;

  if (rangeHeader && !range) {
    return new Response(null, {
      status: 416,
      headers: {
        'Content-Range': `bytes */${size}`,
        'Accept-Ranges': 'bytes'
      }
    });
  }

  const start = range?.start ?? 0;
  const end = range?.end ?? size - 1;
  const download = new URL(request.url).searchParams.get('download') === '1';
  const disposition = `${download ? 'attachment' : 'inline'}; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(document.filename)}`;

  const headers = new Headers({
    'Content-Type': 'application/pdf',
    'Content-Length': String(end - start + 1),
    'Content-Disposition': disposition,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=0, must-revalidate',
    'X-Content-Type-Options': 'nosniff'
  });
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);

  if (headOnly) {
    return new Response(null, { status: range ? 206 : 200, headers });
  }

  const stream = Readable.toWeb(
    createReadStream(absolutePath, { start, end })
  ) as unknown as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range ? 206 : 200, headers });
}

export async function GET(request: NextRequest, { params }: Params) {
  return handle(request, { params }, false);
}

export async function HEAD(request: NextRequest, { params }: Params) {
  return handle(request, { params }, true);
}
