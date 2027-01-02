import type { en } from './en.js';

const texts: Record<keyof typeof en, string> = {
  'profile.common.loading': 'Cargando…',
  'profile.common.try_again': 'Reintentar',
  'profile.common.show_password': 'Mostrar contraseña',
  'profile.common.hide_password': 'Ocultar contraseña',

  'profile.card.title': 'Tu cuenta de OrganiseYou',
  'profile.card.one_account':
    'Usas esta única cuenta en OrganiseYou y en todas las organizaciones a las que perteneces. Lo que cambies aquí cambia en todas partes, no solo en :org.',
  'profile.card.one_account_no_org':
    'Usas esta única cuenta en OrganiseYou y en todas las organizaciones a las que perteneces. Lo que cambies aquí cambia en todas partes, no solo aquí.',
  'profile.card.signed_out': 'Has cerrado sesión. Inicia sesión para cambiar tu cuenta.',
  'profile.card.read_only_scope':
    'Este sitio puede mostrar tu cuenta, pero no cambiarla. Avisa a quienes gestionan este sitio si necesitas cambiarla aquí.',

  'profile.details.title': 'Nombre e idioma',
  'profile.details.name': 'Nombre',
  'profile.details.language': 'Idioma',
  'profile.details.language_hint': 'OrganiseYou te escribe y muestra sus pantallas en este idioma.',
  'profile.details.language_not_chosen': 'Sin elegir',
  'profile.details.submit': 'Guardar',
  'profile.details.submitting': 'Guardando…',
  'profile.details.saved': 'Guardado.',
  'profile.details.nothing_changed': 'No ha cambiado nada, así que no se ha guardado nada.',

  'profile.email.title': 'Correo electrónico',
  'profile.email.current': 'Inicias sesión con :email.',
  'profile.email.change': 'Cambiar el correo electrónico',
  'profile.email.new': 'Correo electrónico nuevo',
  'profile.email.new_hint':
    'Enviamos un enlace a la dirección nueva. Tu dirección solo cambia cuando abras ese enlace.',
  'profile.email.current_password': 'Contraseña actual',
  'profile.email.current_password_hint': 'La pedimos para comprobar que eres tú.',
  'profile.email.submit': 'Enviar enlace',
  'profile.email.submitting': 'Enviando…',
  'profile.email.keep': 'Mantener la dirección actual',
  'profile.email.sent_title': 'Revisa tu buzón nuevo',
  'profile.email.sent_body':
    'Hemos enviado un correo a :email. Abre el enlace que contiene en los próximos 60 minutos para empezar a usar esa dirección. Hasta entonces, inicias sesión con :current.',
  'profile.email.sent_old': 'También avisamos a :current, por si no fuiste tú.',
  'profile.email.sent_help':
    '¿No llega nada en unos minutos? Mira en la carpeta de spam o envía el enlace otra vez.',
  'profile.email.resend': 'Enviar el enlace otra vez',
  'profile.email.pending':
    'Hay un cambio a :email en espera. Abre el enlace que enviamos allí antes de :time. Hasta entonces, inicias sesión con :current.',
  'profile.email.cancel_change': 'Cancelar el cambio',
  'profile.email.cancelling': 'Cancelando…',
  'profile.email.cancelled':
    'El cambio está cancelado. Sigues iniciando sesión con :current. El enlace que enviamos ya no funciona.',
  'profile.email.cancelled_elsewhere':
    'El cambio a :email se ha cancelado. Sigues iniciando sesión con :current.',
  'profile.email.expired':
    'El enlace enviado a :email ha caducado, así que tu dirección no ha cambiado. Puedes pedir uno nuevo.',
  'profile.email.changed':
    'Tu correo electrónico ahora es :email. Inicia sesión con él a partir de ahora. Si tu gestor de contraseñas guardó la dirección anterior, actualízala allí.',

  'profile.password.title': 'Contraseña',
  'profile.password.change': 'Cambiar la contraseña',
  'profile.password.current': 'Contraseña actual',
  'profile.password.new': 'Contraseña nueva',
  'profile.password.hint': 'Al menos 8 caracteres, y que no sea tu contraseña actual.',
  'profile.password.consequence':
    'Al guardar, se cierra tu sesión en todos los demás sitios: en otros dispositivos, en otras aplicaciones y en todas las demás organizaciones. Aquí sigues con la sesión iniciada.',
  'profile.password.submit': 'Guardar la contraseña nueva',
  'profile.password.submitting': 'Guardando…',
  'profile.password.keep': 'Mantener la contraseña actual',
  'profile.password.saved':
    'Tu contraseña ha cambiado. Aquí sigues con la sesión iniciada, y en todos los demás sitios se ha cerrado. Hemos enviado un aviso a :email.',

  'profile.no_password.text':
    'Inicias sesión con Google o Microsoft, así que tu cuenta aún no tiene contraseña. Para cambiar tu correo electrónico o establecer una contraseña, elige primero «¿Has olvidado la contraseña?» en la página de inicio de sesión.',

  'profile.errors.name_required': 'Introduce tu nombre.',
  'profile.errors.name_too_long': 'Usa como máximo 255 caracteres.',
  'profile.errors.name_refused': 'Revisa tu nombre: usa de 1 a 255 caracteres.',
  'profile.errors.locale_refused': 'Elige uno de los idiomas de la lista.',
  'profile.errors.email_required': 'Introduce el correo electrónico nuevo.',
  'profile.errors.email_invalid': 'Introduce un correo electrónico como nombre@ejemplo.es.',
  'profile.errors.email_too_long': 'Este correo electrónico es demasiado largo.',
  'profile.errors.email_same': 'Este ya es tu correo electrónico. Introduce uno distinto.',
  'profile.errors.email_refused':
    'Revisa el correo electrónico nuevo: debe ser una dirección válida y distinta de la actual.',
  'profile.errors.current_password_required': 'Introduce tu contraseña actual.',
  'profile.errors.current_password_wrong': 'Esta no es tu contraseña actual.',
  'profile.errors.new_password_required': 'Introduce una contraseña nueva.',
  'profile.errors.password_too_short': 'Usa al menos 8 caracteres.',
  'profile.errors.password_same': 'Elige una contraseña distinta de la actual.',
  'profile.errors.password_refused':
    'Elige otra contraseña: al menos 8 caracteres, y que no sea la actual.',
  'profile.errors.password_unknown':
    'OrganiseYou no ha respondido, así que no sabemos si se guardó tu contraseña nueva. Inténtalo de nuevo. Si entonces no se acepta tu contraseña actual, la nueva se guardó.',
  'profile.errors.invalid_redirect':
    'Cambiar el correo electrónico aún no está configurado para este sitio. Avisa a quienes gestionan este sitio.',
  'profile.errors.logged_in_as': 'No es posible mientras hayas iniciado sesión como :name.',
  'profile.errors.rate_limited': 'Demasiados intentos. Vuelve a intentarlo en :time.',
  'profile.errors.rate_limited_over': 'Ya puedes volver a intentarlo.',
  'profile.errors.account_blocked':
    'Tu cuenta está bloqueada, así que no se puede cambiar. Ponte en contacto con :support.',
  'profile.errors.account_blocked_no_contact':
    'Tu cuenta está bloqueada, así que no se puede cambiar. Ponte en contacto con el soporte de OrganiseYou.',
  'profile.errors.organization_blocked':
    'Esta organización está bloqueada, así que aquí no se puede cambiar nada. Ponte en contacto con :contact.',
  'profile.errors.organization_blocked_no_contact': 'Esta organización está bloqueada.',
  'profile.errors.setup':
    'Tu cuenta no se puede cambiar desde este sitio: no está configurado para ello. Avisa a quienes gestionan este sitio.',
  'profile.errors.network':
    'No se puede conectar con OrganiseYou ahora mismo. Comprueba tu conexión a internet e inténtalo de nuevo.',
  'profile.errors.server': 'Algo ha salido mal en OrganiseYou. Inténtalo de nuevo en un momento.',

  'profile.time.minutes': '1 minuto | :count minutos',
  'profile.time.seconds': '1 segundo | :count segundos',

  'profile.contact.organiseyou': 'el soporte de OrganiseYou en :support',
  'profile.contact.organiseyou_no_email': 'el soporte de OrganiseYou',
};

export default texts;
