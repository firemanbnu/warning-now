/**
 * Camada de compatibilidade (WARNING NOW): as telas continuam chamando `base44.entities.X.filter(...)`,
 * `base44.auth.me()`, `base44.functions.invoke(...)` etc., mas quem responde é a Neon
 * (Data API + login Better Auth + função de servidor "api").
 *
 * Regras de acesso ficam no banco (RLS). Nada aqui tem permissão de servidor.
 */
import { neon, API_URL, NEON_URL } from '@/api/neonClient';
import { ENTITIES } from '@/api/schema';

// ---------- erros no formato que as telas esperam (parecido com axios) ----------
function apiError(message, status, data) {
  const err = new Error(message || 'Erro de comunicação com o servidor');
  err.status = status;
  err.data = data;
  err.response = { status, data };
  return err;
}

function unwrap({ data, error, status }) {
  if (error) throw apiError(error.message, status || error.code, { error: error.message, ...error });
  return data;
}

// ---------- sessão ----------
async function getSession() {
  const { data } = await neon.auth.getSession();
  return data?.session ? data : null;
}

// Lê o "exp" do JWT (segundos) sem validar: só para saber se já venceu
function tokenExpired(token) {
  try {
    const p = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !!p.exp && p.exp * 1000 < Date.now() + 30000;
  } catch (_) { return false; }
}

// Endereço do login (Better Auth) derivado do endereço do banco
function authBase() {
  try {
    const u = new URL(NEON_URL);
    u.hostname = u.hostname.replace(/^(ep-[^.]+)\./, '$1.neonauth.');
    return `${u.origin}${u.pathname.replace(/\/$/, '')}/auth`;
  } catch (_) { return null; }
}

let cachedJwt = null;
// JWT direto do servidor de login, sem depender do SDK (que nem sempre expõe o token)
async function fetchJwtDirect() {
  if (cachedJwt && !tokenExpired(cachedJwt)) return cachedJwt;
  const base = authBase();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/token`, { credentials: 'include' });
    if (res.ok) {
      const j = await res.json();
      if (j?.token && !tokenExpired(j.token)) return (cachedJwt = j.token);
    }
  } catch (_) { /* tenta o próximo */ }
  try {
    const res = await fetch(`${base}/get-session`, { credentials: 'include' });
    const h = res.headers.get('set-auth-jwt');
    if (h && !tokenExpired(h)) return (cachedJwt = h);
  } catch (_) { /* sem token */ }
  return null;
}

async function getAccessToken(fresh = false) {
  const valid = (t) => (t && !tokenExpired(t) ? t : null);
  if (fresh) cachedJwt = null;
  const direct = await fetchJwtDirect();
  if (direct) return direct;
  if (!fresh) {
    const t = valid((await getSession())?.session?.access_token);
    if (t) return t;
  }
  // 1) JWT novo pelo método oficial de token
  try {
    const r = await neon.auth.token?.();
    const t = valid(r?.data?.token);
    if (t) return t;
  } catch (_) { /* tenta o próximo */ }
  // 2) JWT no cabeçalho da resposta da sessão (sem cache)
  try {
    let jwt = null;
    const r = await neon.auth.getSession({
      query: { disableCookieCache: true },
      fetchOptions: { onSuccess: (ctx) => { jwt = ctx?.response?.headers?.get('set-auth-jwt') || null; } },
    });
    const t = valid(jwt) || valid(r?.data?.session?.access_token);
    if (t) return t;
  } catch (_) { /* sem token */ }
  return (await getSession())?.session?.access_token || null;
}

// ---------- entidades ----------
function pick(row, columns) {
  const out = {};
  for (const [k, v] of Object.entries(row || {})) {
    if (columns.includes(k)) out[k] = v;
  }
  return out;
}

const READ_ONLY = new Set(['id', 'created_date', 'updated_date', 'created_by']);

function applySort(q, sort) {
  if (!sort) return q;
  const desc = sort.startsWith('-');
  return q.order(desc ? sort.slice(1) : sort, { ascending: !desc });
}

// Filtro no formato do Base44: igualdade campo a campo, lista = "um destes", $or = alternativas
const cond = (k, v) => (v === null ? `${k}.is.null` : `${k}.eq."${String(v).replace(/"/g, '\\"')}"`);

function orClause(conds) {
  return conds
    .map((c) => {
      const parts = Object.entries(c).map(([k, v]) => cond(k, v));
      return parts.length > 1 ? `and(${parts.join(',')})` : parts[0];
    })
    .join(',');
}

