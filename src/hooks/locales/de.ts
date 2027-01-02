import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'Wird geladen…',
  'profile.common.try_again': 'Erneut versuchen',
  'profile.common.show_password': 'Passwort anzeigen',
  'profile.common.hide_password': 'Passwort verbergen',

  'profile.card.title': 'Ihr OrganiseYou-Konto',
  'profile.card.one_account':
    'Sie nutzen dieses eine Konto bei OrganiseYou und in jeder Organisation, zu der Sie gehören. Was Sie hier ändern, ändert sich überall, nicht nur bei :org.',
  'profile.card.one_account_no_org':
    'Sie nutzen dieses eine Konto bei OrganiseYou und in jeder Organisation, zu der Sie gehören. Was Sie hier ändern, ändert sich überall, nicht nur hier.',
  'profile.card.signed_out': 'Sie sind abgemeldet. Melden Sie sich an, um Ihr Konto zu ändern.',
  'profile.card.read_only_scope':
    'Diese Website kann Ihr Konto anzeigen, aber nicht ändern. Sagen Sie den Betreibern dieser Website Bescheid, wenn Sie es hier ändern müssen.',

  'profile.details.title': 'Name und Sprache',
  'profile.details.name': 'Name',
  'profile.details.language': 'Sprache',
  'profile.details.language_hint':
    'OrganiseYou schreibt Ihnen und zeigt seine Seiten in dieser Sprache an.',
  'profile.details.language_not_chosen': 'Nicht gewählt',
  'profile.details.submit': 'Speichern',
  'profile.details.submitting': 'Wird gespeichert…',
  'profile.details.saved': 'Gespeichert.',
  'profile.details.nothing_changed': 'Nichts wurde geändert, also wurde nichts gespeichert.',

  'profile.email.title': 'E-Mail-Adresse',
  'profile.email.current': 'Sie melden sich mit :email an.',
  'profile.email.change': 'E-Mail-Adresse ändern',
  'profile.email.new': 'Neue E-Mail-Adresse',
  'profile.email.new_hint':
    'Wir senden einen Link an die neue Adresse. Ihre Adresse ändert sich erst, nachdem Sie diesen Link geöffnet haben.',
  'profile.email.current_password': 'Aktuelles Passwort',
  'profile.email.current_password_hint': 'Wir fragen danach, um zu prüfen, dass Sie es sind.',
  'profile.email.submit': 'Link senden',
  'profile.email.submitting': 'Wird gesendet…',
  'profile.email.keep': 'Aktuelle Adresse behalten',
  'profile.email.sent_title': 'Prüfen Sie Ihr neues Postfach',
  'profile.email.sent_body':
    'Wir haben eine E-Mail an :email gesendet. Öffnen Sie den Link darin innerhalb von 60 Minuten, um diese Adresse zu verwenden. Bis dahin melden Sie sich mit :current an.',
  'profile.email.sent_old': 'Wir informieren auch :current, falls Sie das nicht waren.',
  'profile.email.sent_help':
    'Nach einigen Minuten noch keine E-Mail? Schauen Sie im Spam-Ordner nach oder senden Sie den Link erneut.',
  'profile.email.resend': 'Link erneut senden',
  'profile.email.pending':
    'Eine Änderung auf :email wartet. Öffnen Sie den Link, den wir dorthin gesendet haben, vor :time. Bis dahin melden Sie sich mit :current an.',
  'profile.email.cancel_change': 'Änderung abbrechen',
  'profile.email.cancelling': 'Wird abgebrochen…',
  'profile.email.cancelled':
    'Die Änderung ist abgebrochen. Sie melden sich weiterhin mit :current an. Der gesendete Link funktioniert nicht mehr.',
  'profile.email.cancelled_elsewhere':
    'Die Änderung auf :email wurde abgebrochen. Sie melden sich weiterhin mit :current an.',
  'profile.email.expired':
    'Der Link an :email ist abgelaufen, daher wurde Ihre Adresse nicht geändert. Sie können einen neuen anfordern.',
  'profile.email.changed':
    'Ihre E-Mail-Adresse lautet jetzt :email. Melden Sie sich ab jetzt damit an. Hat Ihr Passwortmanager die alte Adresse gespeichert, aktualisieren Sie sie dort.',

  'profile.password.title': 'Passwort',
  'profile.password.change': 'Passwort ändern',
  'profile.password.current': 'Aktuelles Passwort',
  'profile.password.new': 'Neues Passwort',
  'profile.password.hint': 'Mindestens 8 Zeichen, und nicht Ihr aktuelles Passwort.',
  'profile.password.consequence':
    'Wenn Sie speichern, werden Sie überall sonst abgemeldet: auf anderen Geräten, in anderen Apps und in jeder anderen Organisation. Hier bleiben Sie angemeldet.',
  'profile.password.submit': 'Neues Passwort speichern',
  'profile.password.submitting': 'Wird gespeichert…',
  'profile.password.keep': 'Aktuelles Passwort behalten',
  'profile.password.saved':
    'Ihr Passwort wurde geändert. Hier bleiben Sie angemeldet, überall sonst sind Sie abgemeldet. Wir haben eine Benachrichtigung an :email gesendet.',

  'profile.no_password.text':
    'Sie melden sich mit Google oder Microsoft an, daher hat Ihr Konto noch kein Passwort. Um Ihre E-Mail-Adresse zu ändern oder ein Passwort festzulegen, wählen Sie zuerst „Passwort vergessen?“ auf der Anmeldeseite.',

  'profile.errors.name_required': 'Geben Sie Ihren Namen ein.',
  'profile.errors.name_too_long': 'Verwenden Sie höchstens 255 Zeichen.',
  'profile.errors.name_refused': 'Prüfen Sie Ihren Namen: verwenden Sie 1 bis 255 Zeichen.',
  'profile.errors.locale_refused': 'Wählen Sie eine der Sprachen in der Liste.',
  'profile.errors.email_required': 'Geben Sie die neue E-Mail-Adresse ein.',
  'profile.errors.email_invalid': 'Geben Sie eine E-Mail-Adresse wie name@beispiel.de ein.',
  'profile.errors.email_too_long': 'Diese E-Mail-Adresse ist zu lang.',
  'profile.errors.email_same': 'Das ist bereits Ihre E-Mail-Adresse. Geben Sie eine andere ein.',
  'profile.errors.email_refused':
    'Prüfen Sie die neue E-Mail-Adresse: Sie muss gültig sein und sich von Ihrer aktuellen unterscheiden.',
  'profile.errors.current_password_required': 'Geben Sie Ihr aktuelles Passwort ein.',
  'profile.errors.current_password_wrong': 'Das ist nicht Ihr aktuelles Passwort.',
  'profile.errors.new_password_required': 'Geben Sie ein neues Passwort ein.',
  'profile.errors.password_too_short': 'Verwenden Sie mindestens 8 Zeichen.',
  'profile.errors.password_same':
    'Wählen Sie ein Passwort, das sich von Ihrem aktuellen unterscheidet.',
  'profile.errors.password_refused':
    'Wählen Sie ein anderes Passwort: mindestens 8 Zeichen, und nicht Ihr aktuelles.',
  'profile.errors.password_unknown':
    'OrganiseYou hat nicht geantwortet, daher wissen wir nicht, ob Ihr neues Passwort gespeichert wurde. Versuchen Sie es erneut. Wird Ihr aktuelles Passwort dann nicht akzeptiert, wurde das neue gespeichert.',
  'profile.errors.invalid_redirect':
    'Das Ändern der E-Mail-Adresse ist für diese Website noch nicht eingerichtet. Sagen Sie den Betreibern dieser Website Bescheid.',
  'profile.errors.logged_in_as': 'Nicht möglich, solange Sie als :name angemeldet sind.',
  'profile.errors.rate_limited': 'Zu viele Versuche. Versuchen Sie es in :time erneut.',
  'profile.errors.rate_limited_over': 'Sie können es jetzt erneut versuchen.',
  'profile.errors.account_blocked':
    'Ihr Konto ist gesperrt und kann daher nicht geändert werden. Wenden Sie sich an :support.',
  'profile.errors.account_blocked_no_contact':
    'Ihr Konto ist gesperrt und kann daher nicht geändert werden. Wenden Sie sich an den OrganiseYou-Support.',
  'profile.errors.organization_blocked':
    'Diese Organisation ist gesperrt, daher kann hier nichts geändert werden. Wenden Sie sich an :contact.',
  'profile.errors.organization_blocked_no_contact': 'Diese Organisation ist gesperrt.',
  'profile.errors.setup':
    'Ihr Konto kann von dieser Website aus nicht geändert werden: sie ist dafür nicht eingerichtet. Sagen Sie den Betreibern dieser Website Bescheid.',
  'profile.errors.network':
    'OrganiseYou ist gerade nicht erreichbar. Prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.',
  'profile.errors.server':
    'Bei OrganiseYou ist etwas schiefgelaufen. Versuchen Sie es gleich noch einmal.',

  'profile.time.minutes': '1 Minute | :count Minuten',
  'profile.time.seconds': '1 Sekunde | :count Sekunden',

  'profile.contact.organiseyou': 'den OrganiseYou-Support unter :support',
  'profile.contact.organiseyou_no_email': 'den OrganiseYou-Support',
};

export default texts;
