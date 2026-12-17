'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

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
import { StgCard, StgYesNo } from '@/components/layout/settings-shittim-parts';
import { useAuth } from '@/components/layout/auth-provider';
import { hasPermission } from '@/lib/auth/constants';
import { aiConfigMutations, aiConfigQueries } from './api/queries';
import type { AiConfigStatus } from './api/types';
import { AI_PROVIDERS, type AiProviderId } from './ai-providers';
import { useVoiceConfigStore, type VoiceConfig } from './voice-config-store';
import { VOICE_STYLE_META, type VoiceStyle } from './character/voice-styles';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';

const PROVIDER_ITEMS = Object.entries(AI_PROVIDERS).map(([value, provider]) => ({
  value,
  label: provider.label
}));

const VOICE_STYLE_ITEMS = (Object.keys(VOICE_STYLE_META) as VoiceStyle[]).map((value) => ({
  value,
  label: VOICE_STYLE_META[value].label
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
  const user = useAuth();
  const isSuperadmin = hasPermission(user?.role, 'manageUsers');

  return (
    <div className='flex flex-col gap-6'>
      {isSuperadmin ? (
        <SuperadminAiSettings variant={variant} />
      ) : (
        <AiConfigNotice variant={variant} />
      )}
      {variant === 'shittim' ? <VoiceSettings /> : <GeneralVoiceSettings />}
    </div>
  );
}

/** 非超管看不到模型配置区，只提示由超级管理员统一配置。 */
function AiConfigNotice({ variant }: { variant: AiSettingsVariant }) {
  const t = useTranslations();
  if (variant === 'shittim') {
    return (
      <StgCard
        title={t('AI 问答')}
        description={t('模型由超级管理员统一配置，所有用户自动使用。')}
      />
    );
  }
  return (
    <div className='flex flex-col gap-1'>
      <span className='text-sm font-medium'>
        <T>AI 问答</T>
      </span>
      <span className='text-muted-foreground text-xs'>
        <T>模型由超级管理员统一配置，所有用户自动使用。</T>
      </span>
    </div>
  );
}

function SuperadminAiSettings({ variant }: { variant: AiSettingsVariant }) {
  const query = useQuery(aiConfigQueries.status());

  if (query.isPending) {
    return (
      <p className='text-muted-foreground text-xs'>
        <T>正在读取配置…</T>
      </p>
    );
  }
  if (query.isError) {
    return (
      <p className='text-destructive text-xs'>
        <T>读取配置失败</T>：{query.error.message}
      </p>
    );
  }

  const status = query.data;
  const version = [
    status.provider ?? '',
    status.model,
    status.apiKeyHint ?? '',
    status.fishKeyHint ?? '',
    status.voiceKeyConfigured
  ].join('|');

  return <AiSettingsForm key={version} initial={status} variant={variant} />;
}

function AiSettingsForm({
  initial,
  variant
}: {
  initial: AiConfigStatus;
  variant: AiSettingsVariant;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const initialProvider = initial.provider ?? 'deepseek';

  const [provider, setProvider] = useState<AiProviderId>(initialProvider);
  const [model, setModel] = useState(initial.model || AI_PROVIDERS[initialProvider].defaultModel);
  const [apiKey, setApiKey] = useState('');
  const [fishKey, setFishKey] = useState('');

  const saveMutation = useMutation({
    ...aiConfigMutations.save(),
    onSuccess: (status) => {
      toast.success('统一配置已保存');
      setApiKey('');
      setFishKey('');
      queryClient.setQueryData(aiConfigQueries.status().queryKey, status);
      queryClient.invalidateQueries({ queryKey: aiConfigQueries.all() });
    },
    onError: (error) => toast.error(error.message)
  });

  const clearMutation = useMutation({
    ...aiConfigMutations.clear(),
    onSuccess: (status) => {
      toast.success('统一配置已清除');
      queryClient.setQueryData(aiConfigQueries.status().queryKey, status);
      queryClient.invalidateQueries({ queryKey: aiConfigQueries.all() });
    },
    onError: (error) => toast.error(error.message)
  });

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
    const trimmedModel = model.trim();
    if (!trimmedModel) return;
    if (!apiKey.trim() && !initial.apiKeyHint) return;
    saveMutation.mutate({
      provider,
      model: trimmedModel,
      apiKey: apiKey.trim(),
      fishKey: fishKey.trim()
    });
  }

  function handleClear() {
    clearMutation.mutate();
  }

  const hasStoredConfig =
    initial.configured ||
    initial.voiceKeyConfigured ||
    !!initial.apiKeyHint ||
    !!initial.fishKeyHint;
  const disabled =
    !model.trim() || (!apiKey.trim() && !initial.apiKeyHint) || saveMutation.isPending;
  const statusText = initial.configured
    ? `已配置 · ${initial.provider ? AI_PROVIDERS[initial.provider].label : ''} / ${initial.model}`
    : '尚未配置模型';

  const isShittim = variant === 'shittim';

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
      placeholder={
        initial.apiKeyHint ? `已保存 ${initial.apiKeyHint}，留空保持不变` : '粘贴 API Key'
      }
      autoComplete='off'
    />
  );

  const fishKeyInput = (
    <Input
      id='ai-fish-key'
      className={isShittim ? 'stg-input' : undefined}
      type='password'
      value={fishKey}
      onChange={(event) => setFishKey(event.target.value)}
      placeholder={
        initial.fishKeyHint ? `已保存 ${initial.fishKeyHint}，留空保持不变` : '粘贴 Fish Audio 密钥'
      }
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
          description={t('由超级管理员统一配置，所有用户自动使用；密钥只保存在服务端。')}
        >
          {keyInput}
        </StgCard>
        <StgCard
          title={t('Fish Audio 密钥')}
          description={t('用于云端语音兜底；留空时只使用本地语音服务。')}
        >
          {fishKeyInput}
        </StgCard>
        <div className='stg-ai-key-row'>
          <span className='stg-ai-status stg-ai-status-inline'>{statusText}</span>
          <div className='stg-ai-key-actions'>
            {hasStoredConfig && (
              <button
                type='button'
                className='skin-btn-secondary'
                onClick={handleClear}
                disabled={clearMutation.isPending}
              >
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
          <T>模型配置由超级管理员统一设置，管理员和游客自动使用，密钥只保存在服务端。</T>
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
          <T>已保存时留空表示保持不变；密钥只保存在服务端，不会下发浏览器。</T>
        </span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='ai-fish-key'>
          <T>Fish Audio 密钥</T>
        </Label>
        {fishKeyInput}
        <span className='text-muted-foreground text-xs'>
          <T>用于云端语音兜底；留空时只使用本地语音服务。</T>
        </span>
      </div>

      <div className='flex items-center justify-between gap-3'>
        <span className='text-muted-foreground text-xs'>{statusText}</span>
        <div className='flex items-center gap-2'>
          {hasStoredConfig && (
            <Button
              variant='outline'
              size='sm'
              onClick={handleClear}
              disabled={clearMutation.isPending}
            >
              <T>清除配置</T>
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

function VoiceSettings() {
  const stored = useVoiceConfigStore((state) => state.config);
  const ready = useVoiceConfigStore((state) => state.ready);
  const hydrate = useVoiceConfigStore((state) => state.hydrate);
  const save = useVoiceConfigStore((state) => state.save);
  const [draft, setDraft] = useState<VoiceConfig>(stored);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // 读取到存储配置后在 render 期同步草稿，避免 effect 里 setState 造成级联渲染
  const [syncedFrom, setSyncedFrom] = useState<VoiceConfig>(stored);
  if (ready && stored !== syncedFrom) {
    setSyncedFrom(stored);
    setDraft(stored);
  }

  function update(patch: Partial<VoiceConfig>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  return (
    <div>
      <StgCard
        title='角色陪伴'
        description='在 AI 问答页显示天童爱丽丝，用她的口吻提炼结论，不朗读回答原文'
      >
        <div className='flex flex-col gap-3'>
          <div className='flex items-center justify-between gap-4'>
            <span className='text-sm'>启用角色陪伴</span>
            <StgYesNo
              label='启用角色陪伴'
              value={draft.enabled}
              onChange={(value) => update({ enabled: value })}
            />
          </div>
          <div className='flex items-center justify-between gap-4'>
            <span className='text-sm'>回答后自动说话</span>
            <StgYesNo
              label='回答后自动说话'
              value={draft.autoSpeak}
              onChange={(value) => update({ autoSpeak: value })}
            />
          </div>
        </div>
      </StgCard>

      <StgCard
        title='爱丽丝语音服务'
        description='本地 RVC 服务地址；连不上时改用云端爱丽丝模型（由超级管理员配置密钥后生效）'
      >
        <div className='flex flex-col gap-2'>
          <input
            className='stg-input'
            value={draft.baseUrl}
            onChange={(event) => update({ baseUrl: event.target.value })}
            placeholder='http://127.0.0.1:9881'
            autoComplete='off'
          />
        </div>
      </StgCard>

      <div className='flex justify-end'>
        <button type='button' className='skin-btn-primary' onClick={() => save(draft)}>
          保存语音设置
        </button>
      </div>
    </div>
  );
}

/** 通用主题的语音提示设置：Siri 风格光球 + edge-tts 原声 */
function GeneralVoiceSettings() {
  const stored = useVoiceConfigStore((state) => state.config);
  const ready = useVoiceConfigStore((state) => state.ready);
  const hydrate = useVoiceConfigStore((state) => state.hydrate);
  const save = useVoiceConfigStore((state) => state.save);
  const [draft, setDraft] = useState<VoiceConfig>(stored);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const [syncedFrom, setSyncedFrom] = useState<VoiceConfig>(stored);
  if (ready && stored !== syncedFrom) {
    setSyncedFrom(stored);
    setDraft(stored);
  }

  function update(patch: Partial<VoiceConfig>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  function handleStyleChange(value: string | null) {
    if (value !== 'assistant' && value !== 'senior') return;
    update({ style: value });
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <span className='text-sm font-medium'>语音提示</span>
        <span className='text-muted-foreground text-xs'>
          在 AI 问答页显示一个语音球，用一句话播报回答结论，直接走 edge-tts 原声，不做变声。
        </span>
      </div>

      <div className='flex items-center gap-6 text-sm'>
        <label className='flex items-center gap-2'>
          <input
            type='checkbox'
            checked={draft.enabled}
            onChange={(event) => update({ enabled: event.target.checked })}
          />
          启用语音提示
        </label>
        <label className='flex items-center gap-2'>
          <input
            type='checkbox'
            checked={draft.autoSpeak}
            onChange={(event) => update({ autoSpeak: event.target.checked })}
          />
          回答后自动播报
        </label>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='voice-style'>播报风格</Label>
        <Select items={VOICE_STYLE_ITEMS} value={draft.style} onValueChange={handleStyleChange}>
          <SelectTrigger id='voice-style' className='w-full'>
            <SelectValue placeholder='选择播报风格' />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              <SelectLabel>播报风格</SelectLabel>
              {VOICE_STYLE_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='voice-base-url'>语音服务地址</Label>
        <Input
          id='voice-base-url'
          value={draft.baseUrl}
          onChange={(event) => update({ baseUrl: event.target.value })}
          placeholder='http://127.0.0.1:9881'
          autoComplete='off'
        />
      </div>

      <div className='flex justify-end'>
        <Button size='sm' onClick={() => save(draft)}>
          保存语音设置
        </Button>
      </div>
    </div>
  );
}
