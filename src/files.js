// Hand a file to the user: the system share sheet when the device can share files (iPhone, the store app),
// else a download. One place, so the store app can swap in its own file saving later.
/** @param {BlobPart} data @param {string} name @param {string} type @returns {Promise<'shared'|'cancel'|'downloaded'>} */
export async function saveFile(data, name, type) {
  try {
    const f = new File([data], name, { type })
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancel' }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return 'downloaded'
}
