// Calendar dates as 'YYYY-MM-DD' in local time – the one format every stored record uses
export const pad = n => String(n).padStart(2, '0')
/** @param {Date} d */
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
/** the Monday of a day's week (weeks are Mon–Sun everywhere): 'YYYY-MM-DD' or a Date → 'YYYY-MM-DD'
 * @param {string | Date} [d] */
export const mondayOf = (d = new Date()) => { const x = typeof d === 'string' ? new Date(d + 'T12:00') : new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return iso(x) }
