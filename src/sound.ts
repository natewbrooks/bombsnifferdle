// every sound is made here with Web Audio, so there are no files to load

let context: AudioContext | null = null;
let musicVolume: GainNode;
let soundVolume: GainNode;
let noise: AudioBuffer;
let musicOn = true;
let soundsOn = true;

/** Browsers only allow sound after a click, so call this from one */
export const startAudio = () => {
    if (context) {
        if (context.state === 'suspended') context.resume();
        return;
    }
    context = new AudioContext();

    const limiter = context.createDynamicsCompressor();
    limiter.connect(context.destination);
    musicVolume = context.createGain();
    musicVolume.gain.value = musicOn ? 1 : 0;
    musicVolume.connect(limiter);
    soundVolume = context.createGain();
    soundVolume.gain.value = soundsOn ? 1 : 0;
    soundVolume.connect(limiter);

    // a soft echo on the music
    const echo = context.createDelay(1);
    echo.delayTime.value = STEP * 3;
    const echoVolume = context.createGain();
    echoVolume.gain.value = 0.28;
    musicVolume.connect(echo).connect(echoVolume).connect(limiter);

    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    nextStepAt = context.currentTime + 0.1;
    setInterval(scheduleMusic, 100);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) context?.suspend();
        else context?.resume();
    });
}

export const setAudio = (music: boolean, sounds: boolean) => {
    musicOn = music;
    soundsOn = sounds;
    if (!context) return;
    musicVolume.gain.setTargetAtTime(music ? 1 : 0, context.currentTime, 0.05);
    soundVolume.gain.setTargetAtTime(sounds ? 1 : 0, context.currentTime, 0.01);
}

interface Note {
    from: number;
    to?: number;
    at?: number;
    length: number;
    volume: number;
    type?: OscillatorType;
    output?: GainNode;
}

const playNote = ({from, to = from, at = context!.currentTime, length, volume, type = 'sine', output = soundVolume}: Note) => {
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + length);
}

const playNoise = (type: BiquadFilterType, from: number, to: number, length: number, volume: number, at = context!.currentTime, output = soundVolume) => {
    const source = context!.createBufferSource();
    const filter = context!.createBiquadFilter();
    const gain = context!.createGain();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(output);
    source.start(at, Math.random() * 0.4, length);
}

/** A soft pop, higher for tiles that touch more bombs. Opening an area adds a little run of notes. */
export const playReveal = (level: number, opened: number) => {
    if (!context) return;
    playNoise('bandpass', 2500, 1200, 0.03, 0.25);
    playNote({from: 440 * 2 ** (level / 6), to: 330 * 2 ** (level / 6), length: 0.12, volume: 0.3});
    for (let i = 1; i <= Math.min(5, Math.floor(opened / 4)); i++) {
        playNote({from: 440 * 2 ** (PENTATONIC[i] / 12), at: context.currentTime + i * 0.05, length: 0.18, volume: 0.16});
    }
}

export const playFlag = (placed: boolean) => {
    if (!context) return;
    playNote({from: placed ? 500 : 750, to: placed ? 750 : 500, length: 0.09, volume: 0.2, type: 'triangle'});
}

/** A low thump under a burst of noise, a little different each time */
export const playBoom = () => {
    if (!context) return;
    const pitch = 0.8 + Math.random() * 0.5;
    playNote({from: 150 * pitch, to: 35, length: 0.45, volume: 0.6});
    playNoise('lowpass', 2400 * pitch, 90, 0.5, 0.55);
}

export const playWin = () => {
    if (!context) return;
    [0, 4, 7, 12, 16].forEach((note, i) => {
        playNote({from: 523 * 2 ** (note / 12), at: context!.currentTime + i * 0.09, length: 0.5, volume: 0.22, type: 'triangle'});
    });
}

// background music, two notes a beat at 78 beats per minute
const STEP = 60 / 78 / 2;
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];
// semitones from middle C: Fmaj7, Em7, Dm7, Cmaj7
const CHORDS = [[-19, -3, 0, 4], [-20, -5, -1, 2], [-22, -7, -3, 0], [-24, -8, -5, -1]];
const middleC = (semitones: number) => 261.63 * 2 ** (semitones / 12);

let step = 0;
let nextStepAt = 0;
let melody = 3;

const scheduleMusic = () => {
    if (!context || context.state !== 'running') return;
    // skip what was missed while the page was busy
    nextStepAt = Math.max(nextStepAt, context.currentTime);
    while (nextStepAt < context.currentTime + 0.3) {
        const at = nextStepAt;
        const beat = step % 8;
        const [bass, ...chord] = CHORDS[Math.floor(step / 8) % CHORDS.length];
        const output = musicVolume;

        if (beat === 0) chord.forEach((note) => playNote({from: middleC(note), at, length: STEP * 7, volume: 0.035, type: 'triangle', output}));
        if (beat === 0 || beat === 5) playNote({from: middleC(bass), at, length: STEP * 2.5, volume: 0.14, type: 'triangle', output});
        if (beat % 4 === 2) playNoise('highpass', 7000, 7000, 0.05, 0.018, at, output);

        // the melody wanders to a nearby note and rests now and then
        if (beat === 0 || Math.random() < 0.55) {
            melody = Math.min(PENTATONIC.length - 1, Math.max(0, melody + Math.floor(Math.random() * 5) - 2));
            const note = middleC(12 + PENTATONIC[melody]);
            playNote({from: note, at, length: 0.7, volume: 0.07, output});
            playNote({from: note * 4, at, length: 0.12, volume: 0.015, output});
        }
        step++;
        nextStepAt += STEP;
    }
}
