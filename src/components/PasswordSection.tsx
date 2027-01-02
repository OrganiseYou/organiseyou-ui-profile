import { MessageBox, PasswordField, SubmitButton } from '@organiseyou/ui';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useProfileText } from '../hooks/texts.js';
import { usePasswordChange } from '../hooks/use-password-change.js';
import type { ProfileUser } from '../hooks/store.js';
import type { SectionProps } from './DetailsSection.js';
import {
  ActionButton,
  COLUMN,
  ProfileHeading,
  ROW,
  StatusRegion,
  useAriaDisabled,
  useDescribedBy,
  WRAP,
  type ActionButtonHandle,
} from './shared.js';

export interface PasswordSectionProps extends SectionProps {
  onChanged: (user: ProfileUser) => void;
}

/** 3.6 and 3.7: the password. */
export function PasswordSection({ user, level, readOnly, onChanged }: PasswordSectionProps) {
  const { t } = useProfileText();
  const headingId = useId();
  const formId = useId();
  const consequenceId = useId();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [fresh, setFresh] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const currentField = useRef<HTMLInputElement>(null);
  const freshField = useRef<HTMLInputElement>(null);
  const changeButton = useRef<ActionButtonHandle>(null);
  const [returnFocus, setReturnFocus] = useState(0);
  const [wrongSeen, setWrongSeen] = useState(0);
  const change = usePasswordChange({
    onChanged: () => {
      onChanged(user);
    },
  });
  useAriaDisabled(form, change.waitSeconds > 0);
  useDescribedBy(form, open ? consequenceId : undefined);

  useEffect(() => {
    if (open) currentField.current?.focus();
  }, [open]);
  useEffect(() => {
    if (returnFocus > 0) changeButton.current?.focus();
  }, [returnFocus]);

  // A problem with one field: focus goes to the first field with a problem
  const { fieldErrors, errorKey } = change;
  const currentProblem = fieldErrors.currentPassword !== undefined;
  const freshProblem = fieldErrors.newPassword !== undefined;
  useEffect(() => {
    if (!open) return;
    if (currentProblem) currentField.current?.focus();
    else if (freshProblem) freshField.current?.focus();
  }, [open, currentProblem, freshProblem, errorKey]);

  // The field is emptied after a wrong answer, so the next try starts clean and a password manager can fill it again
  const wrong = fieldErrors.currentPassword?.code === 'current_password_wrong';
  if (wrong && wrongSeen !== errorKey) {
    setWrongSeen(errorKey);
    setCurrent('');
  }

  const title = (
    <ProfileHeading level={level} id={headingId}>
      {t('profile.password.title')}
    </ProfileHeading>
  );
  if (readOnly) return null;

  const error = change.error;
  const noPasswordBox = error?.code === 'no_password';
  const box =
    error === undefined ? null : (
      <MessageBox kind="refusal" focusKey={errorKey}>
        {error.text}
      </MessageBox>
    );
  if (!user.hasPassword) {
    return (
      <section aria-labelledby={headingId} style={COLUMN}>
        {title}
        {box}
        {noPasswordBox ? null : <p style={WRAP}>{t('profile.no_password.text')}</p>}
      </section>
    );
  }

  const showForm = open && !noPasswordBox;
  const busy = change.status === 'saving';
  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await change.save({ currentPassword: current, newPassword: fresh });
    if (ok) {
      // The form is removed, which lets the browser offer to save the new password
      setCurrent('');
      setFresh('');
      setOpen(false);
      setReturnFocus((count) => count + 1);
    }
  }

  const notice =
    change.status === 'saved'
      ? t('profile.password.saved', { email: user.email })
      : change.waitEnded && error === undefined
        ? t('profile.errors.rate_limited_over')
        : undefined;

  return (
    <section aria-labelledby={headingId} style={COLUMN}>
      {title}
      {box}
      <StatusRegion>{notice}</StatusRegion>
      {showForm ? (
        <form
          id={formId}
          ref={form}
          noValidate
          onSubmit={(event) => {
            void submit(event);
          }}
        >
          <input
            type="email"
            name="username"
            autoComplete="username"
            value={user.email}
            readOnly
            hidden
          />
          <div style={COLUMN}>
            <PasswordField
              ref={currentField}
              label={t('profile.password.current')}
              value={current}
              onChange={(value) => {
                if (!busy) setCurrent(value);
              }}
              name="current-password"
              autoComplete="current-password"
              required
              toggleLabel={t('profile.common.show_password')}
              {...(fieldErrors.currentPassword === undefined
                ? {}
                : { error: fieldErrors.currentPassword.text })}
            />
            <PasswordField
              ref={freshField}
              label={t('profile.password.new')}
              value={fresh}
              onChange={(value) => {
                if (!busy) setFresh(value);
              }}
              name="new-password"
              autoComplete="new-password"
              minLength={8}
              required
              hint={t('profile.password.hint')}
              toggleLabel={t('profile.common.show_password')}
              {...(fieldErrors.newPassword === undefined
                ? {}
                : { error: fieldErrors.newPassword.text })}
            />
            <p id={consequenceId} style={WRAP}>
              {t('profile.password.consequence')}
            </p>
            <SubmitButton busy={busy} busyText={t('profile.password.submitting')}>
              {t('profile.password.submit')}
            </SubmitButton>
            <div style={ROW}>
              <ActionButton
                onClick={() => {
                  change.reset();
                  setOpen(false);
                  setCurrent('');
                  setFresh('');
                  setReturnFocus((count) => count + 1);
                }}
              >
                {t('profile.password.keep')}
              </ActionButton>
            </div>
          </div>
        </form>
      ) : (
        <div style={ROW}>
          <ActionButton
            ref={changeButton}
            expanded={false}
            controls={formId}
            onClick={() => {
              change.reset();
              setCurrent('');
              setFresh('');
              setOpen(true);
            }}
          >
            {t('profile.password.change')}
          </ActionButton>
        </div>
      )}
    </section>
  );
}
