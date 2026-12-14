# -*- coding: utf-8 -*-
"""把页面的静态 metadata.title 转为三语 generateMetadata。"""
import os, re, sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
APP = os.path.join(ROOT, 'src', 'app')
APPLY = '--apply' in sys.argv

PAT = re.compile(
    r"export const metadata = \{\s*\n?\s*title: '([^']*[\u4e00-\u9fff][^']*)'\s*,?\s*\n?\};",
    re.M
)
IMPORTS = [
    "import { cookies } from 'next/headers';",
    "import type { Metadata } from 'next';",
    "import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';",
    "import messagesZh from '@/i18n/messages/zh.json';",
    "import messagesEn from '@/i18n/messages/en.json';",
    "import messagesJa from '@/i18n/messages/ja.json';"
]

changed = []
for dp, dns, fns in os.walk(APP):
    dns[:] = [d for d in dns if d != 'i18n']
    for fn in fns:
        if not fn.endswith('.tsx') or fn == 'layout.tsx': continue
        p = os.path.join(dp, fn)
        src = open(p, encoding='utf-8').read()
        m = PAT.search(src)
        if not m: continue
        title_key = m.group(1)
        helper = """const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '%s';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}""" % title_key
        new = src[:m.start()] + helper + src[m.end():]
        # 合并 import 到顶部
        lines = new.split('\n')
        imp_idx = 0
        for i, ln in enumerate(lines):
            if ln.startswith('import '): imp_idx = i + 1
        existing = '\n'.join(lines)
        to_add = [x for x in IMPORTS if x not in existing]
        # 去重：若已有 cookies/Metadata import 则跳过同名
        final_to_add = []
        for x in to_add:
            name = re.search(r"import (?:type )?\{?\s*(\w+)", x).group(1)
            # 检查现有是否已导入同名
            if re.search(r"import (?:type )?\{[^}]*\b" + re.escape(name) + r"\b[^}]*\}|\b" + re.escape(name) + r"\b\s*from", existing):
                continue
            final_to_add.append(x)
        if final_to_add:
            lines[imp_idx:imp_idx] = final_to_add
            new = '\n'.join(lines)
        changed.append((p, os.path.relpath(p, ROOT)))
        if APPLY:
            open(p, 'w', encoding='utf-8').write(new)

for p, rel in changed:
    print(rel)
print(f'changed={len(changed)}')
if not APPLY: print('(dry-run)')
