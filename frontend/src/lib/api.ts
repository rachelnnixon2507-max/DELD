const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

async function requestJson<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
      ...options,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const apiClient = {
  checkHealth: () => requestJson<{ status: string; llm_configured: boolean }>('/health'),
  getHardwareStatus: () =>
    requestJson<{ probe_connected: boolean; camera_stream_connected: boolean; mode: string; message: string }>(
      '/livelab/hardware-status'
    ),
  inspectPhoto: async (file: File, expectedIcPart: string) => {
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('expected_ic_part', expectedIcPart);
      const res = await fetch(`${API_BASE}/livelab/inspect-photo`, { method: 'POST', body: form });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};
