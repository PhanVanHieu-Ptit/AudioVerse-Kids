import type { GameSound, SoundNote } from '@/types/game';
import { rhythmBeat } from '@/content/gameSounds';
import { offlineAudioSource } from '@/lib/storage/audioRepository';

export function sequenceSound(sounds: readonly GameSound[]): GameSound {
  let offset = 0;
  const notes: SoundNote[] = [];
  for (const sound of sounds) {
    notes.push(
      ...sound.notes.map((note) => ({ ...note, start: note.start + offset })),
    );
    offset +=
      Math.max(...sound.notes.map((note) => note.start + note.duration)) + 0.25;
  }
  return {
    id: 'sequence',
    label: 'Chuỗi âm thanh',
    description: sounds.map((s) => s.label).join(' → '),
    notes,
  };
}

export function rhythmSound(intervals: readonly number[]): GameSound {
  let start = 0;
  const notes = [...rhythmBeat.notes];
  for (const interval of intervals) {
    start += interval * 0.5;
    notes.push(...rhythmBeat.notes.map((note) => ({ ...note, start })));
  }
  return { ...rhythmBeat, id: 'rhythm', notes };
}

export const MAX_DECODED_AUDIO_BYTES = 8 * 1024 * 1024;
export const MAX_DECODED_AUDIO_ENTRIES = 8;

interface GameAudioOptions {
  maxDecodedBytes?: number;
  maxDecodedEntries?: number;
}

/** Schedules whole cues on the Web Audio clock, so timing does not drift with timers. */
export class GameAudio {
  private context: AudioContext | undefined;
  private nodes: { oscillator: OscillatorNode; envelope: GainNode }[] = [];
  private recording: AudioBufferSourceNode | undefined;
  private request: AbortController | undefined;
  private buffers = new Map<string, AudioBuffer>();
  private decodedBytes = 0;
  private disposed = false;
  private revision = 0;
  private volume: number | undefined;
  private master: GainNode | undefined;

