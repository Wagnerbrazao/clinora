/** Toque curto de duas notas (WebAudio). Navegadores podem bloquear antes de uma interação. */
let ctx: AudioContext | null = null

export function unlockAudio(): boolean {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    return ctx.state !== 'closed'
  } catch {
    return false
  }
}

export function playChime() {
  try {
    if (!ctx || ctx.state !== 'running') return
    const now = ctx.currentTime
    ;[880, 660].forEach((freq, i) => {
      const osc = ctx!.createOscillator()
      const gain = ctx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const t = now + i * 0.35
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      osc.connect(gain).connect(ctx!.destination)
      osc.start(t)
      osc.stop(t + 0.34)
    })
  } catch {
    /* sem áudio */
  }
}
