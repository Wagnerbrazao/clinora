/** Campos editáveis = valores simples do payload (exceto ids). */
export function editableKeys(payload: Record<string, unknown>): string[] {
  return Object.entries(payload)
    .filter(([k, v]) => (typeof v === 'string' || typeof v === 'number') && !k.endsWith('_id') && k !== 'id' && !['patient', 'professional', 'appointment', 'conversation', 'service', 'phone', 'name'].includes(k))
    .map(([k]) => k)
}
