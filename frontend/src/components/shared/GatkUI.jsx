/**
 * GatkUI — design-token-aligned primitives shared across admin/staff pages.
 * These match the GATK Admin HTML prototype button/input/select/toolbar styles.
 */

import { Search } from 'lucide-react'

// ── Buttons ──────────────────────────────────────────────────

export function BtnPrimary({ onClick, children, type = 'button', disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        height: '40px', padding: '0 16px', borderRadius: '10px', border: 'none',
        background: disabled ? '#98a2b3' : '#2563eb', color: '#fff',
        fontSize: '13.5px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        whiteSpace: 'nowrap', transition: 'background .15s', fontFamily: 'inherit',
        boxShadow: '0 1px 2px rgba(37,99,235,.25)',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = '#1d4fd7')}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = '#2563eb')}
    >
      {children}
    </button>
  )
}

export function BtnDark({ onClick, children, type = 'button', disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        height: '40px', padding: '0 16px', borderRadius: '10px', border: 'none',
        background: disabled ? '#98a2b3' : '#0e1726', color: '#fff',
        fontSize: '13.5px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        whiteSpace: 'nowrap', transition: 'background .15s', fontFamily: 'inherit',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = '#1f2b41')}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = '#0e1726')}
    >
      {children}
    </button>
  )
}

export function BtnOutline({ onClick, children, type = 'button', disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
        height: '33px', padding: '0 12px', borderRadius: '8px',
        border: '1px solid #e4e8ee', background: '#fff', color: '#3c4658',
        fontSize: '12.5px', fontWeight: 500, cursor: disabled ? 'not-allowed' : 'pointer',
        whiteSpace: 'nowrap', transition: 'background .14s, border-color .14s',
        fontFamily: 'inherit', opacity: disabled ? 0.5 : 1,
      }}
      onMouseEnter={e => !disabled && Object.assign(e.currentTarget.style, { background: '#f7f9fb', borderColor: '#d6dce5' })}
      onMouseLeave={e => !disabled && Object.assign(e.currentTarget.style, { background: '#fff', borderColor: '#e4e8ee' })}
    >
      {children}
    </button>
  )
}

export function BtnDanger({ onClick, children, type = 'button', disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
        height: '33px', padding: '0 12px', borderRadius: '8px',
        border: '1px solid #f4c2b8', background: '#fff', color: '#c0341b',
        fontSize: '12.5px', fontWeight: 500, cursor: disabled ? 'not-allowed' : 'pointer',
        whiteSpace: 'nowrap', transition: 'background .14s, border-color .14s',
        fontFamily: 'inherit', opacity: disabled ? 0.5 : 1,
      }}
      onMouseEnter={e => !disabled && Object.assign(e.currentTarget.style, { background: '#fce4df', borderColor: '#c0341b' })}
      onMouseLeave={e => !disabled && Object.assign(e.currentTarget.style, { background: '#fff', borderColor: '#f4c2b8' })}
    >
      {children}
    </button>
  )
}

export function BtnSuccess({ onClick, children, type = 'button', disabled }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
        height: '33px', padding: '0 12px', borderRadius: '8px',
        border: '1px solid #b7e3c4', background: '#fff', color: '#15803d',
        fontSize: '12.5px', fontWeight: 500, cursor: disabled ? 'not-allowed' : 'pointer',
        whiteSpace: 'nowrap', transition: 'background .14s', fontFamily: 'inherit',
        opacity: disabled ? 0.5 : 1,
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = '#dcf3e3')}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = '#fff')}
    >
      {children}
    </button>
  )
}

// ── Card ─────────────────────────────────────────────────────

export function Card({ children, style }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e4e8ee',
      borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
      ...style,
    }}>
      {children}
    </div>
  )
}

export function CardHead({ title, sub, right }) {
  return (
    <div style={{
      padding: '18px 22px', borderBottom: '1px solid #eef1f5',
      display: 'flex', alignItems: 'flex-start', gap: '14px',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>{title}</h3>
        {sub && <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>{sub}</p>}
      </div>
      {right && <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>{right}</div>}
    </div>
  )
}

// ── Form inputs ───────────────────────────────────────────────

export function GatkInput({ value, onChange, placeholder, type = 'text', style, id, name }) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      style={{
        height: '42px', padding: '0 13px', borderRadius: '10px',
        border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
        fontSize: '13.5px', width: '100%', outline: 'none',
        transition: 'border-color .14s, box-shadow .14s',
        fontFamily: 'inherit',
        ...style,
      }}
      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
      onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
    />
  )
}

