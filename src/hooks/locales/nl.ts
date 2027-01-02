import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'Laden…',
  'profile.common.try_again': 'Opnieuw proberen',
  'profile.common.show_password': 'Wachtwoord tonen',
  'profile.common.hide_password': 'Wachtwoord verbergen',

  'profile.card.title': 'Je OrganiseYou-account',
  'profile.card.one_account':
    'Je gebruikt dit ene account bij OrganiseYou en in elke organisatie waar je bij hoort. Wat je hier wijzigt, wijzigt overal, niet alleen bij :org.',
  'profile.card.one_account_no_org':
    'Je gebruikt dit ene account bij OrganiseYou en in elke organisatie waar je bij hoort. Wat je hier wijzigt, wijzigt overal, niet alleen hier.',
  'profile.card.signed_out': 'Je bent uitgelogd. Log in om je account te wijzigen.',
  'profile.card.read_only_scope':
    'Deze site kan je account tonen, maar niet wijzigen. Meld het aan de beheerders van deze site als je het hier wilt wijzigen.',

  'profile.details.title': 'Naam en taal',
  'profile.details.name': 'Naam',
  'profile.details.language': 'Taal',
  'profile.details.language_hint': 'OrganiseYou schrijft je en toont zijn schermen in deze taal.',
  'profile.details.language_not_chosen': 'Niet gekozen',
  'profile.details.submit': 'Opslaan',
  'profile.details.submitting': 'Bezig met opslaan…',
  'profile.details.saved': 'Opgeslagen.',
  'profile.details.nothing_changed': 'Er is niets gewijzigd, dus er is niets opgeslagen.',

  'profile.email.title': 'E-mailadres',
  'profile.email.current': 'Je logt in met :email.',
  'profile.email.change': 'E-mailadres wijzigen',
  'profile.email.new': 'Nieuw e-mailadres',
  'profile.email.new_hint':
    'We sturen een link naar het nieuwe adres. Je adres verandert pas nadat je die link opent.',
  'profile.email.current_password': 'Huidig wachtwoord',
  'profile.email.current_password_hint': 'We vragen het om te controleren dat jij het bent.',
  'profile.email.submit': 'Link versturen',
  'profile.email.submitting': 'Bezig met versturen…',
  'profile.email.keep': 'Huidig adres houden',
  'profile.email.sent_title': 'Controleer je nieuwe mailbox',
  'profile.email.sent_body':
    'We hebben een mail gestuurd naar :email. Open de link erin binnen 60 minuten om dat adres te gaan gebruiken. Tot dan log je in met :current.',
  'profile.email.sent_old': 'We laten het ook aan :current weten, voor het geval jij dit niet was.',
  'profile.email.sent_help':
    'Na een paar minuten nog geen mail? Kijk in je spammap, of verstuur de link opnieuw.',
  'profile.email.resend': 'Link opnieuw versturen',
  'profile.email.pending':
    'Een wijziging naar :email wacht. Open de link die we daarheen stuurden vóór :time. Tot dan log je in met :current.',
  'profile.email.cancel_change': 'Wijziging annuleren',
  'profile.email.cancelling': 'Bezig met annuleren…',
  'profile.email.cancelled':
    'De wijziging is geannuleerd. Je blijft inloggen met :current. De link die we stuurden werkt niet meer.',
  'profile.email.cancelled_elsewhere':
    'De wijziging naar :email is geannuleerd. Je blijft inloggen met :current.',
  'profile.email.expired':
    'De link naar :email is verlopen, dus je adres is niet gewijzigd. Je kunt een nieuwe aanvragen.',
  'profile.email.changed':
    'Je e-mailadres is nu :email. Log vanaf nu met dit adres in. Heeft je wachtwoordmanager je oude adres bewaard, werk het daar dan bij.',

  'profile.password.title': 'Wachtwoord',
  'profile.password.change': 'Wachtwoord wijzigen',
  'profile.password.current': 'Huidig wachtwoord',
  'profile.password.new': 'Nieuw wachtwoord',
  'profile.password.hint': 'Minstens 8 tekens, en niet je huidige wachtwoord.',
  'profile.password.consequence':
    'Als je opslaat, word je overal elders uitgelogd: op andere apparaten, in andere apps en in elke andere organisatie. Hier blijf je ingelogd.',
  'profile.password.submit': 'Nieuw wachtwoord opslaan',
  'profile.password.submitting': 'Bezig met opslaan…',
  'profile.password.keep': 'Huidig wachtwoord houden',
  'profile.password.saved':
    'Je wachtwoord is gewijzigd. Hier blijf je ingelogd, en overal elders ben je uitgelogd. We stuurden een bericht naar :email.',

  'profile.no_password.text':
    'Je logt in met Google of Microsoft, dus je account heeft nog geen wachtwoord. Om je e-mailadres te wijzigen of een wachtwoord in te stellen, kies je eerst "Wachtwoord vergeten?" op de inlogpagina.',

  'profile.errors.name_required': 'Vul je naam in.',
  'profile.errors.name_too_long': 'Gebruik hoogstens 255 tekens.',
  'profile.errors.name_refused': 'Controleer je naam: gebruik 1 tot 255 tekens.',
  'profile.errors.locale_refused': 'Kies een van de talen in de lijst.',
  'profile.errors.email_required': 'Vul het nieuwe e-mailadres in.',
  'profile.errors.email_invalid': 'Vul een e-mailadres in zoals naam@voorbeeld.nl.',
  'profile.errors.email_too_long': 'Dit e-mailadres is te lang.',
  'profile.errors.email_same': 'Dit is al je e-mailadres. Vul een ander adres in.',
  'profile.errors.email_refused':
    'Controleer het nieuwe e-mailadres: het moet een geldig adres zijn, anders dan je huidige.',
  'profile.errors.current_password_required': 'Vul je huidige wachtwoord in.',
  'profile.errors.current_password_wrong': 'Dit is niet je huidige wachtwoord.',
  'profile.errors.new_password_required': 'Vul een nieuw wachtwoord in.',
  'profile.errors.password_too_short': 'Gebruik minstens 8 tekens.',
  'profile.errors.password_same': 'Kies een ander wachtwoord dan je huidige.',
  'profile.errors.password_refused':
    'Kies een ander wachtwoord: minstens 8 tekens, en niet je huidige.',
  'profile.errors.password_unknown':
    'OrganiseYou antwoordde niet, dus we weten niet of je nieuwe wachtwoord is opgeslagen. Probeer het opnieuw. Wordt je huidige wachtwoord dan niet geaccepteerd, dan is het nieuwe opgeslagen.',
  'profile.errors.invalid_redirect':
    'Het e-mailadres wijzigen is voor deze site nog niet ingesteld. Meld het aan de beheerders van deze site.',
  'profile.errors.logged_in_as': 'Niet mogelijk zolang je bent ingelogd als :name.',
  'profile.errors.rate_limited': 'Te veel pogingen. Probeer het over :time opnieuw.',
  'profile.errors.rate_limited_over': 'Je kunt het nu opnieuw proberen.',
  'profile.errors.account_blocked':
    'Je account is geblokkeerd, dus het kan niet worden gewijzigd. Neem contact op met :support.',
  'profile.errors.account_blocked_no_contact':
    'Je account is geblokkeerd, dus het kan niet worden gewijzigd. Neem contact op met OrganiseYou support.',
  'profile.errors.organization_blocked':
    'Deze organisatie is geblokkeerd, dus hier kan niets worden gewijzigd. Neem contact op met :contact.',
  'profile.errors.organization_blocked_no_contact': 'Deze organisatie is geblokkeerd.',
  'profile.errors.setup':
    'Je account kan vanaf deze site niet worden gewijzigd: het is daarvoor niet ingesteld. Meld het aan de beheerders van deze site.',
  'profile.errors.network':
    'OrganiseYou is nu niet bereikbaar. Controleer je internetverbinding en probeer het opnieuw.',
  'profile.errors.server': 'Er ging iets mis bij OrganiseYou. Probeer het zo meteen opnieuw.',

  'profile.time.minutes': '1 minuut | :count minuten',
  'profile.time.seconds': '1 seconde | :count seconden',

  'profile.contact.organiseyou': 'OrganiseYou support via :support',
  'profile.contact.organiseyou_no_email': 'OrganiseYou support',
};

export default texts;
