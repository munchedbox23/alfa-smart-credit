// Общий клиент для скриптов проверки: вход по демо-паролю и вызовы API с куки сессии.
export const BASE = (process.env.BASE_URL ?? "http://localhost:8081").replace(/\/$/, "");
export const PASSWORD = process.env.DEMO_PASSWORD ?? "demo1234";
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sessions = new Map();

export async function login(phone) {
  if (sessions.has(phone)) return sessions.get(phone);
  const doc = await (await fetch(`${BASE}/api/v1/documents/privacy`)).json();
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      phone,
      password: PASSWORD,
      remember: false,
      consent: { document_type: doc.type, document_version: doc.version },
    }),
  });
  if (!res.ok) throw new Error(`вход ${phone}: HTTP ${res.status}`);
  const cookie = res.headers.getSetCookie().find((c) => c.startsWith("alfa_session=")).split(";")[0];
  const user = {
    call: async (path, method = "GET", body) => {
      const r = await fetch(`${BASE}/api/v1${path}`, {
        method,
        headers: { "Content-Type": "application/json", Origin: BASE, Cookie: cookie },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: r.status, body: await r.json().catch(() => ({})) };
    },
  };
  sessions.set(phone, user);
  return user;
}
