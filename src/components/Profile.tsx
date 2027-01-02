import type { TextOverrides } from '@organiseyou/ui/core';
import { BusyIndicator, Card, Divider, LinkButton, MessageBox } from '@organiseyou/ui';
import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { useProfile, type ProfileApi } from '../hooks/use-profile.js';
import { ProfileTextOverrides, useProfileText } from '../hooks/texts.js';
import type { ProfileUser } from '../hooks/store.js';
import { DetailsSection } from './DetailsSection.js';
import { EmailSection } from './EmailSection.js';
import { PasswordSection } from './PasswordSection.js';
import { COLUMN, ProfileHeading, sectionLevel, StatusRegion, WRAP } from './shared.js';

/** What a save was, for `onSaved`. */
export type ProfileSection = 'details' | 'password' | 'email_requested' | 'email_cancelled';

export interface ProfileShow {
  /** Name and language. Default: shown. */
  details?: boolean;
  /** The email address and its change. Default: shown. */
  email?: boolean;
  /**
   * The password. Default: shown. Hiding a section is **not access control**: the server still takes
   * `POST /rest/me/password` from a token with `rest:write`; the scope of the client app decides.
   */
  password?: boolean;
}

export interface ProfileProps {
  /**
   * Where the page of OrganiseYou sends the person after they opened the link in the mail to their new address (sent
   * as `redirect_url`). It must be listed in Settings, as the login's `resetUrl`. Without it that page says "You can
   * close this page".
   */
  confirmedUrl?: string;
  /** Which sections show. Hiding one is never access control. */
  show?: ProfileShow;
  /** The level of the card's heading (default 2); the sections' headings are one lower. */
  headingLevel?: 1 | 2 | 3 | 4 | 5;
  /**
   * Texts that replace the package's own in this card, per language and key (`{ en: { 'profile.card.title': 'Your
   * account' } }`). The one-account line may be reworded, and may not be emptied: an empty text shows the package's.
   */
  texts?: TextOverrides;
  /** Called after a save, with what was saved and the person as they are now. */
  onSaved?: (section: ProfileSection, user: ProfileUser) => void;
  /**
   * Called after a saved language. The card changes the provider's language itself when the provider has no `locale`;
   * when it has one, the page decides.
   */
  onLocaleSaved?: (locale: string) => void;
  /** Called after the password was changed. */
  onPasswordChanged?: () => void;
  /** Called after the server took a request for another address. */
  onEmailChangeRequested?: () => void;
  /** Your own links (privacy, terms) at the foot of the card. */
  footer?: ReactNode;
}

/**
 * The profile of the signed-in person: name and language, email address and password of their one OrganiseYou account,
 * in one card with three sections that save on their own. The account is the same in every organisation, and the card
 * says so. Put it where a person is signed in (inside `<LoginGate>` of `@organiseyou/ui-login`).
 */
export function Profile(props: ProfileProps) {
  return (
    <ProfileTextOverrides value={props.texts}>
      <ProfileBody {...props} />
    </ProfileTextOverrides>
  );
}

function ProfileBody({
  confirmedUrl,
  show = {},
  headingLevel = 2,
  onSaved,
  onLocaleSaved,
  onPasswordChanged,
  onEmailChangeRequested,
  footer,
}: ProfileProps) {
  const { t, locale } = useProfileText();
  const profile = useProfile();
  const titleId = useId();
  const lineId = useId();

  // The callbacks are the page's own and change on every draw; the sections read the latest
  const callbacks = useRef({ onSaved, onLocaleSaved, onPasswordChanged, onEmailChangeRequested });
  useEffect(() => {
    callbacks.current = { onSaved, onLocaleSaved, onPasswordChanged, onEmailChangeRequested };
  });

  const organisation = profile.organisationName;
  const line =
    organisation === undefined || organisation === ''
      ? t('profile.card.one_account_no_org')
      : t('profile.card.one_account', { org: organisation });

  return (
    <Card maxWidth={600}>
      <section
        lang={locale}
        aria-labelledby={titleId}
        aria-describedby={lineId}
        aria-busy={profile.status === 'loading' ? 'true' : undefined}
        style={COLUMN}
      >
        <ProfileHeading level={headingLevel} id={titleId}>
          {t('profile.card.title')}
        </ProfileHeading>
        {/* Said before any section and in every state, in every language (D1400) */}
        <p id={lineId} style={WRAP}>
          {line}
        </p>
        <Content
          profile={profile}
          headingLevel={headingLevel}
          show={show}
          confirmedUrl={confirmedUrl}
          callbacks={callbacks}
        />
        {footer === undefined || footer === null ? null : <div>{footer}</div>}
      </section>
    </Card>
  );
}

