import { Login, LoginGate, SignOutButton, useSession } from '@organiseyou/ui-login';
import { Profile } from '@organiseyou/ui-profile';
import { OrganiseYouProvider, type Theme } from '@organiseyou/ui';
import '@organiseyou/ui/styles.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { client } from './client.js';

// The profile in a customer's own dashboard, behind the sign-in of `@organiseyou/ui-login`. `?scheme=light|dark`,
// `?lang=nl`, `?theme=teal`, `?confirmed=1` (sends the confirm address), `?headingLevel=3` and `?footer=1` are for the browser tests and
// for looking at it. With `?lang=nl` the page fixes its language, so a saved language is only reported to the page.

const params = new URLSearchParams(location.search);
const scheme = params.get('scheme');
const language = params.get('lang');

const teal: Theme = {
  light: {
    primary: '#0f766e',
    background: '#f0fdfa',
    surface: '#ffffff',
    text: '#0f172a',
    textMuted: '#475569',
    border: '#64748b',
    danger: '#b91c1c',
    success: '#15803d',
  },
  dark: {
    primary: '#5eead4',
    background: '#042f2e',
    surface: '#0b3b39',
    text: '#f0fdfa',
    textMuted: '#99f6e4',
    border: '#5eead4',
    danger: '#fca5a5',
    success: '#86efac',
  },
};

/** The customer's own top bar: it says who is signed in, so that a name change is seen to reach the session. */
function TopBar() {
  const session = useSession();
  return (
    <header
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}
    >
      <p data-testid="signed-in-as" style={{ margin: 0 }}>
        Signed in as {session.user?.name} ({session.user?.email})
      </p>
      <nav aria-label="Example pages">
        <SignOutButton />
      </nav>
    </header>
  );
}

function Page() {
  // What the page has heard from the card, in order: a saved language is `onLocaleSaved` and `onSaved`
  const [heard, setHeard] = useState<string[]>([]);
  const hear = (what: string) => {
    setHeard((before) => [...before, what]);
  };
  const headingLevel = Number(params.get('headingLevel') ?? '2');
  return (
    <main
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        justifyItems: 'center',
        alignContent: 'start',
        gap: 16,
        padding: '24px 8px',
        minHeight: '100vh',
        boxSizing: 'border-box',
        background: 'var(--color-background-body)',
      }}
    >
      <LoginGate
        fallback={
          <div style={{ display: 'grid', justifyItems: 'center' }}>
            <Login show={{ themeSwitch: false }} />
          </div>
        }
      >
        <div style={{ width: '100%', maxWidth: 640, display: 'grid', gap: 16 }}>
          <TopBar />
          <h1 style={{ margin: 0 }}>Account</h1>
          <Profile
            {...(params.get('confirmed') === '1'
              ? { confirmedUrl: `${location.origin}/account` }
              : {})}
            {...(headingLevel >= 1 && headingLevel <= 5
              ? { headingLevel: headingLevel as 1 | 2 | 3 | 4 | 5 }
              : {})}
            {...(params.get('footer') === '1'
              ? { footer: <a href="https://example.test/privacy">Privacy</a> }
              : {})}
            onSaved={(section) => {
              hear(section);
            }}
            onLocaleSaved={(locale) => {
              hear(`locale:${locale}`);
            }}
          />
          <p role="status" data-testid="saved" style={{ margin: 0 }}>
            {heard.length === 0 ? '' : `The page heard: ${heard.join(', ')}`}
          </p>
        </div>
      </LoginGate>
    </main>
  );
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <OrganiseYouProvider
      client={client}
      {...(language === null ? {} : { locale: language })}
      {...(scheme === 'light' || scheme === 'dark' ? { colorScheme: scheme } : {})}
      {...(params.get('theme') === 'teal' ? { theme: teal } : {})}
    >
      <Page />
    </OrganiseYouProvider>
  </StrictMode>,
);
