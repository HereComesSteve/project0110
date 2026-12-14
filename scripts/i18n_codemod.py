# -*- coding: utf-8 -*-
"""
把 JSX 文本节点中的中文文案替换为 <T>key</T>，只处理字典中存在的 key。
用法：python scripts/i18n_codemod.py [--apply]
默认 dry-run。
"""
import json, os, re, sys, collections

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'src')
DICT = os.path.join(ROOT, 'src', 'i18n', 'messages', 'zh.json')
APPLY = '--apply' in sys.argv

keys = set(json.load(open(DICT, encoding='utf-8')).keys())
CJK = re.compile(r'[\u4e00-\u9fff]')

# 收集含中文的 tsx（排除 i18n 自身与 T.tsx）
files = []
for dp, dns, fns in os.walk(SRC):
    dns[:] = [d for d in dns if d != 'i18n']
    for fn in fns:
        if fn.endswith('.tsx'):
            p = os.path.join(dp, fn)
            if CJK.search(open(p, encoding='utf-8').read()):
                files.append(p)

# > 空白 文本 空白 <  —— JSX 文本节点；文本 strip 后必须整体命中字典 key
NODE = re.compile(r'>(?P<ws1>\s*)(?P<txt>[^<>{}]*?)(?P<ws2>\s*)<')

total_hits = 0
changed_files = 0
per_key = collections.Counter()

for path in files:
    src = open(path, encoding='utf-8').read()
    if '<T>' in src and "from '@/i18n/T'" in src:
        pass  # 已处理过仍可再跑（幂等：替换后文本被 <T> 包裹，不再匹配纯文本节点）

    def repl(m):
        global total_hits
        txt = m.group('txt')
        stripped = txt.strip()
        if not stripped or not CJK.search(stripped):
            return m.group(0)
        if stripped not in keys:
            return m.group(0)
        total_hits += 1
        per_key[stripped] += 1
        ws1, ws2 = m.group('ws1'), m.group('ws2')
        # 保留两侧空白（含换行缩进）
        return f'>{ws1}<T>{stripped}</T>{ws2}<'

    out = NODE.sub(repl, src)
    if out != src:
        changed_files += 1
        if "from '@/i18n/T'" not in out:
            # 在最后一个 import 之后插入
            imports = list(re.finditer(r'^import .*?;\s*$', out, re.M))
            if imports:
                pos = imports[-1].end()
                out = out[:pos] + "\nimport { T } from '@/i18n/T';" + out[pos:]
            else:
                out = "import { T } from '@/i18n/T';\n" + out
        rel = os.path.relpath(path, ROOT)
        print(f'[JSX] {rel}')
        if APPLY:
            open(path, 'w', encoding='utf-8').write(out)

print(f'\n=== 汇总 ===')
print(f'命中文本节点: {total_hits}，涉及文件: {changed_files}')
print(f'命中 key 数: {len(per_key)}')
print('高频:', per_key.most_common(20))
if not APPLY:
    print('\n(dry-run，加 --apply 写入)')
