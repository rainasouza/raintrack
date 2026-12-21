// Versão web: baixa o arquivo pelo navegador.
export async function saveTextFile(fileName: string, content: string, mimeType: string): Promise<void> {
  // BOM UTF-8: faz o Excel reconhecer acentos (ex.: "Paraíba") ao abrir o CSV.
  const blob = new Blob(['\uFEFF', content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
