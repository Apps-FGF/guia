// "ID do cliente" do Google (OAuth), criado no Google Cloud. É o mesmo do G/inga e do G+iro (um cliente para os apps da família).
// É público por natureza: só identifica o app; quem decide o acesso é a própria pessoa, ao entrar com a conta Google dela.
// No Google Cloud, o endereço https://apps-fgf.github.io/guia/ precisa estar nas URIs de redirecionamento autorizadas.
// Vazio = só a opção "sem conta" (dados só neste navegador).
// atalhoDespertador: link do iCloud do atalho "Guia Despertador" pronto (Atalhos › atalho › Compartilhar › Copiar Link do iCloud).
// Preenchido = o app mostra "Instalar o atalho" (um toque). Vazio = o app mostra o passo a passo para montar à mão.
window.GUIA_CONFIG = {
  googleClientId: '963615366217-ku6ostr0b9kv8eah4cgqk3htm5urnrne.apps.googleusercontent.com',
  atalhoDespertador: '',
};
