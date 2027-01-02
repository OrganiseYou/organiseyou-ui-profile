import { MessageBox, PasswordField, SubmitButton, TextField } from '@organiseyou/ui';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { useProfileText } from '../hooks/texts.js';
import type { ProfileUser } from '../hooks/store.js';
import { useEmailChange } from '../hooks/use-email-change.js';
import { formatMoment } from '../hooks/time.js';
import { emailProblem } from '../hooks/validation.js';
import type { SectionProps } from './DetailsSection.js';
import {
  ActionButton,
  COLUMN,
  ProfileHeading,
  ROW,
  StatusRegion,
  useAriaDisabled,
  WRAP,
  type ActionButtonHandle,
} from './shared.js';

export interface EmailSectionProps extends SectionProps {
  confirmedUrl?: string | undefined;
  onRequested: (user: ProfileUser) => void;
  onCancelled: (user: ProfileUser) => void;
}

/** What the time of a link reads like when the server did not send one: its lifetime, as the design says. */
const LINK_LIFETIME_MS = 60 * 60 * 1000;

/** 3.3 and 3.7: the email address, its change, and what waits for the link. */
export function EmailSection({
  user,
  level,
  readOnly,
  confirmedUrl,
  onRequested,
  onCancelled,
}: EmailSectionProps) {
  const { t, locale } = useProfileText();
  const change = useEmailChange({
    ...(confirmedUrl === undefined ? {} : { confirmedUrl }),
    onRequested,
    onCancelled,
  });
  const headingId = useId();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const changeButton = useRef<ActionButtonHandle>(null);
  const resendButton = useRef<ActionButtonHandle>(null);
  const sentTitle = useRef<HTMLParagraphElement>(null);
  useAriaDisabled(form, change.waitSeconds > 0);

  const title = (
    <ProfileHeading level={level} id={headingId}>
      {t('profile.email.title')}
    </ProfileHeading>
  );
  const current = <p style={WRAP}>{t('profile.email.current', { email: user.email })}</p>;
  const pending = change.pending;
  const sent = change.status === 'sent' && !open;
  const waiting = !open && !sent && pending !== undefined && change.status !== 'cancelled';

  // Focus goes somewhere sensible when the control that had it is gone
  const [returnFocus, setReturnFocus] = useState(0);
  useEffect(() => {
    if (returnFocus === 0) return;
    (changeButton.current ?? resendButton.current)?.focus();
  }, [returnFocus]);
  useEffect(() => {
    if (open) emailField.current?.focus();
  }, [open]);
  useEffect(() => {
    if (sent) sentTitle.current?.focus();
  }, [sent]);

  // A problem with one field: focus goes to the first field with a problem
  const { fieldErrors, errorKey } = change;
  const emailProblemShown = fieldErrors.email !== undefined;
  const passwordProblemShown = fieldErrors.currentPassword !== undefined;
  useEffect(() => {
    if (!open) return;
    if (emailProblemShown) emailField.current?.focus();
    else if (passwordProblemShown) passwordField.current?.focus();
  }, [open, emailProblemShown, passwordProblemShown, errorKey]);

  // The account has no password after all: the form closes, and the box says what to do
  const noPasswordBox = change.error?.code === 'no_password';
  const showForm = open && !noPasswordBox;

  function openForm(address: string): void {
    if (change.status === 'error') change.reset();
    setEmail(address);
    setPassword('');
    setOpen(true);
  }

  if (readOnly) {
    return (
      <section aria-labelledby={headingId} style={COLUMN}>
        {title}
        {current}
        {pending === undefined ? null : (
          <MessageBox kind="notice">{pendingText(t, locale, user.email, pending)}</MessageBox>
        )}
      </section>
    );
  }

  const busy = change.status === 'sending';
  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    const typed = email;
    const secret = password;
    // A check made here sends nothing, so nothing is forgotten; an answer, whatever it is, forgets the password
    const sends = emailProblem(typed, user.email) === undefined && secret !== '';
    const ok = await change.request({ email: typed, currentPassword: secret });
    if (sends) setPassword('');
    if (ok) {
      setOpen(false);
      setEmail('');
    }
  }

  const error = change.error;
  const box =
    error === undefined ? null : (
      <MessageBox kind="refusal" focusKey={errorKey}>
        {error.text}
      </MessageBox>
    );

  let notice: ReactNode;
  let statusContent: ReactNode;
  if (change.outcome !== undefined) {
    const other = change.outcomeEmail ?? '';
    notice =
      change.outcome === 'changed'
        ? t('profile.email.changed', { email: other })
        : change.outcome === 'expired'
          ? t('profile.email.expired', { email: other })
          : t('profile.email.cancelled_elsewhere', { email: other, current: user.email });
  } else if (change.status === 'cancelled' && !open) {
    notice = t('profile.email.cancelled', { current: user.email });
  } else if (change.waitEnded && error === undefined) {
    notice = t('profile.errors.rate_limited_over');
  }

  if (sent) {
    statusContent = (
      <div style={{ ...COLUMN, gap: '0.5rem' }}>
        <p ref={sentTitle} tabIndex={-1} style={{ ...WRAP, fontWeight: 600 }}>
          {t('profile.email.sent_title')}
        </p>
        <p style={WRAP}>
          {t('profile.email.sent_body', { email: change.sentTo ?? '', current: user.email })}
        </p>
        <p style={WRAP}>{t('profile.email.sent_old', { current: user.email })}</p>
        <p style={WRAP}>{t('profile.email.sent_help')}</p>
      </div>
    );
  } else if (waiting && pending !== undefined) {
    statusContent = pendingText(t, locale, user.email, pending);
  } else {
    statusContent = notice;
  }

  if (!user.hasPassword) {
    return (
      <section aria-labelledby={headingId} style={COLUMN}>
        {title}
        {box}
        {current}
        {noPasswordBox ? null : <p style={WRAP}>{t('profile.no_password.text')}</p>}
      </section>
    );
  }

  return (
    <section aria-labelledby={headingId} style={COLUMN}>
      {title}
      {box}
      <StatusRegion>{statusContent}</StatusRegion>

      {showForm ? (
        <>
          {current}
          <form
            id={formId}
            ref={form}
            noValidate
            onSubmit={(event) => {
              void submit(event);
            }}
          >
            {/* A password manager needs to know whose password this is; the field is not for the person */}
            <input
              type="email"
              name="username"
              autoComplete="username"
              value={user.email}
              readOnly
              hidden
            />
            <div style={COLUMN}>
              <TextField
                ref={emailField}
                label={t('profile.email.new')}
                value={email}
                onChange={(value) => {
                  if (!busy) setEmail(value);
                }}
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={254}
                hint={t('profile.email.new_hint')}
                {...(fieldErrors.email === undefined ? {} : { error: fieldErrors.email.text })}
              />
              <PasswordField
                ref={passwordField}
                label={t('profile.email.current_password')}
                value={password}
                onChange={(value) => {
                  if (!busy) setPassword(value);
                }}
                name="current-password"
                autoComplete="current-password"
                required
                hint={t('profile.email.current_password_hint')}
                toggleLabel={t('profile.common.show_password')}
                {...(fieldErrors.currentPassword === undefined
                  ? {}
                  : { error: fieldErrors.currentPassword.text })}
              />
              <SubmitButton busy={busy} busyText={t('profile.email.submitting')}>
                {t('profile.email.submit')}
              </SubmitButton>
              <div style={ROW}>
                <ActionButton
                  onClick={() => {
                    if (change.status === 'error') change.reset();
                    setOpen(false);
                    setEmail('');
                    setPassword('');
                    setReturnFocus((count) => count + 1);
                  }}
                >
                  {t('profile.email.keep')}
                </ActionButton>
              </div>
            </div>
          </form>
        </>
      ) : sent ? (
        <>
          <WaitingButtons
            change={change}
            onResend={() => {
              openForm(change.sentTo ?? '');
            }}
            resend={resendButton}
            onCancelled={() => {
              setReturnFocus((count) => count + 1);
            }}
          />
        </>
      ) : waiting && pending !== undefined ? (
        <>
          <WaitingButtons
            change={change}
            onResend={() => {
              openForm(pending.email);
            }}
            resend={resendButton}
            onCancelled={() => {
              setReturnFocus((count) => count + 1);
            }}
          />
        </>
      ) : (
        <>
          {current}
          <div style={ROW}>
            <ActionButton
              ref={changeButton}
              expanded={false}
              controls={formId}
              onClick={() => {
                openForm('');
              }}
            >
              {t('profile.email.change')}
            </ActionButton>
          </div>
        </>
      )}
    </section>
  );
}

