/** 只接受站内绝对路径：`//evil.com`、`/\evil.com` 会被浏览器当成外站地址。 */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\'))
    return fallback;
  return next;
}
