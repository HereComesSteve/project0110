'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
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
import { StgCard } from '@/components/layout/settings-shittim-parts';
import { useAiConfigStore } from './ai-config-store';
import { AI_PROVIDERS, type AiConfig, type AiProviderId } from './ai-providers';

const PROVIDER_ITEMS = Object.entries(AI_PROVIDERS).map(([value, provider]) => ({
  value,
  label: provider.label
}));

const DEFAULT_MODELS: string[] = Object.values(AI_PROVIDERS).map(
  (provider) => provider.defaultModel
);

export type AiSettingsVariant = 'default' | 'shittim';

export default function AiSettingsSection({
  variant = 'default'
}: {
  variant?: AiSettingsVariant;
}) {
  const config = useAiConfigStore((state) => state.config);
  const hydrate = useAiConfigStore((state) => state.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // 配置变化（保存或清除）时用 key 重挂载，草稿状态直接从 initial 初始化。
  const version = config ? `${config.provider}|${config.model}|${config.apiKey}` : 'empty';

  return <AiSettingsForm key={version} initial={config} variant={variant} />;
}

function AiSettingsForm({
  initial,
  variant
}: {
  initial: AiConfig | null;
  variant: AiSettingsVariant;
}) {
  const ready = useAiConfigStore((state) => state.ready);
  const save = useAiConfigStore((state) => state.save);
  const clear = useAiConfigStore((state) => state.clear);

  const [provider, setProvider] = useState<AiProviderId>(initial?.provider ?? 'deepseek');
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? '');
  const [model, setModel] = useState(initial?.model ?? AI_PROVIDERS.deepseek.defaultModel);

  const isShittim = variant === 'shittim';

  function handleProviderChange(value: string | null) {
    if (!value || !(value in AI_PROVIDERS)) return;
    const next = value as AiProviderId;
    setProvider(next);
    // 用户改过模型名就保留，没改过就跟着服务商换默认值。
    if (!model || DEFAULT_MODELS.includes(model)) {
      setModel(AI_PROVIDERS[next].defaultModel);
    }
  }

  function handleSave() {
    if (!apiKey.trim() || !model.trim()) return;
    save({ provider, apiKey: apiKey.trim(), model: model.trim() });
  }

  const statusText = !ready
    ? '正在读取配置…'
    : initial
      ? `已保存 · ${AI_PROVIDERS[initial.provider].label} / ${initial.model}`
      : '当前未保存密钥';

  const providerSelect = (
    <Select items={PROVIDER_ITEMS} value={provider} onValueChange={handleProviderChange}>
      <SelectTrigger
        id='ai-provider'
        className={isShittim ? 'stg-select' : 'w-full'}
        aria-label='模型服务商'
      >
        <SelectValue placeholder='选择服务商' />
      </SelectTrigger>
      <SelectContent
        className={isShittim ? 'stg-select-content' : undefined}
        alignItemWithTrigger={false}
      >
        <SelectGroup>
          <SelectLabel>模型服务商</SelectLabel>
          {PROVIDER_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );

  const modelInput = (
    <Input
      id='ai-model'
      className={isShittim ? 'stg-input' : undefined}
      value={model}
      onChange={(event) => setModel(event.target.value)}
      placeholder='例如 deepseek-v4-flash'
      autoComplete='off'
    />
  );

  const keyInput = (
    <Input
      id='ai-key'
      className={isShittim ? 'stg-input' : undefined}
      type='password'
      value={apiKey}
      onChange={(event) => setApiKey(event.target.value)}
      placeholder='粘贴你的密钥'
      autoComplete='off'
    />
  );

  if (isShittim) {
    return (
      <div>
        <StgCard title='模型服务商' description='选择用于纤维检测问答的大模型服务商' row>
          {providerSelect}
        </StgCard>
        <StgCard title='模型名称' description='已填默认值，可改成该服务商的其他模型'>
          {modelInput}
        </StgCard>
        <StgCard
          title='API Key'
          description='只存在当前标签页的 sessionStorage，关闭标签页即失效。'
        >
          <div className='stg-ai-key-row'>
            {keyInput}
            <div className='stg-ai-key-actions'>
              {initial && (
                <button type='button' className='skin-btn-secondary' onClick={clear}>
                  清除
                </button>
              )}
              <button
                type='button'
                className='skin-btn-primary'
                onClick={handleSave}
                disabled={!apiKey.trim() || !model.trim()}
              >
                保存
              </button>
            </div>
          </div>
          <span className='stg-ai-status stg-ai-status-inline'>{statusText}</span>
        </StgCard>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <span className='text-sm font-medium'>AI 问答</span>
        <span className='text-muted-foreground text-xs'>
          用你自己的密钥调用模型；没配密钥时使用服务器默认密钥（如已配置）。
        </span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-provider'>模型服务商</Label>
        {providerSelect}
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-model'>模型名称</Label>
        {modelInput}
        <span className='text-muted-foreground text-xs'>已填默认值，可改成该服务商的其他模型</span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-key'>API Key</Label>
        <div className='flex items-center gap-2'>
          <div className='min-w-0 flex-1'>{keyInput}</div>
          <div className='flex flex-none items-center gap-2'>
            {initial && (
              <Button variant='outline' size='sm' onClick={clear}>
                清除
              </Button>
            )}
            <Button size='sm' onClick={handleSave} disabled={!apiKey.trim() || !model.trim()}>
              保存
            </Button>
          </div>
        </div>
        <span className='text-muted-foreground text-xs'>
          只存在当前标签页的 sessionStorage，关闭标签页即失效。
        </span>
        <span className='text-muted-foreground text-xs'>{statusText}</span>
      </div>
    </div>
  );
}
