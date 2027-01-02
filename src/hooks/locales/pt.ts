import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'A carregar…',
  'profile.common.try_again': 'Tentar novamente',
  'profile.common.show_password': 'Mostrar palavra-passe',
  'profile.common.hide_password': 'Ocultar palavra-passe',

  'profile.card.title': 'A sua conta OrganiseYou',
  'profile.card.one_account':
    'Usa esta conta única no OrganiseYou e em todas as organizações a que pertence. O que alterar aqui altera-se em todo o lado, não apenas em :org.',
  'profile.card.one_account_no_org':
    'Usa esta conta única no OrganiseYou e em todas as organizações a que pertence. O que alterar aqui altera-se em todo o lado, não apenas aqui.',
  'profile.card.signed_out': 'A sua sessão está terminada. Inicie sessão para alterar a sua conta.',
  'profile.card.read_only_scope':
    'Este site pode mostrar a sua conta, mas não a alterar. Avise quem gere este site se precisar de a alterar aqui.',

  'profile.details.title': 'Nome e idioma',
  'profile.details.name': 'Nome',
  'profile.details.language': 'Idioma',
  'profile.details.language_hint': 'O OrganiseYou escreve-lhe e mostra os seus ecrãs neste idioma.',
  'profile.details.language_not_chosen': 'Não escolhido',
  'profile.details.submit': 'Guardar',
  'profile.details.submitting': 'A guardar…',
  'profile.details.saved': 'Guardado.',
  'profile.details.nothing_changed': 'Nada mudou, por isso nada foi guardado.',

  'profile.email.title': 'Endereço de e-mail',
  'profile.email.current': 'Inicia sessão com :email.',
  'profile.email.change': 'Alterar o endereço de e-mail',
  'profile.email.new': 'Novo endereço de e-mail',
  'profile.email.new_hint':
    'Enviamos uma ligação para o novo endereço. O seu endereço só muda depois de abrir essa ligação.',
  'profile.email.current_password': 'Palavra-passe atual',
  'profile.email.current_password_hint': 'Pedimo-la para confirmar que é o próprio.',
  'profile.email.submit': 'Enviar ligação',
  'profile.email.submitting': 'A enviar…',
  'profile.email.keep': 'Manter o endereço atual',
  'profile.email.sent_title': 'Verifique a sua nova caixa de correio',
  'profile.email.sent_body':
    'Enviámos uma mensagem para :email. Abra a ligação que ela contém nos próximos 60 minutos para começar a usar esse endereço. Até lá, inicia sessão com :current.',
  'profile.email.sent_old': 'Também avisamos :current, caso não tenha sido o próprio.',
  'profile.email.sent_help':
    'Sem mensagem ao fim de alguns minutos? Veja a pasta de spam ou envie a ligação novamente.',
  'profile.email.resend': 'Enviar a ligação novamente',
  'profile.email.pending':
    'Há uma alteração para :email em espera. Abra a ligação que enviámos para lá antes de :time. Até lá, inicia sessão com :current.',
  'profile.email.cancel_change': 'Cancelar a alteração',
  'profile.email.cancelling': 'A cancelar…',
  'profile.email.cancelled':
    'A alteração está cancelada. Continua a iniciar sessão com :current. A ligação que enviámos já não funciona.',
  'profile.email.cancelled_elsewhere':
    'A alteração para :email foi cancelada. Continua a iniciar sessão com :current.',
  'profile.email.expired':
    'A ligação enviada para :email expirou, por isso o seu endereço não foi alterado. Pode pedir uma nova.',
  'profile.email.changed':
    'O seu endereço de e-mail é agora :email. Inicie sessão com ele a partir de agora. Se o seu gestor de palavras-passe guardou o endereço antigo, atualize-o lá.',

  'profile.password.title': 'Palavra-passe',
  'profile.password.change': 'Alterar a palavra-passe',
  'profile.password.current': 'Palavra-passe atual',
  'profile.password.new': 'Nova palavra-passe',
  'profile.password.hint': 'Pelo menos 8 caracteres, e diferente da palavra-passe atual.',
  'profile.password.consequence':
    'Ao guardar, a sua sessão termina em todos os outros sítios: noutros dispositivos, noutras aplicações e em todas as outras organizações. Aqui mantém a sessão iniciada.',
  'profile.password.submit': 'Guardar a nova palavra-passe',
  'profile.password.submitting': 'A guardar…',
  'profile.password.keep': 'Manter a palavra-passe atual',
  'profile.password.saved':
    'A sua palavra-passe foi alterada. Aqui mantém a sessão iniciada e em todos os outros sítios ela terminou. Enviámos um aviso para :email.',

  'profile.no_password.text':
    'Inicia sessão com o Google ou a Microsoft, por isso a sua conta ainda não tem palavra-passe. Para alterar o seu endereço de e-mail ou definir uma palavra-passe, escolha primeiro «Esqueceu-se da palavra-passe?» na página de início de sessão.',

  'profile.errors.name_required': 'Introduza o seu nome.',
  'profile.errors.name_too_long': 'Use no máximo 255 caracteres.',
  'profile.errors.name_refused': 'Verifique o seu nome: use de 1 a 255 caracteres.',
  'profile.errors.locale_refused': 'Escolha um dos idiomas da lista.',
  'profile.errors.email_required': 'Introduza o novo endereço de e-mail.',
  'profile.errors.email_invalid': 'Introduza um endereço de e-mail como nome@exemplo.pt.',
  'profile.errors.email_too_long': 'Este endereço de e-mail é demasiado longo.',
  'profile.errors.email_same': 'Este já é o seu endereço de e-mail. Introduza outro.',
  'profile.errors.email_refused':
    'Verifique o novo endereço de e-mail: tem de ser válido e diferente do atual.',
  'profile.errors.current_password_required': 'Introduza a sua palavra-passe atual.',
  'profile.errors.current_password_wrong': 'Esta não é a sua palavra-passe atual.',
  'profile.errors.new_password_required': 'Introduza uma nova palavra-passe.',
  'profile.errors.password_too_short': 'Use pelo menos 8 caracteres.',
  'profile.errors.password_same': 'Escolha uma palavra-passe diferente da atual.',
  'profile.errors.password_refused':
    'Escolha outra palavra-passe: pelo menos 8 caracteres, e diferente da atual.',
  'profile.errors.password_unknown':
    'O OrganiseYou não respondeu, por isso não sabemos se a nova palavra-passe foi guardada. Tente novamente. Se a palavra-passe atual deixar de ser aceite, a nova foi guardada.',
  'profile.errors.invalid_redirect':
    'Alterar o endereço de e-mail ainda não está configurado para este site. Avise quem gere este site.',
  'profile.errors.logged_in_as': 'Não é possível enquanto tiver sessão iniciada como :name.',
  'profile.errors.rate_limited': 'Demasiadas tentativas. Tente novamente dentro de :time.',
  'profile.errors.rate_limited_over': 'Já pode tentar novamente.',
  'profile.errors.account_blocked':
    'A sua conta está bloqueada, por isso não pode ser alterada. Contacte :support.',
  'profile.errors.account_blocked_no_contact':
    'A sua conta está bloqueada, por isso não pode ser alterada. Contacte o suporte do OrganiseYou.',
  'profile.errors.organization_blocked':
    'Esta organização está bloqueada, por isso nada pode ser alterado aqui. Contacte :contact.',
  'profile.errors.organization_blocked_no_contact': 'Esta organização está bloqueada.',
  'profile.errors.setup':
    'A sua conta não pode ser alterada a partir deste site: ele não está configurado para isso. Avise quem gere este site.',
  'profile.errors.network':
    'Não é possível contactar o OrganiseYou neste momento. Verifique a ligação à internet e tente novamente.',
  'profile.errors.server': 'Algo correu mal no OrganiseYou. Tente novamente dentro de instantes.',

  'profile.time.minutes': '1 minuto | :count minutos',
  'profile.time.seconds': '1 segundo | :count segundos',

  'profile.contact.organiseyou': 'o suporte do OrganiseYou em :support',
  'profile.contact.organiseyou_no_email': 'o suporte do OrganiseYou',
};

export default texts;
