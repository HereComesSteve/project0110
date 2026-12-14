'use client';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { LoadingButton } from '@/components/ui/loading-button';

import { T } from '@/i18n/T';
interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
}

export function AlertModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  title = '确定要执行吗？',
  description = '此操作不可撤销。',
  confirmLabel = '继续'
}: AlertModalProps) {
  return (
    <Modal title={title} description={description} isOpen={isOpen} onClose={onClose}>
      <div className='flex w-full items-center justify-end space-x-2 pt-6'>
        <Button variant='outline' onClick={onClose}>
          <T>取消</T>
        </Button>
        <LoadingButton loading={loading} type='button' variant='destructive' onClick={onConfirm}>
          {confirmLabel}
        </LoadingButton>
      </div>
    </Modal>
  );
}
