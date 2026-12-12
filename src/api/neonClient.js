import { createClient } from '@neondatabase/neon-js';

// Endereço do banco na Neon, sem credenciais (o SDK deriva o login e a Data API dele).
// Ex.: https://ep-plain-poetry-b7cm7029.c-13.us-east-1.aws.neon.tech/acheipro
export const NEON_URL = import.meta.env.VITE_NEON_DATABASE_URL;

// Endereço da função de servidor "api" (Neon Functions). Ex.: https://br-...-api.compute....neon.tech
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// Bucket público das fotos (leitura direta pelo navegador).
export const PUBLIC_FILES_URL = (import.meta.env.VITE_PUBLIC_FILES_URL || '').replace(/\/$/, '');

if (!NEON_URL) {
  // Falha cedo e clara: sem isso nenhuma tela funciona.
  console.error('VITE_NEON_DATABASE_URL não configurada.');
}

// allowAnonymous: visitante sem login recebe um token anônimo curto, e a Data API
// responde como papel "anonymous" (só o que as regras de RLS liberam ao público).
export const neon = createClient(NEON_URL, { auth: { allowAnonymous: true } });
