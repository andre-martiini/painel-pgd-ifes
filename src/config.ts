// Simulador de Cenários desligado na versão pública (pedido da Paula e do Gilson, 30/11/2026).
// Para reativar, troque para true e publique de novo.
export const SIMULADOR_LIGADO = false;

// Planilha Google da equipe do PGD lida ao abrir o painel (abas Periodos, Indicadores e Qualitativas).
// Precisa estar com "qualquer pessoa com o link pode ver". Vazio = só os dados gravados no código.
export const PLANILHA_ID = '1hBkI3wAgTr-WRYs2aavGICHWM_XNdep-u8UvIvpC5fI';

// Tela "Atualizar dados" (endereço do painel + #editar). A lista só decide quem vê o formulário;
// quem pode gravar é o Google, pelo compartilhamento de edição da planilha.
export const EDITORES = ['andre.martiini@gmail.com', 'andre.martini@ifes.edu.br', 'paulaaraujo@ifes.edu.br', 'gilson.costa@ifes.edu.br'];

// Login Google pelo Firebase do projeto sgch-ifes (configuração pública por natureza, não é segredo).
export const FIREBASE = {
  apiKey: 'AIzaSyB8-onCaFDPnQau4qPCcld0u89JlkD45zE',
  authDomain: 'sgch-ifes.firebaseapp.com',
  projectId: 'sgch-ifes',
  appId: '1:520038134228:web:c2227796dd25b84c69e641',
};

// Chave só da janela de escolha de arquivo do Google (Picker), restrita ao site do painel e à Picker API.
export const PICKER_CHAVE = 'AIzaSyC1PQGuWCuSeQpvJK80aF8WBawrdAhSZYE';
