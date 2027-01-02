/** The texts of the profile, in English: the source, and the fallback of every other language. */
export const en = {
  'profile.common.loading': 'Loading…',
  'profile.common.try_again': 'Try again',
  'profile.common.show_password': 'Show password',
  'profile.common.hide_password': 'Hide password',

  'profile.card.title': 'Your OrganiseYou account',
  'profile.card.one_account':
    'You use this one account on OrganiseYou and in every organisation you belong to. What you change here changes everywhere, not only in :org.',
  'profile.card.one_account_no_org':
    'You use this one account on OrganiseYou and in every organisation you belong to. What you change here changes everywhere, not only here.',
  'profile.card.signed_out': 'You are signed out. Sign in to change your account.',
  'profile.card.read_only_scope':
    'This site can show your account but not change it. Tell the people who run this site if you need to change it here.',

  'profile.details.title': 'Name and language',
  'profile.details.name': 'Name',
  'profile.details.language': 'Language',
  'profile.details.language_hint':
    'OrganiseYou writes to you and shows its screens in this language.',
  'profile.details.language_not_chosen': 'Not chosen',
  'profile.details.submit': 'Save',
  'profile.details.submitting': 'Saving…',
  'profile.details.saved': 'Saved.',
  'profile.details.nothing_changed': 'Nothing changed, so nothing was saved.',

  'profile.email.title': 'Email address',
  'profile.email.current': 'You sign in with :email.',
  'profile.email.change': 'Change email address',
  'profile.email.new': 'New email address',
  'profile.email.new_hint':
    'We send a link to the new address. Your address changes only after you open that link.',
  'profile.email.current_password': 'Current password',
  'profile.email.current_password_hint': "We ask it to check that it's you.",
  'profile.email.submit': 'Send link',
  'profile.email.submitting': 'Sending…',
  'profile.email.keep': 'Keep current address',
  'profile.email.sent_title': 'Check your new mailbox',
  'profile.email.sent_body':
    'We sent a mail to :email. Open the link in it within 60 minutes to start using that address. Until then, you sign in with :current.',
  'profile.email.sent_old': "We also let :current know, in case this wasn't you.",
  'profile.email.sent_help':
    'No mail after a few minutes? Check the spam folder, or send the link again.',
  'profile.email.resend': 'Send the link again',
  'profile.email.pending':
    'A change to :email is waiting. Open the link we sent there before :time. Until then, you sign in with :current.',
  'profile.email.cancel_change': 'Cancel the change',
  'profile.email.cancelling': 'Cancelling…',
  'profile.email.cancelled':
    'The change is cancelled. You keep signing in with :current. The link we sent no longer works.',
  'profile.email.cancelled_elsewhere':
    'The change to :email was cancelled. You keep signing in with :current.',
  'profile.email.expired':
    'The link to :email has expired, so your address was not changed. You can ask for a new one.',
  'profile.email.changed':
    'Your email address is now :email. Sign in with it from now on. If your password manager saved your old address, update it there.',

  'profile.password.title': 'Password',
  'profile.password.change': 'Change password',
  'profile.password.current': 'Current password',
  'profile.password.new': 'New password',
  'profile.password.hint': 'At least 8 characters, and not your current password.',
  'profile.password.consequence':
    'When you save, you are signed out everywhere else: on other devices, in other apps and in every other organisation. You stay signed in here.',
  'profile.password.submit': 'Save new password',
  'profile.password.submitting': 'Saving…',
  'profile.password.keep': 'Keep current password',
  'profile.password.saved':
    'Your password is changed. You stay signed in here, and you are signed out everywhere else. We sent a notice to :email.',

  'profile.no_password.text':
    'You sign in with Google or Microsoft, so your account has no password yet. To change your email address or set a password, first choose "Forgot password?" on the sign-in page.',

  'profile.errors.name_required': 'Enter your name.',
  'profile.errors.name_too_long': 'Use at most 255 characters.',
  'profile.errors.name_refused': 'Check your name: use 1 to 255 characters.',
  'profile.errors.locale_refused': 'Choose one of the languages in the list.',
  'profile.errors.email_required': 'Enter the new email address.',
  'profile.errors.email_invalid': 'Enter an email address like name@example.com.',
  'profile.errors.email_too_long': 'This email address is too long.',
  'profile.errors.email_same': 'This is already your email address. Enter a different one.',
  'profile.errors.email_refused':
    'Check the new email address: it must be a valid address, different from your current one.',
  'profile.errors.current_password_required': 'Enter your current password.',
  'profile.errors.current_password_wrong': 'This is not your current password.',
  'profile.errors.new_password_required': 'Enter a new password.',
  'profile.errors.password_too_short': 'Use at least 8 characters.',
  'profile.errors.password_same': 'Choose a password that is different from your current one.',
  'profile.errors.password_refused':
    'Choose another password: at least 8 characters, and not your current one.',
  'profile.errors.password_unknown':
    "OrganiseYou didn't answer, so we can't tell whether your new password was saved. Try again. If your current password is then not accepted, the new one was saved.",
  'profile.errors.invalid_redirect':
    'Changing your email address is not set up for this site yet. Tell the people who run this site.',
  'profile.errors.logged_in_as': 'Not possible while you are logged in as :name.',
  'profile.errors.rate_limited': 'Too many attempts. Try again in :time.',
  'profile.errors.rate_limited_over': 'You can try again now.',
  'profile.errors.account_blocked':
    "Your account is blocked, so it can't be changed. Contact :support.",
  'profile.errors.account_blocked_no_contact':
    "Your account is blocked, so it can't be changed. Contact OrganiseYou support.",
  'profile.errors.organization_blocked':
    'This organisation is blocked, so nothing can be changed here. Contact :contact.',
  'profile.errors.organization_blocked_no_contact': 'This organisation is blocked.',
  'profile.errors.setup':
    "Your account can't be changed from this site: it is not set up for that. Tell the people who run this site.",
  'profile.errors.network':
    "OrganiseYou can't be reached right now. Check your internet connection and try again.",
  'profile.errors.server': 'Something went wrong at OrganiseYou. Try again in a moment.',

  'profile.time.minutes': '1 minute | :count minutes',
  'profile.time.seconds': '1 second | :count seconds',

  'profile.contact.organiseyou': 'OrganiseYou support at :support',
  'profile.contact.organiseyou_no_email': 'OrganiseYou support',
} as const;