  setVolume(value: number) {
    if (!Number.isFinite(value)) return;
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master) this.master.gain.value = this.volume;
  }

  constructor(
    private readonly ended: () => void,
    private readonly options: GameAudioOptions = {},
  ) {}

  private remember(src: string, buffer: AudioBuffer) {
    // Web Audio holds Float32 PCM, whose size is unrelated to the MP3 size.
    const bytes =
      buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT;
    const maxBytes = this.options.maxDecodedBytes ?? MAX_DECODED_AUDIO_BYTES;
    const maxEntries =
      this.options.maxDecodedEntries ?? MAX_DECODED_AUDIO_ENTRIES;
    if (!Number.isFinite(bytes) || bytes > maxBytes || maxEntries < 1) return;
    while (
      this.buffers.size &&
      (this.decodedBytes + bytes > maxBytes || this.buffers.size >= maxEntries)
    ) {
      const oldest = this.buffers.entries().next().value!;
      this.buffers.delete(oldest[0]);
      this.decodedBytes -=
        oldest[1].length *
        oldest[1].numberOfChannels *
        Float32Array.BYTES_PER_ELEMENT;
    }
    this.buffers.set(src, buffer);
    this.decodedBytes += bytes;
  }

  async play(sound: GameSound) {
    if (this.disposed) return;
    this.stop();
    if (
      (!sound.audioSrc && !sound.notes.length) ||
      sound.notes.some(
        (n) =>
          !Number.isFinite(n.frequency) ||
          n.frequency < 20 ||
          n.frequency > 20000 ||
          !Number.isFinite(n.start) ||
          n.start < 0 ||
          !Number.isFinite(n.duration) ||
          n.duration < 0.06 ||
          n.duration > 10 ||
          (n.endFrequency !== undefined &&
            (!Number.isFinite(n.endFrequency) ||
              n.endFrequency < 20 ||
              n.endFrequency > 20000)),
      )
    )
      throw new Error('Invalid sound');
    if (typeof AudioContext === 'undefined')
      throw new Error('Web Audio unavailable');
    const revision = this.revision;
    this.context ??= new AudioContext();
    const context = this.context;
    await context.resume();
    if (revision !== this.revision) return;
    if (this.volume !== undefined && !this.master) {
      this.master = context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(context.destination);
    }
    const output = this.master ?? context.destination;
    if (sound.audioSrc) {
      try {
        let buffer = this.buffers.get(sound.audioSrc);
        if (buffer) {
          // Touch an entry so eviction follows least-recently-used order.
          this.buffers.delete(sound.audioSrc);
          this.buffers.set(sound.audioSrc, buffer);
        }
        if (!buffer) {
          const request = new AbortController();
          this.request = request;
          const asset = await offlineAudioSource.resolve(
            {
              id: sound.id,
              src: sound.audioSrc,
              title: sound.label,
              transcript: sound.description,
            },
            request.signal,
          );
          let data: ArrayBuffer;
          if (asset instanceof Blob) data = await asset.arrayBuffer();
          else {
            const response = await fetch(asset, { signal: request.signal });
            if (!response.ok) throw new Error('Recording unavailable');
            data = await response.arrayBuffer();
          }
          if (revision !== this.revision) return;
          buffer = await context.decodeAudioData(data);
          if (revision !== this.revision) return;
          this.request = undefined;
          this.remember(sound.audioSrc, buffer);
        }
        if (revision !== this.revision) return;
        const source = context.createBufferSource();
        this.recording = source;
        source.buffer = buffer;
        // Files are loudness-normalized offline; do not attenuate or transpose.
        source.connect(output);
        source.onended = () => {
          source.onended = null;
          source.disconnect();
          source.buffer = null;
          if (revision === this.revision) {
            this.recording = undefined;
            this.ended();
          }
        };
        source.start();
      } catch (error) {
        if (revision === this.revision) this.stop();
        throw error;
      }
      return;
    }
    const origin = context.currentTime + 0.03;
    let remaining = sound.notes.length;
    try {
      for (const note of sound.notes) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        this.nodes.push({ oscillator, envelope });
        oscillator.type = note.wave ?? 'sine';
        const start = origin + note.start;
        const end = start + note.duration;
        oscillator.frequency.setValueAtTime(note.frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(
          note.endFrequency ?? note.frequency,
          end,
        );
        const gain = Math.min(0.06, Math.max(0, note.gain ?? 0.045));
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(gain, start + 0.02);
        envelope.gain.exponentialRampToValueAtTime(0.001, end - 0.02);
        envelope.gain.linearRampToValueAtTime(0, end);
        oscillator.connect(envelope).connect(output);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          if (revision === this.revision && --remaining === 0) {
            this.nodes = [];
            this.ended();
          }
        };
        oscillator.start(start);
        oscillator.stop(end);
      }
    } catch (error) {
      this.stop();
      throw error;
    }
  }

  stop() {
    this.revision++;
    this.request?.abort();
    this.request = undefined;
    if (this.recording) {
      this.recording.onended = null;
      try {
        this.recording.stop();
      } catch {
        /* A context may already be closed. */
      }
      this.recording.disconnect();
      this.recording.buffer = null;
      this.recording = undefined;
    }
    for (const { oscillator, envelope } of this.nodes) {
      oscillator.onended = null;
      try {
        oscillator.stop();
      } catch {
        /* A context may already be closed. */
      }
      oscillator.disconnect();
      envelope.disconnect();
    }
    this.nodes = [];
  }

  async dispose() {
    this.disposed = true;
    this.stop();
    const context = this.context;
    this.context = undefined;
    this.master?.disconnect();
    this.master = undefined;
    this.buffers.clear();
    this.decodedBytes = 0;
    if (context && context.state !== 'closed') await context.close();
  }
}
