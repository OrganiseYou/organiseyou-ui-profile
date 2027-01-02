import { useId, type CSSProperties, type Ref } from 'react';
import { PROFILE_LANGUAGES } from '../hooks/languages.js';

export interface LanguageFieldProps {
  label: string;
  hint: string;
  error?: string | undefined;
  /** The chosen language's code, or `''` for none. */
  value: string;
  onChange: (value: string) => void;
  /** The entry for an account without a language; it shows only while the account has none. */
  notChosen?: string | undefined;
  name?: string;
  ref?: Ref<HTMLSelectElement>;
}

const SELECT: CSSProperties = {
  width: '100%',
  minHeight: '2.5rem',
  boxSizing: 'border-box',
  padding: '0.5rem 0.75rem',
  font: 'inherit',
  color: 'var(--color-text-primary, inherit)',
  background: 'var(--color-background-surface, transparent)',
  border: '1px solid var(--color-border-control, currentColor)',
  borderRadius: 'var(--radius-element, 8px)',
};

/**
 * The account's language: a native `<select>`, so that each option can say which language it is written in (`lang`, so a
 * screen reader says it right: WCAG 3.1.2) and a phone shows its own picker. The seven languages by their own names, in
 * the server's order. The display language of the page is not chosen here: this is the person's account language.
 */
export function LanguageField({
  label,
  hint,
  error,
  value,
  onChange,
  notChosen,
  name,
  ref,
}: LanguageFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
      <label htmlFor={id} style={{ fontWeight: 500 }}>
        {label}
      </label>
      <select
        id={id}
        ref={ref}
        {...(name === undefined ? {} : { name })}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        aria-describedby={error === undefined ? hintId : `${hintId} ${errorId}`}
        aria-invalid={error === undefined ? undefined : true}
        style={SELECT}
      >
        {notChosen === undefined ? null : <option value="">{notChosen}</option>}
        {PROFILE_LANGUAGES.map((language) => (
          <option key={language.code} value={language.code} lang={language.code}>
            {language.name}
          </option>
        ))}
      </select>
      <p
        id={hintId}
        style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-secondary, inherit)' }}
      >
        {hint}
      </p>
      {error === undefined ? null : (
        <p
          id={errorId}
          style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-error, inherit)' }}
        >
          {error}
        </p>
      )}
    </div>
  );
}
