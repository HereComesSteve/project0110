import { toast } from 'sonner';

/** 复制文本：安全上下文用 Clipboard API，http 访问降级到 execCommand。 */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 权限被拒，走降级
    }
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();

  let ok = false;
  try {
    // oxlint-disable-next-line typescript/no-deprecated -- http 下没有 Clipboard API
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/** 复制文本，并用 toast 反馈结果。 */
export async function copyWithToast(text: string): Promise<void> {
  if (await copyText(text)) toast.success('已复制');
  else toast.error('复制失败，请手动选择文本');
}
