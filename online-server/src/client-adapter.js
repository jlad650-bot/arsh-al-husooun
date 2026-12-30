/**
 * عرش الحصون — Frontend Online Client Adapter (ArshOnlineClient)
 * جاهز للربط المباشر داخل game.js عند تفعيل السيرفر الرسمي على Cloudflare.
 * لا يُغيّر أي ملفات في /workspace/arsh-al-husooun/ في هذه المرحلة.
 */

export class ArshOnlineClient {
  constructor(options = {}) {
    this.baseUrl = String(options.baseUrl || '').replace(/\/+$/, '');
    this.token = options.token || null;
    this.worldSocket = null;
    this.chatSocket = null;
    this.listeners = new Map();
    this.reconnectMs = 2500;
    this._closed = false;
  }

  on(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
    return () => this.listeners.get(event)?.delete(handler);
  }

  _emit(event, payload) {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const fn of handlers) {
      try { fn(payload); } catch (_) {}
    }
  }

  async _request(path, { method = 'GET', body = null } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok && data.ok !== false) data.ok = false;
    return data;
  }

  async loginAsGuest(displayName) {
    const data = await this._request('/api/auth/guest', { method: 'POST', body: { displayName } });
    if (data.ok && data.token) this.token = data.token;
    return data;
  }

  getSnapshot() {
    return this._request('/api/world/snapshot');
  }

  upgradeCastle(castleId) {
    return this._request('/api/action/upgrade', { method: 'POST', body: { castleId } });
  }

  collectTax() {
    return this._request('/api/action/tax', { method: 'POST', body: {} });
  }

  attack({ fromCastleId, toCastleId, troops, bridgeIds = [], bridgeWaypoints = [] }) {
    return this._request('/api/action/attack', {
      method: 'POST',
      body: { fromCastleId, toCastleId, troops, bridgeIds, bridgeWaypoints },
    });
  }

  scout({ fromCastleId, toCastleId, bridgeIds = [], bridgeWaypoints = [] }) {
    return this._request('/api/action/scout', {
      method: 'POST',
      body: { fromCastleId, toCastleId, bridgeIds, bridgeWaypoints },
    });
  }

  upgradeGear(gearId) {
    return this._request('/api/action/gear-upgrade', { method: 'POST', body: { gearId } });
  }

  getLeaderboard() {
    return this._request('/api/leaderboard');
  }

  createGuild(payload) {
    return this._request('/api/guilds/create', { method: 'POST', body: payload });
  }

  joinGuild(guildId) {
    return this._request('/api/guilds/join', { method: 'POST', body: { guildId } });
  }

  leaveGuild() {
    return this._request('/api/guilds/leave', { method: 'POST', body: {} });
  }

  getChatHistory(scope = 'global', guildId = null, limit = 50) {
    const qs = new URLSearchParams({ scope, limit: String(limit) });
    if (guildId) qs.set('guildId', guildId);
    return this._request(`/api/chat/history?${qs.toString()}`);
  }

  sendChatHttp(scope, text, guildId = null) {
    return this._request('/api/chat/send', { method: 'POST', body: { scope, guildId, text } });
  }

  _wsUrl(params) {
    const wsBase = this.baseUrl.replace(/^http/i, 'ws');
    const qs = new URLSearchParams({ ...params, token: this.token || '' });
    return `${wsBase}/ws?${qs.toString()}`;
  }

  connectWorld() {
    if (!this.token || typeof WebSocket === 'undefined') return null;
    this._closed = false;
    const ws = new WebSocket(this._wsUrl({ channel: 'world' }));
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        this._emit(msg.type || 'world.event', msg);
      } catch (_) {}
    };
    ws.onclose = () => {
      if (!this._closed) setTimeout(() => this.connectWorld(), this.reconnectMs);
    };
    this.worldSocket = ws;
    return ws;
  }

  connectChat(scope = 'global', guildId = null) {
    if (!this.token || typeof WebSocket === 'undefined') return null;
    const params = { channel: 'chat', scope };
    if (guildId) params.guildId = guildId;
    const ws = new WebSocket(this._wsUrl(params));
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        this._emit(msg.type || 'chat.event', msg);
      } catch (_) {}
    };
    this.chatSocket = ws;
    return ws;
  }

  sendChatMessage(text) {
    if (this.chatSocket && this.chatSocket.readyState === 1) {
      this.chatSocket.send(JSON.stringify({ type: 'chat.send', text }));
      return true;
    }
    return false;
  }

  disconnect() {
    this._closed = true;
    this.worldSocket?.close();
    this.chatSocket?.close();
    this.worldSocket = null;
    this.chatSocket = null;
  }
}

if (typeof globalThis !== 'undefined') {
  globalThis.ArshOnlineClient = ArshOnlineClient;
}
