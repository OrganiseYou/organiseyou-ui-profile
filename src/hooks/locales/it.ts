import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'Caricamento…',
  'profile.common.try_again': 'Riprova',
  'profile.common.show_password': 'Mostra password',
  'profile.common.hide_password': 'Nascondi password',

  'profile.card.title': 'Il tuo account OrganiseYou',
  'profile.card.one_account':
    'Usi questo unico account su OrganiseYou e in ogni organizzazione di cui fai parte. Ciò che modifichi qui cambia ovunque, non solo in :org.',
  'profile.card.one_account_no_org':
    'Usi questo unico account su OrganiseYou e in ogni organizzazione di cui fai parte. Ciò che modifichi qui cambia ovunque, non solo qui.',
  'profile.card.signed_out': 'Sei disconnesso. Accedi per modificare il tuo account.',
  'profile.card.read_only_scope':
    'Questo sito può mostrare il tuo account ma non modificarlo. Avvisa chi gestisce questo sito se devi modificarlo qui.',

  'profile.details.title': 'Nome e lingua',
  'profile.details.name': 'Nome',
  'profile.details.language': 'Lingua',
  'profile.details.language_hint':
    'OrganiseYou ti scrive e mostra le sue schermate in questa lingua.',
  'profile.details.language_not_chosen': 'Non scelta',
  'profile.details.submit': 'Salva',
  'profile.details.submitting': 'Salvataggio…',
  'profile.details.saved': 'Salvato.',
  'profile.details.nothing_changed': 'Non è cambiato nulla, quindi non è stato salvato nulla.',

  'profile.email.title': 'Indirizzo e-mail',
  'profile.email.current': 'Accedi con :email.',
  'profile.email.change': "Cambia l'indirizzo e-mail",
  'profile.email.new': 'Nuovo indirizzo e-mail',
  'profile.email.new_hint':
    'Inviamo un link al nuovo indirizzo. Il tuo indirizzo cambia solo dopo che avrai aperto quel link.',
  'profile.email.current_password': 'Password attuale',
  'profile.email.current_password_hint': 'La chiediamo per verificare che sei tu.',
  'profile.email.submit': 'Invia il link',
  'profile.email.submitting': 'Invio…',
  'profile.email.keep': "Mantieni l'indirizzo attuale",
  'profile.email.sent_title': 'Controlla la tua nuova casella',
  'profile.email.sent_body':
    "Abbiamo inviato un messaggio a :email. Apri il link che contiene entro 60 minuti per iniziare a usare quell'indirizzo. Fino ad allora accedi con :current.",
  'profile.email.sent_old': 'Avvisiamo anche :current, nel caso non fossi stato tu.',
  'profile.email.sent_help':
    'Nessun messaggio dopo qualche minuto? Controlla la cartella dello spam, oppure invia di nuovo il link.',
  'profile.email.resend': 'Invia di nuovo il link',
  'profile.email.pending':
    'Una modifica a :email è in attesa. Apri il link che abbiamo inviato lì entro :time. Fino ad allora accedi con :current.',
  'profile.email.cancel_change': 'Annulla la modifica',
  'profile.email.cancelling': 'Annullamento…',
  'profile.email.cancelled':
    'La modifica è annullata. Continui ad accedere con :current. Il link che abbiamo inviato non funziona più.',
  'profile.email.cancelled_elsewhere':
    'La modifica a :email è stata annullata. Continui ad accedere con :current.',
  'profile.email.expired':
    'Il link inviato a :email è scaduto, quindi il tuo indirizzo non è stato modificato. Puoi richiederne uno nuovo.',
  'profile.email.changed':
    "Il tuo indirizzo e-mail ora è :email. D'ora in poi accedi con questo. Se il tuo gestore di password ha salvato il vecchio indirizzo, aggiornalo lì.",

  'profile.password.title': 'Password',
  'profile.password.change': 'Cambia la password',
  'profile.password.current': 'Password attuale',
  'profile.password.new': 'Nuova password',
  'profile.password.hint': 'Almeno 8 caratteri, e diversa dalla password attuale.',
  'profile.password.consequence':
    'Quando salvi, vieni disconnesso ovunque altrove: su altri dispositivi, in altre app e in ogni altra organizzazione. Qui resti connesso.',
  'profile.password.submit': 'Salva la nuova password',
  'profile.password.submitting': 'Salvataggio…',
  'profile.password.keep': 'Mantieni la password attuale',
  'profile.password.saved':
    'La tua password è cambiata. Qui resti connesso e ovunque altrove sei disconnesso. Abbiamo inviato un avviso a :email.',

  'profile.no_password.text':
    'Accedi con Google o Microsoft, quindi il tuo account non ha ancora una password. Per cambiare il tuo indirizzo e-mail o impostare una password, scegli prima «Password dimenticata?» nella pagina di accesso.',

  'profile.errors.name_required': 'Inserisci il tuo nome.',
  'profile.errors.name_too_long': 'Usa al massimo 255 caratteri.',
  'profile.errors.name_refused': 'Controlla il tuo nome: usa da 1 a 255 caratteri.',
  'profile.errors.locale_refused': "Scegli una delle lingue dell'elenco.",
  'profile.errors.email_required': 'Inserisci il nuovo indirizzo e-mail.',
  'profile.errors.email_invalid': 'Inserisci un indirizzo e-mail come nome@esempio.it.',
  'profile.errors.email_too_long': 'Questo indirizzo e-mail è troppo lungo.',
  'profile.errors.email_same': 'Questo è già il tuo indirizzo e-mail. Inseriscine uno diverso.',
  'profile.errors.email_refused':
    'Controlla il nuovo indirizzo e-mail: deve essere valido e diverso da quello attuale.',
  'profile.errors.current_password_required': 'Inserisci la tua password attuale.',
  'profile.errors.current_password_wrong': 'Questa non è la tua password attuale.',
  'profile.errors.new_password_required': 'Inserisci una nuova password.',
  'profile.errors.password_too_short': 'Usa almeno 8 caratteri.',
  'profile.errors.password_same': 'Scegli una password diversa da quella attuale.',
  'profile.errors.password_refused':
    'Scegli un’altra password: almeno 8 caratteri, e diversa da quella attuale.',
  'profile.errors.password_unknown':
    'OrganiseYou non ha risposto, quindi non sappiamo se la nuova password è stata salvata. Riprova. Se a quel punto la password attuale non viene accettata, la nuova è stata salvata.',
  'profile.errors.invalid_redirect':
    'Cambiare l’indirizzo e-mail non è ancora configurato per questo sito. Avvisa chi gestisce questo sito.',
  'profile.errors.logged_in_as': 'Non è possibile finché hai effettuato l’accesso come :name.',
  'profile.errors.rate_limited': 'Troppi tentativi. Riprova tra :time.',
  'profile.errors.rate_limited_over': 'Ora puoi riprovare.',
  'profile.errors.account_blocked':
    'Il tuo account è bloccato, quindi non può essere modificato. Contatta :support.',
  'profile.errors.account_blocked_no_contact':
    "Il tuo account è bloccato, quindi non può essere modificato. Contatta l'assistenza di OrganiseYou.",
  'profile.errors.organization_blocked':
    'Questa organizzazione è bloccata, quindi qui non si può modificare nulla. Contatta :contact.',
  'profile.errors.organization_blocked_no_contact': 'Questa organizzazione è bloccata.',
  'profile.errors.setup':
    'Il tuo account non può essere modificato da questo sito: non è configurato per farlo. Avvisa chi gestisce questo sito.',
  'profile.errors.network':
    'OrganiseYou non è raggiungibile in questo momento. Controlla la connessione a internet e riprova.',
  'profile.errors.server': 'Qualcosa è andato storto su OrganiseYou. Riprova tra un momento.',

  'profile.time.minutes': '1 minuto | :count minuti',
  'profile.time.seconds': '1 secondo | :count secondi',

  'profile.contact.organiseyou': "l'assistenza di OrganiseYou all'indirizzo :support",
  'profile.contact.organiseyou_no_email': "l'assistenza di OrganiseYou",
};

export default texts;
