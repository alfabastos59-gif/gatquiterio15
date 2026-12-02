/** Silence and deliberate aborts are normal; other errors need another user tap. */
export function microphoneError(error: string): string | null {
  switch (error) {
    case "no-speech":
    case "aborted":
      return null;
    case "not-allowed":
      return "O acesso ao microfone foi bloqueado. Permita o microfone nas configurações deste site e toque no botão novamente. Na pré-visualização, tente também abrir o aplicativo em uma nova aba.";
    case "service-not-allowed":
      return "O navegador bloqueou o reconhecimento de voz. Abra o aplicativo no Chrome ou Edge e permita o microfone.";
    case "audio-capture":
      return "Não foi possível acessar o microfone. Confira se ele está conectado e liberado nas configurações do aparelho e feche outros aplicativos que o estejam usando.";
    case "network":
      return "O serviço de reconhecimento de voz não conseguiu se conectar. Confira sua conexão e toque no microfone para tentar novamente; se continuar, tente no Chrome ou Edge.";
    case "language-not-supported":
      return "Este navegador não oferece reconhecimento de voz em português. Tente no Chrome ou Edge, ou escreva sua pergunta.";
    default:
      return "O reconhecimento de voz foi interrompido. Toque no microfone para tentar novamente ou escreva sua pergunta.";
  }
}