type Translate = ReturnType<typeof useProfileText>['t'];

/** "A change to :email is waiting. Open the link we sent there before :time." */
function pendingText(
  t: Translate,
  locale: string,
  current: string,
  pending: { email: string; expiresAt?: Date | undefined },
): string {
  const until = pending.expiresAt ?? new Date(Date.now() + LINK_LIFETIME_MS);
  return t('profile.email.pending', {
    email: pending.email,
    time: formatMoment(until, locale),
    current,
  });
}

/** "Cancel the change" and "Send the link again", under the box that says a change waits. */
function WaitingButtons({
  change,
  onResend,
  resend,
  onCancelled,
}: {
  change: ReturnType<typeof useEmailChange>;
  onResend: () => void;
  resend: Ref<ActionButtonHandle>;
  onCancelled: () => void;
}) {
  const { t } = useProfileText();
  const cancelling = change.status === 'cancelling';
  return (
    <div style={ROW}>
      <ActionButton
        onClick={() => {
          void change.cancel().then((ok) => {
            if (ok) onCancelled();
          });
        }}
      >
        {cancelling ? t('profile.email.cancelling') : t('profile.email.cancel_change')}
      </ActionButton>
      <ActionButton ref={resend} onClick={onResend}>
        {t('profile.email.resend')}
      </ActionButton>
    </div>
  );
}
