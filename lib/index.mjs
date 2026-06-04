export class ExponencialAgentShield {
  constructor({ token, baseUrl = "https://exponencialadm.net" } = {}) {
    this.token = token || "";
    this.baseUrl = String(baseUrl).replace(/\/+$/, "");
  }

  static signup(body, { baseUrl = "https://exponencialadm.net" } = {}) {
    return new ExponencialAgentShield({ baseUrl }).request("/api/guard/signup", {
      method: "POST",
      body,
      auth: false,
    });
  }

  async request(path, { method = "GET", body, auth = true } = {}) {
    if (auth && !this.token) throw new Error("ExponencialAgentShield requires token");
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: {
        ...(auth ? { authorization: `Bearer ${this.token}` } : {}),
        "content-type": "application/json",
      },
      body: body == null ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    if (!res.ok) {
      const err = new Error(data.error || `agent-shield-http-${res.status}`);
      err.status = res.status;
      err.body = data;
      throw err;
    }
    return data;
  }

  getOrg() {
    return this.request("/api/guard/org");
  }

  updateOrg(organization) {
    return this.request("/api/guard/org", {
      method: "PATCH",
      body: { organization },
    });
  }

  listApiKeys() {
    return this.request("/api/guard/api-keys");
  }

  createApiKey({ label = "agent-shield-key", scopes } = {}) {
    return this.request("/api/guard/api-keys", {
      method: "POST",
      body: { label, scopes },
    });
  }

  updateApiKey(apiKeyId, { label, active, status, scopes, confirmLastKey = false } = {}) {
    return this.request(`/api/guard/api-keys/${encodeURIComponent(apiKeyId)}`, {
      method: "PATCH",
      body: { label, active, status, scopes, confirmLastKey },
    });
  }

  deactivateApiKey(apiKeyId, { confirmLastKey = false } = {}) {
    const qs = confirmLastKey ? "?confirmLastKey=true" : "";
    return this.request(`/api/guard/api-keys/${encodeURIComponent(apiKeyId)}${qs}`, {
      method: "DELETE",
    });
  }

  screen({ text, mode = "block", allowedTopics = "", metadata = {}, externalId = "" }) {
    return this.request("/api/guard/screen", {
      method: "POST",
      body: { text, mode, allowedTopics, metadata, externalId },
    });
  }

  feedback(resultId, { outcome, helpful, verdictCorrect, notes = "" }) {
    return this.request(`/api/guard/results/${encodeURIComponent(resultId)}/feedback`, {
      method: "POST",
      body: { outcome, helpful, verdictCorrect, notes },
    });
  }

  getResult(resultId) {
    return this.request(`/api/guard/results/${encodeURIComponent(resultId)}`);
  }

  batch({ items, scheduleAt = "", runAfter = "" }) {
    return this.request("/api/guard/batch", {
      method: "POST",
      body: { items, scheduleAt, runAfter },
    });
  }

  getBatch(jobId) {
    return this.request(`/api/guard/batch/${encodeURIComponent(jobId)}`);
  }

  requestQuota({ syncDaily, batchDaily, batchMaxItems, reason = "", contactEmail = "" }) {
    return this.request("/api/guard/quota/request", {
      method: "POST",
      body: { syncDaily, batchDaily, batchMaxItems, reason, contactEmail },
    });
  }

  stats({ days = 30, apiKeyId = "" } = {}) {
    const qs = new URLSearchParams({ days: String(days) });
    if (apiKeyId) qs.set("apiKeyId", apiKeyId);
    return this.request(`/api/guard/stats?${qs.toString()}`);
  }

  billing({ days = 30 } = {}) {
    const qs = new URLSearchParams({ days: String(days) });
    return this.request(`/api/guard/billing?${qs.toString()}`);
  }
}

export default ExponencialAgentShield;