export function GatkSelect({ value, onChange, children, style, id }) {
  return (
    <select
      id={id}
      value={value}
      onChange={onChange}
      style={{
        height: '42px', padding: '0 36px 0 13px', borderRadius: '10px',
        border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
        fontSize: '13.5px', width: '100%', outline: 'none', appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
        transition: 'border-color .14s, box-shadow .14s',
        fontFamily: 'inherit', cursor: 'pointer',
        ...style,
      }}
      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
      onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
    >
      {children}
    </select>
  )
}

// ── Toolbar (search + optional selects) ──────────────────────

export function Toolbar({ searchValue, onSearchChange, searchPlaceholder = 'Cari…', children }) {
  return (
    <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '420px' }}>
        <Search size={17} style={{
          position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)',
          color: '#98a2b3', pointerEvents: 'none',
        }} />
        <input
          type="search"
          value={searchValue}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          style={{
            height: '42px', padding: '0 13px 0 39px', borderRadius: '10px',
            border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
            fontSize: '13.5px', width: '100%', outline: 'none',
            transition: 'border-color .14s, box-shadow .14s',
            fontFamily: 'inherit',
          }}
          onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
          onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
        />
      </div>
      {children}
    </div>
  )
}

export function FilterSelect({ value, onChange, children, style }) {
  return (
    <select
      value={value}
      onChange={onChange}
      style={{
        height: '42px', padding: '0 36px 0 13px', borderRadius: '10px',
        border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
        fontSize: '13.5px', minWidth: '150px', outline: 'none', appearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
        transition: 'border-color .14s',
        fontFamily: 'inherit', cursor: 'pointer',
        ...style,
      }}
      onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
      onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
    >
      {children}
    </select>
  )
}

// ── Code pill ────────────────────────────────────────────────

export function CodePill({ children }) {
  return (
    <span style={{
      fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '12.5px',
      color: '#1c46c4', background: '#e7eefe',
      padding: '3px 8px', borderRadius: '6px', display: 'inline-block',
    }}>
      {children}
    </span>
  )
}

// ── Stepper ───────────────────────────────────────────────────
// Matches prototype exactly: single outer border (radius 9px, overflow hidden),
// buttons 34×36 with no individual border, input 48×36 with left+right borders only.

export function Stepper({ value, min = 1, max, onChange }) {
  const atMin = value <= min
  const atMax = max !== undefined && value >= max
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center',
      border: '1px solid #e4e8ee', borderRadius: '9px', overflow: 'hidden',
    }}>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={atMin}
        style={{
          width: '34px', height: '36px', border: 0,
          background: '#fff', color: '#3c4658',
          fontSize: '17px', fontWeight: 600, lineHeight: 1,
          cursor: atMin ? 'not-allowed' : 'pointer',
          opacity: atMin ? 0.4 : 1,
          transition: 'background .14s',
          flexShrink: 0,
        }}
        onMouseEnter={e => { if (!atMin) e.currentTarget.style.background = '#f7f9fb' }}
        onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
      >
        −
      </button>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={e => {
          const n = parseInt(e.target.value, 10)
          if (!isNaN(n)) onChange(Math.max(min, max !== undefined ? Math.min(max, n) : n))
        }}
        style={{
          width: '48px', height: '36px',
          border: 0,
          borderLeft: '1px solid #e4e8ee',
          borderRight: '1px solid #e4e8ee',
          textAlign: 'center',
          fontFamily: "'JetBrains Mono', monospace",
          fontWeight: 600, fontSize: '13px',
          background: '#fff', color: '#0e1726',
          outline: 'none',
          /* hide number spinners */
          MozAppearance: 'textfield',
        }}
        onWheel={e => e.currentTarget.blur()}
      />
      <button
        type="button"
        onClick={() => onChange(max !== undefined ? Math.min(max, value + 1) : value + 1)}
        disabled={atMax}
        style={{
          width: '34px', height: '36px', border: 0,
          background: '#fff', color: '#3c4658',
          fontSize: '17px', fontWeight: 600, lineHeight: 1,
          cursor: atMax ? 'not-allowed' : 'pointer',
          opacity: atMax ? 0.4 : 1,
          transition: 'background .14s',
          flexShrink: 0,
        }}
        onMouseEnter={e => { if (!atMax) e.currentTarget.style.background = '#f7f9fb' }}
        onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
      >
        +
      </button>
    </div>
  )
}
