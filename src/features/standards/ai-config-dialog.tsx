'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

export type AiConfig = {
  provider: 'deepseek' | 'openai' | 'qwen' | 'kimi';
  apiKey: string;
  model: string;
};

const PROVIDERS = [
  { value: 'deepseek', label: 'DeepSeek', defaultModel: 'deepseek-v4-flash' },
  { value: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o-mini' },
  { value: 'qwen', label: '通义千问', defaultModel: 'qwen-plus' },
  { value: 'kimi', label: 'Kimi', defaultModel: 'moonshot-v1-8k' }
] as const;

export default function AiConfigDialog({
  open,
  onOpenChange,
  config,
  onSave
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: AiConfig | null;
  onSave: (config: AiConfig) => void;
}) {
  const initial = config ?? { provider: 'deepseek' as const, apiKey: '', model: '' };
  const [provider, setProvider] = useState<AiConfig['provider']>(initial.provider);
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [model, setModel] = useState(initial.model || PROVIDERS[0].defaultModel);

  function handleProviderChange(value: string | null) {
    if (!value) return;
    const next = PROVIDERS.find((item) => item.value === value);
    if (!next) return;
    setProvider(next.value);
    // 用户改过模型名就保留，没改过就跟着服务商换默认值。
    if (!model || PROVIDERS.some((item) => item.defaultModel === model)) {
      setModel(next.defaultModel);
    }
  }

  function handleSave() {
    if (!apiKey.trim() || !model.trim()) return;
    onSave({ provider, apiKey: apiKey.trim(), model: model.trim() });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>配置 AI 问答</DialogTitle>
          <DialogDescription>
            用你自己的密钥调用模型，密钥只保存在当前页面内存中，刷新即失效。
          </DialogDescription>
        </DialogHeader>

        <div className='flex flex-col gap-4 py-2'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='ai-provider'>模型服务商</Label>
            <Select value={provider} onValueChange={handleProviderChange}>
              <SelectTrigger id='ai-provider' className='w-full'>
                <SelectValue placeholder='选择服务商' />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  <SelectLabel>模型服务商</SelectLabel>
                  {PROVIDERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className='flex flex-col gap-2'>
            <Label htmlFor='ai-model'>模型名称</Label>
            <Input
              id='ai-model'
              value={model}
              onChange={(event) => setModel(event.target.value)}
              placeholder='例如 deepseek-v4-flash'
              autoComplete='off'
            />
            <span className='text-muted-foreground text-xs'>
              已填默认值，可改成该服务商的其他模型
            </span>
          </div>

          <div className='flex flex-col gap-2'>
            <Label htmlFor='ai-key'>API Key</Label>
            <Input
              id='ai-key'
              type='password'
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder='粘贴你的密钥'
              autoComplete='off'
            />
            <span className='text-muted-foreground text-xs'>不会写入服务器或浏览器缓存</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={!apiKey.trim() || !model.trim()}>
            保存并开始问答
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
