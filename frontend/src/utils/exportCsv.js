/**
 * Download an array of objects as a CSV file.
 * @param {string} filename   - e.g. "laporan-stok-2025-06.csv"
 * @param {Array<{label:string, key:string|function}>} columns
 * @param {Array<object>} rows
 */
export function exportCsv(filename, columns, rows) {
  const escape = v => {
    const str = v == null ? '' : String(v)
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str
  }

  const header = columns.map(c => escape(c.label)).join(',')
  const body = rows.map((row, i) =>
    columns.map(c => {
      const val = typeof c.key === 'function' ? c.key(row, i) : row[c.key]
      return escape(val)
    }).join(',')
  ).join('\r\n')

  const csv = '﻿' + header + '\r\n' + body  // BOM for Excel UTF-8

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
