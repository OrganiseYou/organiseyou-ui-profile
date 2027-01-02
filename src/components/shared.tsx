import { Heading, LinkButton, MessageBox } from '@organiseyou/ui';
import {
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

/** The space between the things of a section. */
export const GAP = '1rem';

/** The column of every section: one thing under the other, the way the shared `Stack` lays out a form. */
export const COLUMN: CSSProperties = { display: 'flex', flexDirection: 'column', gap: GAP };

/** Buttons that sit beside each other, and wrap at a narrow width. */
export const ROW: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '0.5rem 1.25rem',
};

/** Text that runs out of its box wraps, also a long address without a space. */
export const WRAP: CSSProperties = { margin: 0, overflowWrap: 'anywhere' };

/** The level of a heading under the card's: one lower, and never below `h6`. */
export function sectionLevel(level: number): number {
  return Math.min(level + 1, 6);
}

export interface ProfileHeadingProps {
  level: number;
  id?: string;
  children: ReactNode;
  ref?: Ref<HTMLHeadingElement>;
}

/**
 * A heading of any level, as the customer's page outline needs (`headingLevel`). The shared heading has the three
 * sizes; a level below them is a plain heading with the same weight.
 */
export function ProfileHeading({ level, id, children, ref }: ProfileHeadingProps) {
  if (level <= 3) {
    const shared = level as 1 | 2 | 3;
    return (
      <Heading
        level={shared}
        {...(id === undefined ? {} : { id })}
        {...(ref === undefined ? {} : { ref })}
      >
        {children}
      </Heading>
    );
  }
  const Tag = `h${String(Math.min(level, 6))}` as 'h4' | 'h5' | 'h6';
  return (
    <Tag
      {...(id === undefined ? {} : { id })}
      {...(ref === undefined ? {} : { ref })}
      tabIndex={-1}
      style={{ margin: 0, fontSize: '1rem', fontWeight: 600, overflowWrap: 'anywhere' }}
    >
      {children}
    </Tag>
  );
}

export interface ActionButtonHandle {
  focus: () => void;
}

export interface ActionButtonProps {
  children: ReactNode;
  onClick: () => void;
  /** For a button that opens a form: whether the form is open. */
  expanded?: boolean;
  /** The id of the form the button opens. */
  controls?: string;
  ref?: Ref<ActionButtonHandle>;
}

/**
 * A real `<button type="button">` that looks like a link (the shared `LinkButton`), with what it needs to say to a
 * screen reader that the shared control has no props for: `aria-expanded` and `aria-controls`, and a way to put focus
 * on it when the control that had focus has gone.
 */
export function ActionButton({ children, onClick, expanded, controls, ref }: ActionButtonProps) {
  const holder = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => ({
    focus: () => {
      holder.current?.querySelector('button')?.focus();
    },
  }));
  useEffect(() => {
    const button = holder.current?.querySelector('button');
    if (button === null || button === undefined) return;
    if (expanded === undefined) button.removeAttribute('aria-expanded');
    else button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (controls === undefined) button.removeAttribute('aria-controls');
    else button.setAttribute('aria-controls', controls);
  });
  return (
    <span ref={holder} style={{ display: 'inline-block', maxWidth: '100%' }}>
      <LinkButton onClick={onClick}>{children}</LinkButton>
    </span>
  );
}

/**
 * Marks the submit button `aria-disabled` while the person has to wait (after `rate_limited`). The button stays in the
 * Tab order and can be pressed: the press shows the refusal again and sends nothing. The shared `SubmitButton` only has
 * this state while it is busy, and a busy button says "Saving…", so the attribute is set here.
 */
export function useAriaDisabled(form: RefObject<HTMLFormElement | null>, disabled: boolean): void {
  // Whether this hook set the attribute: the button's own busy state sets it too, and must keep it
  const set = useRef(false);
  useEffect(() => {
    const button = form.current?.querySelector('button[type="submit"]');
    if (button === null || button === undefined) return;
    if (disabled) {
      button.setAttribute('aria-disabled', 'true');
      set.current = true;
    } else if (set.current) {
      button.removeAttribute('aria-disabled');
      set.current = false;
    }
  });
}

/** Points the description of the form's submit button at an element (the shared `SubmitButton` has no prop for it). */
export function useDescribedBy(
  form: RefObject<HTMLFormElement | null>,
  id: string | undefined,
): void {
  useEffect(() => {
    const button = form.current?.querySelector('button[type="submit"]');
    if (button === null || button === undefined) return;
    if (id === undefined) button.removeAttribute('aria-describedby');
    else button.setAttribute('aria-describedby', id);
  });
}

export interface StatusProps {
  /** The words; without them the region stays, empty, so that the next words are announced. */
  children?: ReactNode;
}

/**
 * The region of a section's notices (`role="status"`). It is drawn empty from the start: a live region that appears
 * together with its text is often not read. The notice inside it is the shared message box.
 */
export function StatusRegion({ children }: StatusProps) {
  const empty = children === undefined || children === null || children === false;
  return (
    // An empty region takes no room: the negative margin takes back the gap that it sits in
    <div role="status" style={empty ? { marginBlockStart: `-${GAP}` } : {}}>
      {empty ? null : <MessageBox kind="notice">{children}</MessageBox>}
    </div>
  );
}
