import * as THREE from "three";

// Audio for Jelajah Jatim, played through the Three.js audio system (Web Audio API).
// - One THREE.AudioListener is attached to the camera: it is the player's "ears".
// - Sounds tied to an object in the scene (dice, pawns) use THREE.PositionalAudio, so they
//   get louder when the camera is close and pan left/right as the camera orbits.
// - Interface sounds and the background music use plain (non-positional) THREE.Audio.
// Browsers only allow audio after the user interacts with the page, so nothing is created
// until the first pointer or key press (see initAudio).

const SFX_DIR = `${import.meta.env.BASE_URL}audio/sfx/`;
const BGM_URL = `${import.meta.env.BASE_URL}audio/bgm/bgm_jelajahjatim.mp3`;
const BGM_VOLUME = 0.5;

// Every sound effect and its volume. The source files were recorded at very different
// loudness, so each volume evens them out. Tune the numbers here if something is too loud.
export const SFX = {
  diceShake: { file: "dice-shake-2.ogg", volume: 0.6, loop: true }, // while holding the roll button
  diceRoll: { file: "die-throw-3.ogg", volume: 1.6 }, // dice tumbling (3D, at the dice)
  step: { file: "chip-lay-3.ogg", volume: 0.65 }, // every pawn hop (3D, at the pawn)
  gain: { file: "chips-handle-5.ogg", volume: 0.95 }, // receiving money
  pay: { file: "chips-stack-3.ogg", volume: 1 }, // paying money
  buy: { file: "card-place-1.ogg", volume: 0.7 }, // buy, upgrade, takeover, swap
  card: { file: "card-slide-2.ogg", volume: 0.9 }, // drawing a Kesempatan / Dana Umum / Musibah card
  click: { file: "select_002.ogg", volume: 0.2 }, // any button
  success: { file: "confirmation_004.ogg", volume: 0.25 }, // negotiation passed, jackpot, game over
  fail: { file: "minimize_006.ogg", volume: 0.3 }, // negotiation failed, bankrupt, invalid transaction
  perfect: { file: "glass_001.ogg", volume: 0.5 }, // dice released in the star zone
};

// Distance (world units) at which positional sounds play at full volume. The follow camera
// sits about 11 units from the dice/pawn, so they are loud when it follows them and quieter
// when the player zooms out.
const POSITIONAL_REF_DISTANCE = 10;

let initialized = false;
let listener = null;
let camera = null;
let muted = false;
let bgmElement = null;
const buffers = {}; // name -> decoded AudioBuffer
const voices = {}; // name -> THREE.Audio
const positionalVoices = {}; // name -> THREE.PositionalAudio

// Called by GameStage once its camera exists, so the listener can follow the camera.
export function setAudioCamera(nextCamera) {
  camera = nextCamera;
  if (listener) camera.add(listener);
}

// Create the listener, load every sound, and start the music. Runs on the first user gesture.
function unlockAudio() {
  if (!listener) {
    listener = new THREE.AudioListener();
    listener.setMasterVolume(muted ? 0 : 1);
    camera?.add(listener);

    const loader = new THREE.AudioLoader();
    Object.entries(SFX).forEach(([name, { file }]) => {
      loader.load(
        SFX_DIR + file,
        (buffer) => { buffers[name] = buffer; },
        undefined,
        () => console.warn(`SFX gagal dimuat: ${file}`)
      );
    });

    // The music is streamed by an <audio> element instead of being fully decoded,
    // then routed through the same listener so the master volume (mute) also applies.
    bgmElement = new Audio(BGM_URL);
    bgmElement.loop = true;
    const bgm = new THREE.Audio(listener);
    bgm.setMediaElementSource(bgmElement);
    bgm.setVolume(BGM_VOLUME);
  }
  if (listener.context.state === "suspended") listener.context.resume();
  if (!muted) bgmElement.play().catch(() => {});
}

// Install the first-gesture unlock and a click sound for every button. Call once at startup.
export function initAudio() {
  if (initialized) return;
  initialized = true;

  const onFirstGesture = () => {
    unlockAudio();
    window.removeEventListener("pointerdown", onFirstGesture);
    window.removeEventListener("keydown", onFirstGesture);
  };
  window.addEventListener("pointerdown", onFirstGesture);
  window.addEventListener("keydown", onFirstGesture);

  // Buttons can opt out with data-sfx="none" (e.g. the hold-to-roll button has its own sounds).
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("button");
    if (button && !button.disabled && button.dataset.sfx !== "none") playSfx("click");
  });
}

// Reuse one voice per sound. Positional voices are moved onto the object that makes the sound.
function getVoice(name, object3D) {
  const pool = object3D ? positionalVoices : voices;
  let audio = pool[name];
  if (!audio) {
    audio = object3D ? new THREE.PositionalAudio(listener) : new THREE.Audio(listener);
    if (object3D) audio.setRefDistance(POSITIONAL_REF_DISTANCE);
    audio.setBuffer(buffers[name]);
    audio.setVolume(SFX[name].volume);
    audio.setLoop(Boolean(SFX[name].loop));
    pool[name] = audio;
  }
  if (object3D && audio.parent !== object3D) object3D.add(audio);
  return audio;
}

// Play a sound. Pass a scene object (dice, pawn) to play it in 3D at that object's position.
// Does nothing before the first user gesture, while muted, or while the file is still loading.
export function playSfx(name, object3D = null) {
  if (!listener || muted || !buffers[name]) return;
  const audio = getVoice(name, object3D);
  if (audio.isPlaying) audio.stop(); // restart instead of overlapping the same sound
  audio.play();
}

export function stopSfx(name) {
  for (const audio of [voices[name], positionalVoices[name]]) {
    if (audio?.isPlaying) audio.stop();
  }
}

// Mute or unmute everything (music and sound effects).
export function setMuted(value) {
  muted = value;
  if (!listener) return;
  listener.setMasterVolume(value ? 0 : 1);
  if (value) bgmElement.pause();
  else bgmElement.play().catch(() => {});
}
