// Provisional: aún no hay audios. Cuando exista audios.json, aquí se busca
// el archivo por id y se reproduce. Por ahora solo registra la petición.
export function reproducirVoz(id) {
  if (import.meta.env.DEV) {
    console.info("[voz pendiente]", id);
  }
}
