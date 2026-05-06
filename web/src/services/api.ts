export async function postFile(endpoint: string, file: File) {
  const form = new FormData();
  form.append('file', file);

  const resp = await fetch(endpoint, {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) throw new Error('Upload failed');
  // if endpoint returns JSON
  const contentType = resp.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return resp.json();
  // else return blob (for file download)
  const blob = await resp.blob();
  return blob;
}