function applyFilter(q, query = {}) {
  for (const [k, v] of Object.entries(query || {})) {
    if (k === '$or' && Array.isArray(v)) q = q.or(orClause(v));
    else if (v === null) q = q.is(k, null);
    else if (Array.isArray(v)) q = q.in(k, v);
    else if (typeof v === 'object') {
      if ('$in' in v) q = q.in(k, v.$in);
      if ('$ne' in v) q = q.neq(k, v.$ne);
      if ('$gte' in v) q = q.gte(k, v.$gte);
      if ('$lte' in v) q = q.lte(k, v.$lte);
      if ('$gt' in v) q = q.gt(k, v.$gt);
      if ('$lt' in v) q = q.lt(k, v.$lt);
    } else q = q.eq(k, v);
  }
  return q;
}

function makeEntity(name) {
  const { table, columns } = ENTITIES[name];

  const select = (query, sort, limit) => {
    let q = neon.from(table).select('*');
    q = applyFilter(q, query);
    q = applySort(q, sort);
    if (limit) q = q.limit(limit);
    return q;
  };

  return {
    async list(sort, limit) {
      return unwrap(await select({}, sort, limit)) || [];
    },
    async filter(query, sort, limit) {
      return unwrap(await select(query, sort, limit)) || [];
    },
    async get(id) {
      const rows = unwrap(await neon.from(table).select('*').eq('id', id).limit(1)) || [];
      if (!rows[0]) throw apiError('Registro não encontrado', 404);
      return rows[0];
    },
    async create(data) {
      const row = pick(data, columns);
      for (const k of READ_ONLY) delete row[k];
      const rows = unwrap(await neon.from(table).insert(row).select('*')) || [];
      return rows[0];
    },
    async bulkCreate(list) {
      const rows = (list || []).map((d) => { const r = pick(d, columns); for (const k of READ_ONLY) delete r[k]; return r; });
      return unwrap(await neon.from(table).insert(rows).select('*')) || [];
    },
    async update(id, data) {
      const row = pick(data, columns);
      for (const k of READ_ONLY) delete row[k];
      const rows = unwrap(await neon.from(table).update(row).eq('id', id).select('*')) || [];
      if (!rows[0]) throw apiError('Sem permissão para alterar este registro', 403);
      return rows[0];
    },
    async delete(id) {
      unwrap(await neon.from(table).delete().eq('id', id));
      return { success: true };
    },
    // Contagem agrupada (painel do admin)
    async aggregate({ query = {}, groupBy } = {}) {
      const rows = unwrap(await applyFilter(neon.from(table).select(groupBy), query)) || [];
      const counts = new Map();
      for (const r of rows) counts.set(r[groupBy], (counts.get(r[groupBy]) || 0) + 1);
      return { rows: [...counts].map(([key, count]) => ({ [groupBy]: key, count })) };
    },
    // "Tempo real" por consulta periódica: avisa registros novos ou alterados a cada 4 s
    subscribe(callback) {
      let stopped = false;
      const seen = new Map();
      let primed = false;
      const tick = async () => {
        if (stopped) return;
        try {
          const rows = unwrap(await neon.from(table).select('*').order('updated_date', { ascending: false }).limit(25)) || [];
          for (const r of rows) {
            const prev = seen.get(r.id);
            if (primed && prev === undefined) callback({ type: 'create', id: r.id, data: r });
            else if (primed && prev !== r.updated_date) callback({ type: 'update', id: r.id, data: r });
            seen.set(r.id, r.updated_date);
          }
          primed = true;
        } catch (_) { /* sem conexão: tenta no próximo ciclo */ }
      };
      tick();
      const timer = setInterval(tick, 4000);
      return () => { stopped = true; clearInterval(timer); };
    },
  };
}

const entities = Object.fromEntries(Object.keys(ENTITIES).map((name) => [name, makeEntity(name)]));

// ---------- funções de servidor ----------
async function invoke(name, payload = {}) {
  if (!API_URL) throw apiError('Servidor de funções não configurado (VITE_API_URL)', 500);
  const call = async (tk) => fetch(`${API_URL}/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}`, 'X-User-Jwt': tk } : {}) },
    body: JSON.stringify(payload ?? {}),
  });
  let token = await getAccessToken();
  if (token && tokenExpired(token)) token = await getAccessToken(true);
  let res = await call(token);
  // sessão vencida no meio do caminho: renova uma vez e tenta de novo
  if (res.status === 401) {
    const novo = await getAccessToken(true);
    if (novo && novo !== token) res = await call(novo);
  }
  let data = null;
  try { data = await res.json(); } catch (_) { data = null; }
  if (!res.ok) throw apiError(data?.error || `Erro ${res.status}`, res.status, data);
  return { data, status: res.status };
}


