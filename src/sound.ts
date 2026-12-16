// every sound is made here with Web Audio, so there are no files to load

let context: AudioContext | null = null;
let mainVolume: GainNode;
let musicVolume: GainNode;
let soundVolume: GainNode;
let noise: AudioBuffer;
let musicOn = true;
let soundsOn = true;
let volume = 1;

/** Plays right away where the browser allows it. Most wait for a click or key, so call this again from those. */
export const startAudio = () => {
    if (context) {
        if (context.state === 'suspended' && !document.hidden) context.resume();
        return;
    }
    context = new AudioContext();

    const limiter = context.createDynamicsCompressor();
    mainVolume = context.createGain();
    mainVolume.gain.value = volume;
    limiter.connect(mainVolume).connect(context.destination);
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
    echoVolume.gain.value = 0.12;
    musicVolume.connect(echo).connect(echoVolume).connect(limiter);

    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    nextStepAt = context.currentTime + 0.1;
    setInterval(scheduleMusic, 100);
    const followPage = () => {
        if (document.hidden) context?.suspend();
        else context?.resume();
    };
    followPage();
    document.addEventListener('visibilitychange', followPage);
}

export const setAudio = (music: boolean, sounds: boolean, newVolume: number) => {
    volume = newVolume;
    musicOn = music;
    soundsOn = sounds;
    if (!context) return;
    mainVolume.gain.setTargetAtTime(volume, context.currentTime, 0.02);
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
    if (!context || document.hidden) return;
    playNoise('bandpass', 2500, 1200, 0.03, 0.25);
    playNote({from: 440 * 2 ** (level / 6), to: 330 * 2 ** (level / 6), length: 0.12, volume: 0.3});
    for (let i = 1; i <= Math.min(5, Math.floor(opened / 4)); i++) {
        playNote({from: 440 * 2 ** (PENTATONIC[i] / 12), at: context.currentTime + i * 0.05, length: 0.18, volume: 0.16});
    }
}

export const playFlag = (placed: boolean) => {
    if (!context || document.hidden) return;
    playNote({from: placed ? 500 : 750, to: placed ? 750 : 500, length: 0.09, volume: 0.2, type: 'triangle'});
}

/** A low thump under a burst of noise, a little different each time */
export const playBoom = () => {
    if (!context || document.hidden) return;
    const pitch = 0.8 + Math.random() * 0.5;
    playNote({from: 150 * pitch, to: 35, length: 0.45, volume: 0.6});
    playNoise('lowpass', 2400 * pitch, 90, 0.5, 0.55);
}

export const playWin = () => {
    if (!context || document.hidden) return;
    [0, 4, 7, 12, 16].forEach((note, i) => {
        playNote({from: 523 * 2 ** (note / 12), at: context!.currentTime + i * 0.09, length: 0.5, volume: 0.22, type: 'triangle'});
    });
}

// background music, an original tune with two steps a beat at 144 beats per minute
const STEP = 60 / 144 / 2;
const PENTATONIC = [0, 2, 4, 7, 9, 12];
// semitones from middle C
const CHORDS: Record<string, number[]> = {
    C: [0, 4, 7], Dm: [2, 5, 9], Em: [-1, 4, 7], E7: [-1, 2, 8], F: [0, 5, 9], G: [-1, 2, 7], Am: [0, 4, 9],
}
const ROOTS: Record<string, number> = {C: -24, Dm: -22, Em: -20, E7: -20, F: -19, G: -17, Am: -15};

// one bar each, with a chord and eight steps of melody. Dots are rests.
const VERSE = [
    'C    7 . 4 7 . 9 7 .', 'Am   4 . 0 4 . 2 0 .', 'F    -3 0 5 . 4 . 2 .', 'G    2 . -1 2 5 . 2 .',
    'C    7 . 4 7 . 12 11 .', 'E7   8 . 4 8 . 11 8 .', 'F    9 . 5 9 . 12 9 .', 'C    7 . 4 . 0 . . .',
];
const BRIDGE = [
    'F    9 9 . 5 . 9 12 .', 'G    11 . 7 . 2 . 7 .', 'Em   7 7 . 4 . 7 11 .', 'Am   9 . 4 . 0 . 4 .',
    'Dm   5 . 9 . 5 9 12 .', 'G    11 . 14 . 11 . 7 .', 'C    12 . 7 4 . 7 12 .', 'G    11 . 9 . 7 . 5 .',
];
const SONG = [...VERSE, ...VERSE, ...BRIDGE, ...VERSE].map((bar) => bar.split(/ +/));
const middleC = (semitones: number) => 261.63 * 2 ** (semitones / 12);

let step = 0;
let nextStepAt = 0;

const scheduleMusic = () => {
    if (!context || context.state !== 'running') return;
    // skip what was missed while the page was busy
    nextStepAt = Math.max(nextStepAt, context.currentTime);
    while (nextStepAt < context.currentTime + 0.3) {
        const beat = step % 8;
        const offbeat = beat % 2 === 1;
        const at = nextStepAt + (offbeat ? STEP * 0.15 : 0); // a little swing
        const [chord, ...melody] = SONG[Math.floor(step / 8) % SONG.length];
        const output = musicVolume;

        // bass and drums on the beat, chords and hats between
        if (offbeat) {
            CHORDS[chord].forEach((note) => playNote({from: middleC(note), at, length: STEP * 0.7, volume: 0.03, type: 'triangle', output}));
            playNoise('highpass', 8000, 8000, 0.03, 0.02, at, output);
        } else {
            const bass = middleC(ROOTS[chord] + (beat === 4 ? 7 : beat === 6 ? 12 : 0));
            playNote({from: bass, at, length: STEP * 1.1, volume: 0.13, type: 'triangle', output});
            if (beat % 4 === 0) playNote({from: 140, to: 45, at, length: 0.14, volume: 0.16, output});
            else playNoise('bandpass', 1900, 1500, 0.09, 0.07, at, output);
        }

        if (melody[beat] !== '.') {
            const note = middleC(12 + Number(melody[beat]));
            playNote({from: note, at, length: STEP * 1.6, volume: 0.028, type: 'square', output});
            playNote({from: note * 2, at, length: STEP * 2, volume: 0.035, output});
        }
        step++;
        nextStepAt += STEP;
    }
}
