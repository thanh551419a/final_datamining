export async function postFile(endpoint: string, file: File) {
  const form = new FormData();
  form.append('file', file);

  const resp = await fetch(endpoint, {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) throw new Error('Upload failed');
  // return unified shape with status and data
  const contentType = resp.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const json = await resp.json();
    // merge top-level so callers can use res.result or res.message directly
    return { status: resp.status, ...json } as any;
  }
  const blob = await resp.blob();
  return { status: resp.status, data: blob };
}
