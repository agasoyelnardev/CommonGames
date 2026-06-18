let audioCtx: AudioContext | null = null;
let globalSoundEnabled = true;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function setGlobalSoundEnabled(enabled: boolean) {
  globalSoundEnabled = enabled;
}

export function triggerSound(type: 'tap' | 'slide' | 'win' | 'lose' | 'alarm' | 'uno_card' | 'uno_draw' | 'uno_wild' | 'block' | 'domino_slap' | 'dice_roll') {
  if (!globalSoundEnabled) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'tap' || type === 'uno_card' || type === 'slide') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'slide' ? 380 : 440, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'slide' ? 640 : 880, now + 0.08);
      
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.09);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'domino_slap') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.08);
      
      gain.gain.setValueAtTime(0.28, now); // a nice strong slam
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.1);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // Add a high frequency clack click
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'sine';
      clickOsc.frequency.setValueAtTime(2400, now);
      clickOsc.frequency.exponentialRampToValueAtTime(1300, now + 0.02);
      clickGain.gain.setValueAtTime(0.15, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.02);
    } else if (type === 'dice_roll') {
      // Create quick rattling clicks to simulate rolling dice rolling inside a leather cup
      for (let i = 0; i < 3; i++) {
        const dOffset = i * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(750 + Math.random() * 300, now + dOffset);
        osc.frequency.exponentialRampToValueAtTime(90, now + dOffset + 0.04);
        
        gain.gain.setValueAtTime(0.08, now + dOffset);
        gain.gain.exponentialRampToValueAtTime(0.002, now + dOffset + 0.04);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + dOffset);
        osc.stop(now + dOffset + 0.04);
      }
    } else if (type === 'uno_draw') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
      
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.15);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'uno_wild') {
      const frequencies = [440, 554.37, 659.25, 880];
      frequencies.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = now + index * 0.05;
        
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.08, start);
        gain.gain.exponentialRampToValueAtTime(0.005, start + 0.15);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.15);
      });
    } else if (type === 'block' || type === 'alarm') {
      const frequencies = [140, 110];
      frequencies.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const start = now + index * 0.08;
        
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.005, start + 0.15);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.16);
      });
    } else if (type === 'win') {
      const melody = [523.25, 587.33, 659.25, 783.99, 1046.50];
      melody.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        const start = now + index * 0.07;
        const duration = index === 4 ? 0.35 : 0.1;
        
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.07, start);
        gain.gain.exponentialRampToValueAtTime(0.003, start + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      });
    } else if (type === 'lose') {
      const melody = [220, 196, 164.81, 130.81];
      melody.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const start = now + index * 0.12;
        const duration = 0.22;
        
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.005, start + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      });
    }
  } catch (error) {
    console.warn("Sound trigger discarded due to user interaction restrictions:", error);
  }
}
