import { tocarSom } from '@/lib/tocarSom';

/**
 * Toca um som localmente (usado apenas na máquina principal).
 * Suporta encadeamento: "ID1__ID2". Sem arquivo cadastrado, fala o nome do botão.
 */
export async function playLocalSound(identificador) {
  await tocarSom(identificador);
}
