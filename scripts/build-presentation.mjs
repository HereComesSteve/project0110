#!/usr/bin/env node
// 生成单文件演示：把 docs/presentation/template.html 中的 {{IMG:name}} 替换为内联 WebP。
// 用法: node scripts/build-presentation.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'docs/presentation/assets');
const IMG = path.join(RAW, 'img');
const TEMPLATE = path.join(ROOT, 'docs/presentation/template.html');
const OUTPUT = path.join(ROOT, '主题设计演示.html');

const BIG = new Set(['claude', 'discord', 'claude-dark', 'discord-dark']);
const NAMES = [
  'shittim', 'claude', 'discord', 'supabase', 'vercel', 'mono', 'notebook',
  'light-green', 'zen', 'astro-vista', 'whatsapp', 'claude-dark', 'discord-dark',
  'overview', 'users', 'accounts', 'ai-query'
];

// 局部图：从整页截图裁出，避免额外截图步骤
const CROPS = {
  steps: { from: 'discord', left: 584, top: 294, width: 1292, height: 214 },
  answer: { from: 'ai-query', left: 660, top: 266, width: 830, height: 394 }
};

fs.mkdirSync(IMG, { recursive: true });

const urls = new Map();

for (const name of NAMES) {
  const src = path.join(RAW, `raw-${name}.png`);
  const out = path.join(IMG, `${name}.webp`);
  if (!fs.existsSync(src)) throw new Error(`缺少截图: ${src}`);
  const width = BIG.has(name) ? 1600 : 1280;
  await sharp(src).resize({ width }).webp({ quality: 82 }).toFile(out);
  urls.set(name, `data:image/webp;base64,${fs.readFileSync(out).toString('base64')}`);
  console.log(`转换 ${name}.webp ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}

for (const [name, crop] of Object.entries(CROPS)) {
  const src = path.join(RAW, `raw-${crop.from}.png`);
  if (!fs.existsSync(src)) throw new Error(`缺少裁剪源: ${src}`);
  const out = path.join(IMG, `${name}.webp`);
  await sharp(src)
    .extract({ left: crop.left, top: crop.top, width: crop.width, height: crop.height })
    .webp({ quality: 88 })
    .toFile(out);
  urls.set(name, `data:image/webp;base64,${fs.readFileSync(out).toString('base64')}`);
  console.log(`裁剪 ${name}.webp ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}

const used = new Set();
const html = fs.readFileSync(TEMPLATE, 'utf8').replace(/\{\{IMG:([a-z-]+)\}\}/g, (_, name) => {
  const url = urls.get(name);
  if (!url) throw new Error(`模板引用了不存在的图片: ${name}`);
  used.add(name);
  return url;
});

const missing = NAMES.filter((n) => !used.has(n));
if (missing.length) console.warn(`提示：未在模板中用到 ${missing.join(', ')}`);

fs.writeFileSync(OUTPUT, html);
console.log(`\n输出 ${path.basename(OUTPUT)}  ${(fs.statSync(OUTPUT).size / 1024 / 1024).toFixed(2)} MB`);
