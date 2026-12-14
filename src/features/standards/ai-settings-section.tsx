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

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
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
  const t = useTranslations();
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
  const t = useTranslations();
  const ready = useAiConfigStore((state) => state.ready);
  const save = useAiConfigStore((state) => state.save);
  const clear = useAiConfigStore((state) => state.clear);

  const [provider, setProvider] = useState<AiProviderId>(initial?.provider ?? 'deepseek');
  const [apiKey, setApiKey] = useState(initial?.apiKey ?? '');
  const [model, setModel] = useState(initial?.model ?? AI_PROVIDERS.deepseek.defaultModel);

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

  const isShittim = variant === 'shittim';
  const disabled = !apiKey.trim() || !model.trim();

  const providerSelect = (
    <Select items={PROVIDER_ITEMS} value={provider} onValueChange={handleProviderChange}>
      <SelectTrigger id='ai-provider' className={isShittim ? 'stg-select' : 'w-full'}>
        <SelectValue placeholder='选择服务商' />
      </SelectTrigger>
      <SelectContent
        className={isShittim ? 'stg-select-content' : undefined}
        alignItemWithTrigger={false}
      >
        <SelectGroup>
          <SelectLabel>
            <T>模型服务商</T>
          </SelectLabel>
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
        <StgCard title={t('模型服务商')} description='选择用于纤维检测问答的大模型服务商' row>
          {providerSelect}
        </StgCard>
        <StgCard title={t('模型名称')} description={t('已填默认值，可改成该服务商的其他模型')}>
          {modelInput}
        </StgCard>
        <StgCard
          title='API Key'
          description={t('只存在当前标签页的 sessionStorage，关闭标签页即失效。')}
        >
          <div className='stg-ai-key-row'>
            {keyInput}
            <div className='stg-ai-key-actions'>
              {initial && (
                <button type='button' className='skin-btn-secondary' onClick={clear}>
                  <T>清除</T>
                </button>
              )}
              <button
                type='button'
                className='skin-btn-primary'
                onClick={handleSave}
                disabled={disabled}
              >
                <T>保存</T>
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
        <span className='text-sm font-medium'>
          <T>AI 问答</T>
        </span>
        <span className='text-muted-foreground text-xs'>
          用你自己的密钥调用模型；没配密钥时使用服务器默认密钥（如已配置）。
        </span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-provider'>
          <T>模型服务商</T>
        </Label>
        {providerSelect}
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-model'>
          <T>模型名称</T>
        </Label>
        {modelInput}
        <span className='text-muted-foreground text-xs'>
          <T>已填默认值，可改成该服务商的其他模型</T>
        </span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-key'>API Key</Label>
        {keyInput}
        <span className='text-muted-foreground text-xs'>
          <T>只存在当前标签页的 sessionStorage，关闭标签页即失效。</T>
        </span>
      </div>

      <div className='flex items-center justify-between gap-3'>
        <span className='text-muted-foreground text-xs'>{statusText}</span>
        <div className='flex items-center gap-2'>
          {initial && (
            <Button variant='outline' size='sm' onClick={clear}>
              清除配置
            </Button>
          )}
          <Button size='sm' onClick={handleSave} disabled={disabled}>
            <T>保存</T>
          </Button>
        </div>
      </div>
    </div>
  );
}
