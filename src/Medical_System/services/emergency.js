import { emergencyConfig } from "./firebaseConfig";

export async function sendEmergencySMS(to, body) {
  const url = emergencyConfig?.smsApiUrl;
  if (!url) throw new Error("SMS API not configured");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(emergencyConfig?.smsApiKey ? { Authorization: `Bearer ${emergencyConfig.smsApiKey}` } : {}),
    },
    body: JSON.stringify({ to, body }),
  });
  if (!res.ok) throw new Error(`SMS API failed: ${res.status}`);
  return await res.json().catch(() => ({}));
}