// ---------- perfil do usuário logado ----------
async function loadProfile(sessionUser) {
  const email = String(sessionUser.email || '').toLowerCase();
  const found = unwrap(await neon.from('profiles').select('*').eq('email', email).limit(1)) || [];
  if (found[0]) return found[0];
  // primeiro acesso: cria o perfil (o primeiro usuário do sistema vira administrador)
  const created = unwrap(await neon.from('profiles').insert({ email, full_name: sessionUser.name || email.split('@')[0] }).select('*')) || [];
  return created[0] || { email, full_name: sessionUser.name, role: 'user' };
}

const auth = {
  async me() {
    const s = await getSession();
    if (!s?.user) throw apiError('Não autenticado', 401);
    const profile = await loadProfile(s.user);
    return { ...profile, email: String(s.user.email).toLowerCase(), full_name: profile.full_name || s.user.name };
  },
  async isAuthenticated() {
    return !!(await getSession());
  },
  async loginViaEmailPassword(email, password) {
    const { data, error } = await neon.auth.signIn.email({ email, password });
    if (error) throw apiError(error.message === 'Invalid email or password' ? 'E-mail ou senha inválidos' : error.message, error.status);
    return data;
  },
  // Operador de central: entra só com o e-mail (a chave vem do servidor; administradores não têm esse acesso)
  async loginOperator(email) {
    const { data } = await invoke('operatorKey', { email });
    try {
      return await auth.loginViaEmailPassword(email, data.password);
    } catch {
      throw apiError('Este usuário tem senha própria. Entre com e-mail e senha.', 401);
    }
  },
  // Central: entra sem e-mail nem senha; o aparelho guarda a própria identidade
  async loginCentral() {
    let deviceId = '';
    try { deviceId = localStorage.getItem('wn_device') || ''; } catch { /* sem armazenamento */ }
    const { data } = await invoke('centralAccess', { deviceId });
    try { localStorage.setItem('wn_device', data.deviceId); } catch { /* sem armazenamento */ }
    try {
      return await auth.loginViaEmailPassword(data.email, data.password);
    } catch {
      throw apiError('Não foi possível entrar como Central. Tente novamente.', 401);
    }
  },
  async loginWithProvider(provider, returnTo = '/') {
    const { error } = await neon.auth.signIn.social({ provider, callbackURL: new URL(returnTo, window.location.origin).href });
    if (error) throw apiError(error.message, error.status);
  },
  // Retorna { needsVerification } para a tela decidir se pede o código
  async register({ email, password, full_name }) {
    const { data, error } = await neon.auth.signUp.email({ email, password, name: full_name || email.split('@')[0] });
    if (error) throw apiError(error.message, error.status);
    return { needsVerification: !data?.session, data };
  },
  async verifyOtp({ email, otpCode }) {
    const { data, error } = await neon.auth.emailOtp.verifyEmail({ email, otp: otpCode });
    if (error) throw apiError(error.message, error.status);
    return data;
  },
  async resendOtp(email) {
    const { error } = await neon.auth.emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
    if (error) throw apiError(error.message, error.status);
  },
  async resetPasswordRequest(email) {
    const { error } = await neon.auth.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw apiError(error.message, error.status);
  },
  async resetPassword({ resetToken, newPassword }) {
    const { error } = await neon.auth.resetPassword({ token: resetToken, newPassword });
    if (error) throw apiError(error.message, error.status);
  },
  async logout(redirectUrl) {
    await neon.auth.signOut();
    if (redirectUrl) window.location.href = '/login';
  },
  redirectToLogin() {
    window.location.href = '/login';
  },
  setToken() { /* sessão é gerida pelo SDK da Neon */ },
};

export const base44 = {
  entities,
  auth,
  functions: { invoke },
  integrations: {
    Core: {
      // Envia o som direto ao bucket por um endereço assinado gerado no servidor (só administrador)
      async UploadFile({ file }) {
        const { data } = await invoke('uploadUrl', { filename: file.name, contentType: file.type || 'application/octet-stream', size: file.size });
        const put = await fetch(data.upload_url, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
        if (!put.ok) throw apiError('Falha ao enviar o arquivo', put.status);
        return { file_url: data.file_url };
      },
    },
  },
};

export default base44;