interface Callbacks {
  onSaved: ProfileProps['onSaved'] | undefined;
  onLocaleSaved: ProfileProps['onLocaleSaved'] | undefined;
  onPasswordChanged: ProfileProps['onPasswordChanged'] | undefined;
  onEmailChangeRequested: ProfileProps['onEmailChangeRequested'] | undefined;
}

interface ContentProps {
  profile: ProfileApi;
  headingLevel: number;
  show: ProfileShow;
  confirmedUrl: string | undefined;
  callbacks: RefObject<Callbacks>;
}

function Content({ profile, headingLevel, show, confirmedUrl, callbacks }: ContentProps) {
  const { t } = useProfileText();

  if (profile.status === 'loading') {
    // No field yet, so nothing flashes; the words come after half a second
    return <BusyIndicator text={t('profile.common.loading')} />;
  }
  if (profile.status === 'signedOut') return <p style={WRAP}>{t('profile.card.signed_out')}</p>;
  if (profile.status === 'error' || profile.user === undefined) {
    const error = profile.error;
    const retry = error === undefined || error.code === 'network' || error.code === 'server';
    return (
      <>
        {error === undefined ? null : (
          <MessageBox kind="refusal" focusKey={profile.errorKey}>
            {error.text}
          </MessageBox>
        )}
        {retry ? (
          <div>
            <LinkButton
              onClick={() => {
                void profile.refresh();
              }}
            >
              {t('profile.common.try_again')}
            </LinkButton>
          </div>
        ) : null}
      </>
    );
  }

  const user = profile.user;
  const level = sectionLevel(headingLevel);
  const readOnly = profile.readOnly !== undefined;
  const sections: { key: string; node: ReactNode }[] = [];
  if (show.details !== false) {
    sections.push({
      key: 'details',
      node: (
        <DetailsSection
          user={user}
          level={level}
          readOnly={readOnly}
          onSaved={(saved) => {
            callbacks.current.onSaved?.('details', saved);
          }}
          onLocaleSaved={(locale) => {
            callbacks.current.onLocaleSaved?.(locale);
          }}
        />
      ),
    });
  }
  if (show.email !== false) {
    sections.push({
      key: 'email',
      node: (
        <EmailSection
          user={user}
          level={level}
          readOnly={readOnly}
          confirmedUrl={confirmedUrl}
          onRequested={(saved) => {
            callbacks.current.onSaved?.('email_requested', saved);
            callbacks.current.onEmailChangeRequested?.();
          }}
          onCancelled={(saved) => {
            callbacks.current.onSaved?.('email_cancelled', saved);
          }}
        />
      ),
    });
  }
  if (show.password !== false && !readOnly) {
    sections.push({
      key: 'password',
      node: (
        <PasswordSection
          user={user}
          level={level}
          readOnly={readOnly}
          onChanged={(saved) => {
            callbacks.current.onSaved?.('password', saved);
            callbacks.current.onPasswordChanged?.();
          }}
        />
      ),
    });
  }

  return (
    <>
      {/* What concerns every section: a refusal of the whole account has focus; "read-only from the start" is a notice */}
      {profile.readOnly !== undefined && profile.error !== undefined && profile.refused ? (
        <MessageBox kind="refusal" focusKey={profile.errorKey}>
          {profile.error.text}
        </MessageBox>
      ) : null}
      <StatusRegion>
        {profile.readOnly !== undefined && !profile.refused ? profile.error?.text : undefined}
      </StatusRegion>
      {sections.map((section, index) => (
        <div key={section.key} style={COLUMN}>
          {index === 0 ? null : <Divider />}
          {section.node}
        </div>
      ))}
    </>
  );
}
