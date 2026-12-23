/* conexão com o WhatsApp (como o WhatsApp Web: escaneie o QR uma vez) */
import * as B from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';

// compatível com o pacote em CommonJS ou ESM
const lib = B.useMultiFileAuthState ? B : (B.default || B);
const makeWASocket = typeof lib.default === 'function' ? lib.default : (typeof B.default === 'function' ? B.default : lib.makeWASocket);
const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = lib;
import pino from 'pino';
import fs from 'node:fs';

/* cache simples no formato que o Baileys espera (contador de reenvios) */
class Cache {
  constructor() { this.m = new Map(); }
  get(k) { return this.m.get(k); }
  set(k, v) { this.m.set(k, v); if (this.m.size > 5000) this.m.delete(this.m.keys().next().value); return true; }
  del(k) { return this.m.delete(k); }
  flushAll() { this.m.clear(); }
}
const retryCache = new Cache();

/* guarda as mensagens enviadas: quando o celular de quem recebe não consegue
   descriptografar ("Aguardando mensagem…"), ele pede de novo e o robô reenvia daqui */
const ARQ_MSGS = 'data/mensagens-enviadas.json';
const enviadas = new Map();
try { for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(ARQ_MSGS, 'utf8')))) enviadas.set(k, v); } catch { /* primeiro uso */ }
let tGrava = null;
function guardar(id, message) {
  if (!id || !message) return;
  enviadas.set(id, message);
  while (enviadas.size > 1500) enviadas.delete(enviadas.keys().next().value);
  clearTimeout(tGrava);
  tGrava = setTimeout(() => { try { fs.mkdirSync('data', { recursive: true }); fs.writeFileSync(ARQ_MSGS, JSON.stringify(Object.fromEntries(enviadas))); } catch { /* ok */ } }, 1000);
}

let sock = null;
let pronto = false;
let aoReceber = async () => {};
let aoProprio = () => {};
const enviadasPeloRobo = new Set();
const enviandoPara = new Set();

let ultimoQR = '';
export const qrAtual = () => (pronto ? '' : ultimoQR);
export const conectado = () => pronto;
/* número do chip conectado nesta porta (só dígitos), para o app saber por qual chip a conversa anda */
export const numeroConectado = () => (pronto && sock?.user?.id ? String(sock.user.id).split('@')[0].split(':')[0] : '');
/* jid do próprio chip (conversa consigo mesmo): o app manda o roteiro para o celular do operador, nunca para lead */
export const meuJid = () => (numeroConectado() ? numeroConectado() + '@s.whatsapp.net' : '');
export function onMensagem(fn) { aoReceber = fn; }
/* mensagens que VOCÊ digitou no celular do chip (o robô para de responder esse lead) */
export function onMinhaMensagem(fn) { aoProprio = fn; }

export async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  const logger = pino({ level: 'silent' });
  sock = makeWASocket({
    version, logger,
    auth: makeCacheableSignalKeyStore ? { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) } : state,
    msgRetryCounterCache: retryCache,
    getMessage: async (key) => enviadas.get(key.id),
    markOnlineOnConnect: false, syncFullHistory: false, browser: ['LeadSite', 'Chrome', '1.0'],
  });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) ultimoQR = qr;
    if (qr) { console.log('\n🌐 Ou abra no navegador: http://localhost:3210/qr'); console.log('\n📱 Escaneie com o WhatsApp do CHIP DE VENDAS (Aparelhos conectados > Conectar aparelho):\n'); qrcode.generate(qr, { small: true }); }
    if (connection === 'open') { pronto = true; console.log('✅ WhatsApp conectado'); }
    if (connection === 'close') {
      pronto = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        // sessão derrubada (ex.: restrição do WhatsApp): guarda a antiga e gera um QR novo em http://localhost:3210/qr
        console.log('⚠️ Sessão encerrada no celular. Gerando QR novo em http://localhost:3210/qr');
        try { fs.renameSync('auth', `auth-antiga-${Date.now()}`); } catch { /* ok */ }
        setTimeout(iniciar, 3000);
        return;
      }
      console.log('🔄 Reconectando…', code, lastDisconnect?.error?.message || ''); setTimeout(iniciar, code === 405 ? 30000 : 5000);
    }
  });
  sock.ev.on('messaging-history.set', ({ messages, syncType }) => { console.log('[histórico] chegaram', messages?.length, 'mensagens, tipo', syncType, [...new Set((messages || []).map((m) => String(m.key?.remoteJid).slice(-8)))].slice(0, 5).join()); for (const m of messages || []) guardarProprio(m); });
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    for (const m of messages) guardarProprio(m);
    if (type !== 'notify') return;
    for (const m of messages) {
      if (!m.message) continue;
      const jid = m.key.remoteJid || '';
      if (m.key.fromMe) {
        const id = m.key.id;
        const texto = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || '', audio = !!m.message.audioMessage; // script de vendas: o áudio do Yago é o passo 1
        setTimeout(() => { if (!enviadasPeloRobo.has(id) && !enviandoPara.has(jid)) aoProprio({ jid, alt: m.key.remoteJidAlt || '', texto, audio }); }, 4000);
        continue;
      }
      if (jid.endsWith('@g.us') || jid === 'status@broadcast') continue; // ignora grupos e status
      const texto = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || (m.message.audioMessage ? '[áudio]' : m.message.imageMessage ? '[imagem]' : '');
      if (!texto) continue;
      const alt = m.key.remoteJidAlt || m.key.senderPn || '';
      try { await aoReceber({ jid, alt, texto, nome: m.pushName || '' }); } catch (e) { console.error('[wa] erro ao tratar mensagem:', e.message); }
    }
  });
}

