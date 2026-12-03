// Calendar dates as 'YYYY-MM-DD' in local time – the one format every stored record uses
export const pad = n => String(n).padStart(2, '0')
/** @param {Date} d */
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
