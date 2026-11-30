import { MemoryRouter } from 'react-router-dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { deleteDB } from 'idb';
import { AppProviders } from '@/app/AppProviders';
import {
  preferencesStore,
  defaultPreferences,
} from '@/stores/preferencesStore';
import { activityStore } from '@/stores/activityStore';
import { preferencesRepository } from '@/lib/storage/preferencesRepository';
import { activityRepository } from '@/lib/storage/activityRepository';
import {
  beginStorageSession,
  storageSession,
} from '@/lib/storage/storageSession';
import SettingsPage from './SettingsPage';
import { audioManager } from '@/engines/audio/AudioManager';

beforeEach(async () => {
  beginStorageSession('local');
  storageSession.setState({ busy: false });
  await Promise.all([
    preferencesStore.getState().flush(),
    activityStore.getState().flush(),
  ]);
  await deleteDB('audioverse-kids');
  localStorage.clear();
  await Promise.all([
    preferencesStore.getState().resetSession(),
    activityStore.getState().resetSession(),
  ]);
});
afterEach(() => vi.restoreAllMocks());
const open = () =>
  render(
    <MemoryRouter>
      <AppProviders>
        <SettingsPage />
      </AppProviders>
    </MemoryRouter>,
  );

describe('personalization settings UI', () => {
  it('exposes accessible controls, persists selections and applies display/audio preferences', async () => {
    const user = userEvent.setup();
    open();
    await user.selectOptions(screen.getByLabelText('Cấp độ nội dung'), '2');
    await user.click(screen.getByRole('checkbox', { name: 'Thiên nhiên' }));
    await user.selectOptions(
      screen.getByLabelText('Tốc độ đọc nội dung'),
      '0.75',
    );
    await user.selectOptions(
      screen.getByLabelText('Chế độ điều khiển'),
      'sequential',
    );
    await user.click(screen.getByRole('switch', { name: 'Nhạc nền' }));
    await user.click(screen.getByRole('switch', { name: 'Tương phản cao' }));
    await user.click(screen.getByRole('switch', { name: 'Giảm chuyển động' }));
    expect(document.documentElement.dataset).toMatchObject({
      highContrast: 'true',
      reducedMotion: 'true',
      controlMode: 'sequential',
    });
    expect(audioManager.store.getState().channels.narration).toMatchObject({
      volume: defaultPreferences.volume,
      playbackRate: 0.75,
    });
    expect(audioManager.store.getState().channels.music.status).not.toBe(
      'playing',
    );
    expect(await preferencesRepository.load()).toMatchObject({
      contentLevel: 2,
      favoriteTopics: ['nature'],
      readingRate: 0.75,
      controlMode: 'sequential',
      backgroundMusic: true,
      highContrast: true,
      reducedMotion: true,
    });
    expect(
      screen.queryByLabelText(/ngày sinh|tên thật/i),
    ).not.toBeInTheDocument();
  });
  it('supports guest edits and restores the saved local settings on return', async () => {
    await preferencesStore.getState().updatePreference('contentLevel', 2);
    const user = userEvent.setup();
    open();
    await user.click(
      screen.getByRole('radio', { name: 'Chế độ khách · Không lưu' }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Cấp độ nội dung')).toHaveValue(''),
    );
    await user.selectOptions(screen.getByLabelText('Cấp độ nội dung'), '3');
    expect(
      screen.getByText('Chế độ khách: cài đặt chỉ giữ trong phiên này.'),
    ).toBeVisible();
    await user.click(screen.getByRole('radio', { name: 'Lưu trên thiết bị' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Cấp độ nội dung')).toHaveValue('2'),
    );
    expect(await preferencesRepository.load()).toMatchObject({
      contentLevel: 2,
    });
  });
  it('confirms or cancels reset, preserving progress and restoring defaults', async () => {
    await preferencesStore.getState().updatePreference('highContrast', true);
    await activityStore
      .getState()
      .save({ kind: 'story', id: 'test', position: 1, completed: false });
    const user = userEvent.setup();
    open();
    await user.click(
      screen.getByRole('button', { name: 'Đặt lại cấu hình mặc định' }),
    );
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(preferencesStore.getState().preferences.highContrast).toBe(true);
    await user.click(
      screen.getByRole('button', { name: 'Đặt lại cấu hình mặc định' }),
    );
    await user.click(screen.getByRole('button', { name: 'Xác nhận đặt lại' }));
    await screen.findByText(
      'Đã đặt lại cấu hình mặc định. Tiến độ được giữ nguyên.',
    );
    expect(preferencesStore.getState().preferences).toEqual(defaultPreferences);
    expect(await activityRepository.loadAll()).toHaveLength(1);
  });
  it('requires confirmation before erasing data and reports the result', async () => {
    await preferencesStore.getState().updatePreference('contentLevel', 2);
    await activityStore
      .getState()
      .save({ kind: 'lesson', id: 'test', position: 1, completed: false });
    const user = userEvent.setup();
    open();
    await user.click(
      screen.getByRole('button', { name: 'Xóa toàn bộ dữ liệu' }),
    );
    expect(await activityRepository.loadAll()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Hủy' }));
    await user.click(
      screen.getByRole('button', { name: 'Xóa toàn bộ dữ liệu' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Xác nhận xóa toàn bộ' }),
    );
    await screen.findByText(
      'Đã xóa toàn bộ dữ liệu và khôi phục cấu hình mặc định.',
    );
    expect(await preferencesRepository.load()).toBeUndefined();
    expect(await activityRepository.loadAll()).toEqual([]);
  });
  it('reports a failed reset without claiming it was persisted', async () => {
    const user = userEvent.setup();
    open();
    const save = vi
      .spyOn(preferencesRepository, 'save')
      .mockRejectedValue(new Error('quota'));
    await user.click(
      screen.getByRole('button', { name: 'Đặt lại cấu hình mặc định' }),
    );
    await user.click(screen.getByRole('button', { name: 'Xác nhận đặt lại' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('chưa lưu được');
    save.mockRestore();
    await act(async () => {
      await preferencesStore.getState().resetSession();
    });
  });
});
