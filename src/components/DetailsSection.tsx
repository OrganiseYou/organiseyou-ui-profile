import { MessageBox, SubmitButton, TextField } from '@organiseyou/ui';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { isProfileLanguage, PROFILE_LANGUAGES } from '../hooks/languages.js';
import { useProfileText } from '../hooks/texts.js';
import type { ProfileUser } from '../hooks/store.js';
import { useProfileDetails } from '../hooks/use-profile-details.js';
import { LanguageField } from './LanguageField.js';
import { COLUMN, ProfileHeading, StatusRegion, useAriaDisabled, WRAP } from './shared.js';

export interface SectionProps {
  user: ProfileUser;
  /** The level of this section's heading. */
  level: number;
  /** Nothing can be changed: the values are drawn as text. */
  readOnly: boolean;
}

export interface DetailsSectionProps extends SectionProps {
  onSaved: (user: ProfileUser) => void;
  onLocaleSaved: (locale: string) => void;
}

/** 3.2: name and language. */
export function DetailsSection({
  user,
  level,
  readOnly,
  onSaved,
  onLocaleSaved,
}: DetailsSectionProps) {
  const { t } = useProfileText();
  const headingId = useId();
  const title = (
    <ProfileHeading level={level} id={headingId}>
      {t('profile.details.title')}
    </ProfileHeading>
  );

  if (readOnly) {
    const language = PROFILE_LANGUAGES.find((entry) => entry.code === user.locale);
    return (
      <section aria-labelledby={headingId} style={COLUMN}>
        {title}
        <dl style={{ ...COLUMN, margin: 0, gap: '0.5rem' }}>
          <div>
            <dt style={{ fontWeight: 500 }}>{t('profile.details.name')}</dt>
            <dd style={{ ...WRAP, marginInlineStart: 0 }}>{user.name}</dd>
          </div>
          <div>
            <dt style={{ fontWeight: 500 }}>{t('profile.details.language')}</dt>
            <dd
              style={{ ...WRAP, marginInlineStart: 0 }}
              {...(language === undefined ? {} : { lang: language.code })}
            >
              {language?.name ?? t('profile.details.language_not_chosen')}
            </dd>
          </div>
        </dl>
      </section>
    );
  }
  return (
    <DetailsForm
      user={user}
      headingId={headingId}
      title={title}
      onSaved={onSaved}
      onLocaleSaved={onLocaleSaved}
    />
  );
}

function DetailsForm({
  user,
  headingId,
  title,
  onSaved,
  onLocaleSaved,
}: Pick<DetailsSectionProps, 'user' | 'onSaved' | 'onLocaleSaved'> & {
  headingId: string;
  title: React.ReactNode;
}) {
  const { t } = useProfileText();
  const details = useProfileDetails({ onSaved, onLocaleSaved });
  const [name, setName] = useState(user.name);
  const [locale, setLocale] = useState(isProfileLanguage(user.locale) ? user.locale : '');
  const form = useRef<HTMLFormElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const languageField = useRef<HTMLSelectElement>(null);
  const waiting = details.waitSeconds > 0;
  useAriaDisabled(form, waiting);

  // A problem with one field: focus goes to the first field with a problem
  const { fieldErrors, errorKey } = details;
  const nameProblem = fieldErrors.name !== undefined;
  const localeProblem = fieldErrors.locale !== undefined;
  useEffect(() => {
    if (nameProblem) nameField.current?.focus();
    else if (localeProblem) languageField.current?.focus();
  }, [nameProblem, localeProblem, errorKey]);

  const busy = details.status === 'saving';
  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const saved = await details.save({ name, locale });
    // The name as it is kept (trimmed); a language that was saved is not "not chosen" any more
    if (saved) setName(name.trim());
  }

  const error = details.error;
  return (
    <section aria-labelledby={headingId} style={COLUMN}>
      {title}
      {error === undefined ? null : (
        <MessageBox kind="refusal" focusKey={errorKey}>
          {error.text}
        </MessageBox>
      )}
      <StatusRegion>
        {details.status === 'saved'
          ? t('profile.details.saved')
          : details.status === 'unchanged'
            ? t('profile.details.nothing_changed')
            : details.waitEnded && error === undefined
              ? t('profile.errors.rate_limited_over')
              : undefined}
      </StatusRegion>
      <form
        ref={form}
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <div style={COLUMN}>
          <TextField
            ref={nameField}
            label={t('profile.details.name')}
            value={name}
            onChange={(value) => {
              if (!busy) setName(value);
            }}
            name="name"
            autoComplete="name"
            maxLength={255}
            required
            {...(fieldErrors.name === undefined ? {} : { error: fieldErrors.name.text })}
          />
          <LanguageField
            ref={languageField}
            label={t('profile.details.language')}
            hint={t('profile.details.language_hint')}
            value={locale}
            onChange={(value) => {
              if (!busy) setLocale(value);
            }}
            name="locale"
            {...(isProfileLanguage(user.locale)
              ? {}
              : { notChosen: t('profile.details.language_not_chosen') })}
            {...(fieldErrors.locale === undefined ? {} : { error: fieldErrors.locale.text })}
          />
          <SubmitButton busy={busy} busyText={t('profile.details.submitting')}>
            {t('profile.details.submit')}
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}
