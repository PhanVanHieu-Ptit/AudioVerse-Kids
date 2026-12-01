import { Profiler } from 'react';
import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StoryClipButton } from '@/features/stories/StoryClipButton';
import { audioStore } from '@/engines/audio/AudioManager';
import { initialChannel } from '@/stores/audioStore';

describe('audio rendering performance', () => {
  it('profiles a clip button while the narration playhead advances', () => {
    const initial = audioStore.getState();
    audioStore.setState({
      channels: {
        narration: initialChannel(),
        effects: initialChannel(),
        music: initialChannel(),
      },
    });
    const onRender = vi.fn();
    const view = render(
      <Profiler id="story-clip" onRender={onRender}>
        <StoryClipButton recording={undefined} label="Nghe phản hồi" />
      </Profiler>,
    );
    try {
      for (let i = 1; i <= 10; i++) {
        act(() =>
          audioStore.setState((state) => ({
            channels: {
              ...state.channels,
              narration: { ...state.channels.narration, currentTime: i },
            },
          })),
        );
      }
      console.info(
        JSON.stringify({
          scenario: 'clip-button-10-playhead-updates',
          profilerCommits: onRender.mock.calls.length,
        }),
      );
      expect(onRender.mock.calls.length).toBe(1);
    } finally {
      view.unmount();
      audioStore.setState(initial);
    }
  });
});
