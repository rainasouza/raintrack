// Versão Android/iOS: grava no cache e abre a folha de compartilhar (e-mail, Drive, WhatsApp...).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveTextFile(fileName: string, content: string, mimeType: string): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write('\uFEFF' + content);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Compartilhamento indisponível neste aparelho.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: 'Exportar dados de chuva',
    UTI: 'public.comma-separated-values-text',
  });
}
