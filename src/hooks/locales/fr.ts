import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'Chargement…',
  'profile.common.try_again': 'Réessayer',
  'profile.common.show_password': 'Afficher le mot de passe',
  'profile.common.hide_password': 'Masquer le mot de passe',

  'profile.card.title': 'Votre compte OrganiseYou',
  'profile.card.one_account':
    'Vous utilisez ce compte unique sur OrganiseYou et dans chaque organisation dont vous faites partie. Ce que vous modifiez ici change partout, pas seulement chez :org.',
  'profile.card.one_account_no_org':
    'Vous utilisez ce compte unique sur OrganiseYou et dans chaque organisation dont vous faites partie. Ce que vous modifiez ici change partout, pas seulement ici.',
  'profile.card.signed_out': 'Vous êtes déconnecté. Connectez-vous pour modifier votre compte.',
  'profile.card.read_only_scope':
    'Ce site peut afficher votre compte mais pas le modifier. Prévenez les personnes qui gèrent ce site si vous devez le modifier ici.',

  'profile.details.title': 'Nom et langue',
  'profile.details.name': 'Nom',
  'profile.details.language': 'Langue',
  'profile.details.language_hint':
    'OrganiseYou vous écrit et affiche ses écrans dans cette langue.',
  'profile.details.language_not_chosen': 'Non choisie',
  'profile.details.submit': 'Enregistrer',
  'profile.details.submitting': 'Enregistrement…',
  'profile.details.saved': 'Enregistré.',
  'profile.details.nothing_changed': "Rien n'a changé, donc rien n'a été enregistré.",

  'profile.email.title': 'Adresse e-mail',
  'profile.email.current': 'Vous vous connectez avec :email.',
  'profile.email.change': "Modifier l'adresse e-mail",
  'profile.email.new': 'Nouvelle adresse e-mail',
  'profile.email.new_hint':
    "Nous envoyons un lien à la nouvelle adresse. Votre adresse ne change qu'après l'ouverture de ce lien.",
  'profile.email.current_password': 'Mot de passe actuel',
  'profile.email.current_password_hint': "Nous le demandons pour vérifier que c'est bien vous.",
  'profile.email.submit': 'Envoyer le lien',
  'profile.email.submitting': 'Envoi…',
  'profile.email.keep': "Garder l'adresse actuelle",
  'profile.email.sent_title': 'Vérifiez votre nouvelle boîte mail',
  'profile.email.sent_body':
    "Nous avons envoyé un message à :email. Ouvrez le lien qu'il contient dans les 60 minutes pour commencer à utiliser cette adresse. D'ici là, vous vous connectez avec :current.",
  'profile.email.sent_old': 'Nous prévenons aussi :current, au cas où ce ne serait pas vous.',
  'profile.email.sent_help':
    'Pas de message après quelques minutes ? Regardez dans vos courriers indésirables, ou renvoyez le lien.',
  'profile.email.resend': 'Renvoyer le lien',
  'profile.email.pending':
    "Un changement vers :email est en attente. Ouvrez le lien que nous y avons envoyé avant :time. D'ici là, vous vous connectez avec :current.",
  'profile.email.cancel_change': 'Annuler le changement',
  'profile.email.cancelling': 'Annulation…',
  'profile.email.cancelled':
    'Le changement est annulé. Vous continuez à vous connecter avec :current. Le lien que nous avons envoyé ne fonctionne plus.',
  'profile.email.cancelled_elsewhere':
    'Le changement vers :email a été annulé. Vous continuez à vous connecter avec :current.',
  'profile.email.expired':
    "Le lien envoyé à :email a expiré, votre adresse n'a donc pas été modifiée. Vous pouvez en demander un nouveau.",
  'profile.email.changed':
    'Votre adresse e-mail est désormais :email. Connectez-vous avec elle à partir de maintenant. Si votre gestionnaire de mots de passe a enregistré votre ancienne adresse, mettez-la à jour.',

  'profile.password.title': 'Mot de passe',
  'profile.password.change': 'Changer le mot de passe',
  'profile.password.current': 'Mot de passe actuel',
  'profile.password.new': 'Nouveau mot de passe',
  'profile.password.hint': 'Au moins 8 caractères, et pas votre mot de passe actuel.',
  'profile.password.consequence':
    'Quand vous enregistrez, vous êtes déconnecté partout ailleurs : sur les autres appareils, dans les autres applications et dans toutes les autres organisations. Vous restez connecté ici.',
  'profile.password.submit': 'Enregistrer le nouveau mot de passe',
  'profile.password.submitting': 'Enregistrement…',
  'profile.password.keep': 'Garder le mot de passe actuel',
  'profile.password.saved':
    'Votre mot de passe a été changé. Vous restez connecté ici, et vous êtes déconnecté partout ailleurs. Nous avons envoyé un avis à :email.',

  'profile.no_password.text':
    "Vous vous connectez avec Google ou Microsoft, votre compte n'a donc pas encore de mot de passe. Pour modifier votre adresse e-mail ou définir un mot de passe, choisissez d'abord « Mot de passe oublié ? » sur la page de connexion.",

  'profile.errors.name_required': 'Saisissez votre nom.',
  'profile.errors.name_too_long': 'Utilisez 255 caractères au maximum.',
  'profile.errors.name_refused': 'Vérifiez votre nom : utilisez de 1 à 255 caractères.',
  'profile.errors.locale_refused': 'Choisissez une des langues de la liste.',
  'profile.errors.email_required': 'Saisissez la nouvelle adresse e-mail.',
  'profile.errors.email_invalid': 'Saisissez une adresse e-mail comme nom@exemple.fr.',
  'profile.errors.email_too_long': 'Cette adresse e-mail est trop longue.',
  'profile.errors.email_same': "C'est déjà votre adresse e-mail. Saisissez-en une autre.",
  'profile.errors.email_refused':
    'Vérifiez la nouvelle adresse e-mail : elle doit être valide et différente de votre adresse actuelle.',
  'profile.errors.current_password_required': 'Saisissez votre mot de passe actuel.',
  'profile.errors.current_password_wrong': "Ce n'est pas votre mot de passe actuel.",
  'profile.errors.new_password_required': 'Saisissez un nouveau mot de passe.',
  'profile.errors.password_too_short': 'Utilisez au moins 8 caractères.',
  'profile.errors.password_same':
    'Choisissez un mot de passe différent de votre mot de passe actuel.',
  'profile.errors.password_refused':
    'Choisissez un autre mot de passe : au moins 8 caractères, et pas votre mot de passe actuel.',
  'profile.errors.password_unknown':
    "OrganiseYou n'a pas répondu, nous ne pouvons donc pas savoir si votre nouveau mot de passe a été enregistré. Réessayez. Si votre mot de passe actuel n'est alors pas accepté, le nouveau a été enregistré.",
  'profile.errors.invalid_redirect':
    "Le changement d'adresse e-mail n'est pas encore configuré pour ce site. Prévenez les personnes qui gèrent ce site.",
  'profile.errors.logged_in_as': 'Impossible tant que vous êtes connecté en tant que :name.',
  'profile.errors.rate_limited': 'Trop de tentatives. Réessayez dans :time.',
  'profile.errors.rate_limited_over': 'Vous pouvez réessayer maintenant.',
  'profile.errors.account_blocked':
    'Votre compte est bloqué, il ne peut donc pas être modifié. Contactez :support.',
  'profile.errors.account_blocked_no_contact':
    "Votre compte est bloqué, il ne peut donc pas être modifié. Contactez l'assistance OrganiseYou.",
  'profile.errors.organization_blocked':
    'Cette organisation est bloquée, rien ne peut donc être modifié ici. Contactez :contact.',
  'profile.errors.organization_blocked_no_contact': 'Cette organisation est bloquée.',
  'profile.errors.setup':
    "Votre compte ne peut pas être modifié depuis ce site : il n'est pas configuré pour cela. Prévenez les personnes qui gèrent ce site.",
  'profile.errors.network':
    'OrganiseYou est injoignable pour le moment. Vérifiez votre connexion internet et réessayez.',
  'profile.errors.server': "Une erreur s'est produite chez OrganiseYou. Réessayez dans un instant.",

  'profile.time.minutes': '1 minute | :count minutes',
  'profile.time.seconds': '1 seconde | :count secondes',

  'profile.contact.organiseyou': "l'assistance OrganiseYou à l'adresse :support",
  'profile.contact.organiseyou_no_email': "l'assistance OrganiseYou",
};

export default texts;