/* áudios oficiais (dono, 19/12): o que os dois chips trocam entre si fica guardado em data/audios-recebidos.
   Só a conversa entre os chips da Nexo: áudio de cliente nunca é baixado */
const CHIP2 = String(process.env.CHIP2 || '554588147585');
const DIR_REC = 'data/audios-recebidos';
let jidChip2 = '', lidChip2 = '';
const vistosProprios = new Map();
async function guardarProprio(m) {
  try {
    const ids = [m.key?.remoteJid, m.key?.remoteJidAlt].filter(Boolean);
    if (!m.message || !ids.some((j) => j === jidChip2 || (lidChip2 && j.startsWith(lidChip2)) || j.startsWith(CHIP2 + '@')) || vistosProprios.has(m.key.id)) return;
    const c = lib.normalizeMessageContent(m.message) || {}, a = c.audioMessage;
    const info = { id: m.key.id, de: m.key.fromMe ? 'chip1' : 'chip2', em: new Date(Number(m.messageTimestamp) * 1000).toISOString(), texto: c.conversation || c.extendedTextMessage?.text || '', ...(a ? { segundos: a.seconds, ptt: !!a.ptt, mime: a.mimetype } : {}) };
    vistosProprios.set(m.key.id, info);
    if (!a) return;
    const buf = await lib.downloadMediaMessage(m, 'buffer', {}, { logger: pino({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage });
    fs.mkdirSync(DIR_REC, { recursive: true });
    info.arquivo = `${DIR_REC}/${info.em.replace(/[:.]/g, '-')}_${info.de}.ogg`;
    fs.writeFileSync(info.arquivo, buf); info.bytes = buf.length;
  } catch (e) { const i = vistosProprios.get(m.key?.id); if (i) i.erro = e.message; }
}
export const proprios = () => [...vistosProprios.values()].sort((a, b) => a.em.localeCompare(b.em));
/* pede ao celular as últimas mensagens da conversa entre os dois chips (precisa de uma mensagem como ponto de partida) */
export async function buscarProprios(id, em) {
  if (!pronto) throw new Error('WhatsApp desconectado');
  const jid = await jidDoNumero(CHIP2); if (!jid) throw new Error('chip 2 não encontrado');
  jidChip2 = jid;
  try { lidChip2 = String(await sock.signalRepository.lidMapping.getLIDForPN(jid) || '').split('@')[0].split(':')[0]; } catch { /* segue pelo número */ }
  for (const r of [lidChip2 && lidChip2 + '@lid', jid].filter(Boolean)) await sock.fetchMessageHistory(50, { remoteJid: r, fromMe: true, id }, Date.parse(em));
  return { temLid: !!lidChip2 };
}

/* número existe no WhatsApp? devolve o jid correto (resolve o 9º dígito) */
export async function jidDoNumero(wa) {
  try {
    const [r] = await sock.onWhatsApp(wa);
    return r?.exists ? r.jid : null;
  } catch { return null; }
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/* envia como uma pessoa: "digitando…" proporcional ao tamanho do texto */
/* áudio gravado pelo usuário. .ogg/.opus chega como mensagem de voz; outros formatos, como arquivo de áudio */
export async function enviarAudio(jid, arquivo) {
  if (!pronto) throw new Error('WhatsApp desconectado');
  const voz = /\.(ogg|opus)$/i.test(arquivo), audio = fs.readFileSync(arquivo);
  await sock.sendPresenceUpdate('recording', jid);
  await espera(6000 + Math.random() * 6000);
  await sock.sendPresenceUpdate('paused', jid);
  enviandoPara.add(jid);
  try {
    const r = await sock.sendMessage(jid, { audio, ptt: voz, mimetype: voz ? 'audio/ogg; codecs=opus' : /\.mp3$/i.test(arquivo) ? 'audio/mpeg' : 'audio/mp4' });
    if (r?.key?.id) { enviadasPeloRobo.add(r.key.id); guardar(r.key.id, r.message); }
  } finally { setTimeout(() => enviandoPara.delete(jid), 6000); }
}
/* vídeo curto que toca em repetição, como GIF (prévia em movimento). Sem "digitando": quem chama decide o momento */
export async function enviarVideo(jid, arquivo, legenda = '') {
  if (!pronto) throw new Error('WhatsApp desconectado');
  enviandoPara.add(jid);
  try {
    const r = await sock.sendMessage(jid, { video: fs.readFileSync(arquivo), gifPlayback: true, mimetype: 'video/mp4', ...(legenda ? { caption: legenda } : {}) });
    if (r?.key?.id) { enviadasPeloRobo.add(r.key.id); guardar(r.key.id, r.message); }
  } finally { setTimeout(() => enviandoPara.delete(jid), 6000); }
}
export async function enviar(jid, texto) {
  if (!pronto) throw new Error('WhatsApp desconectado');
  try { await sock.presenceSubscribe(jid); } catch { /* ok */ }
  await sock.sendPresenceUpdate('composing', jid);
  await espera(Math.min(14000, 2500 + texto.length * 45 + Math.random() * 2500));
  await sock.sendPresenceUpdate('paused', jid);
  enviandoPara.add(jid);
  try {
    const r = await sock.sendMessage(jid, { text: texto });
    if (r?.key?.id) { enviadasPeloRobo.add(r.key.id); guardar(r.key.id, r.message); }
    return r?.key?.remoteJid || jid;
  } finally { setTimeout(() => enviandoPara.delete(jid), 6000); }
}
