/**
 * A política de privacidade em português (T-160b, D-044).
 *
 * ⚠ WHY THIS IS A SEPARATE FILE AND NOT A ROW IN `strings.ts`
 * -----------------------------------------------------------
 * Every other string in the app is a label. This is a **compliance artefact**:
 * `privacyPolicy.ts` already says it is *"NOT LEGAL ADVICE AND NOT
 * LAWYER-REVIEWED"* and must be read by somebody qualified before either store
 * submission (T-123). Mixing thirty-five paragraphs of it into the UI catalogue
 * would bury that warning and invite somebody to edit a legal sentence the way
 * they would edit a button.
 *
 * ⚠ **PORTUGUESE AND ENGLISH ONLY — decided with the project lead 2026-08-17.**
 * A German reader is shown the **English** policy with a line saying which
 * languages it exists in. That is deliberate: an honest English policy beats an
 * unverifiable translated one, on the single document where being wrong is a
 * compliance problem rather than a rough edge. The project lead speaks Portuguese
 * and can check this file; nobody here speaks German.
 *
 * ⚠ **THIS TRANSLATION STILL NEEDS THE PROJECT LEAD'S EYE.** It is European
 * Portuguese, written to match the English exactly in *meaning* — not in word
 * order — and to keep D-015's register: plain, short sentences, no jargon, the
 * kind of thing an eighty-year-old will actually read. It addresses the reader as
 * *tu*, as the whole app does (D-098, T-255). Where the English says
 * "we", the Portuguese says "nós" only where dropping it would be ambiguous,
 * because Portuguese does not need the pronoun and the English habit reads as
 * translated.
 *
 * ⚠ **The claims must not drift.** Every sentence here corresponds to one in
 * `privacyPolicy.ts`, and `privacyPolicy.test.ts` checks that both versions make
 * the same promises — no account, no server, nothing collected, and Google seeing
 * the map but never the trip. **If the English changes, this changes.**
 */

import { APP_NAME, DEVELOPER_NAME } from '../brand.ts';
import type { PolicySection } from './privacyPolicy.ts';

export const SECTIONS_PT: PolicySection[] = [
  {
    heading: 'A versão curta',
    paragraphs: [
      `O ${APP_NAME} regista por onde andas durante as férias e mostra-te isso de volta como um mapa. Esse registo fica guardado no teu telemóvel, não num servidor.`,
      'Não há conta e não há registo. Não temos maneira de ver por onde andaste, porque o teu percurso nunca nos é enviado pela aplicação. Não sabemos quem és e não conseguimos descobrir.',
      'O mapa que vês por baixo da tua viagem vem da Google, como na maioria das aplicações de mapas. A Google vê que parte da ilha estás a olhar. A aplicação nunca envia a tua viagem para o mapa.',
      'Ninguém nos paga pelos teus dados. Não há publicidade e nada observa como usas a aplicação. No fim de uma viagem, a aplicação pode perguntar-te se nos queres enviar alguns números dela, nunca o teu percurso. A escolha é tua de cada vez.',
    ],
  },
  {
    heading: 'O que a aplicação regista',
    paragraphs: [
      'Onde o teu telemóvel esteve, e quando. É este o mapa da tua viagem.',
      'O telemóvel calcula isso com o seu próprio serviço de localização. Na maioria dos telemóveis Android esse serviço é da Google, e o que a Google faz com ele depende das definições de localização do teu telemóvel, não desta aplicação.',
      'O que os sensores de movimento do telemóvel dizem que estás a fazer, se o permitires: parado, a andar, a correr, de bicicleta ou num veículo. Ajuda a desenhar a estrada certa, a rua e não o caminho ao lado quando vais de carro, e a distinguir um telemóvel pousado de um em movimento.',
      'Quais dos lugares da aplicação já alcançaste, e quando juntaste cada carimbo.',
      'Um pequeno diário sobre se o registo esteve a funcionar, para que a aplicação te possa dizer se parou.',
    ],
  },
  {
    heading: 'Onde é que isso tudo fica guardado',
    paragraphs: [
      'No teu telemóvel, num espaço que só esta aplicação consegue ler.',
      'A tua viagem é incluída na cópia de segurança normal que o teu telemóvel já faz para o iCloud ou para a Google, se tiveres as cópias de segurança ligadas. É isso que protege as tuas férias se o telemóvel se perder ou avariar a meio. Essa cópia é tua, na tua própria conta e com a tua própria encriptação. Nós não lhe conseguimos chegar, e mais ninguém consegue sem a tua conta.',
      'Podes desligar isso nas definições do telemóvel, no mesmo sítio onde controlas as cópias de segurança de tudo o resto.',
      'Também podes guardar uma cópia da viagem num ficheiro, nas Definições, e restaurá-la mais tarde. O ficheiro contém tudo o que a aplicação registou, incluindo onde dormiste, e vai só para onde o enviares. Mantém-no privado.',
    ],
  },
  {
    heading: 'Quando partilhas a tua viagem',
    paragraphs: [
      'Podes partilhar duas coisas da aplicação: o vídeo da tua viagem e a imagem de um carimbo que recolheste. Nada é partilhado sem seres tu a escolher.',
      'Partilhar é a forma de a tua viagem sair do telemóvel, e vai para onde a enviares, não para nós. Quem vir o vídeo consegue perceber, por alto, por onde andaste. Quem vir um carimbo fica a saber que estiveste nesse lugar, em que dia, e quantos lugares já recolheste.',
      'Antes de fazer o vídeo, a aplicação descobre onde dormiste e remove essa parte do mapa. Remove também os 300 metros à volta dos sítios onde cada dia começa e acaba. Faz isto sempre, e não há nenhuma definição para desligar. Se não conseguir perceber onde estavas alojado, não faz o vídeo de todo, em vez de arriscar mostrar a tua morada.',
      `Os dois levam uma linha a dizer que foram feitos com o ${APP_NAME}, e uma ligação para o nosso site. Podes apagar essa linha antes de enviar.`,
      'As definições também podem preparar um registo para enviar, para ajudar a melhorar a forma como a aplicação reconhece os lugares. Primeiro diz-te o que contém, e são removidos o sítio onde dormiste e os sítios onde cada dia começa e acaba. Se decidires enviá-lo para nós, esse registo é o único percurso que alguma vez recebemos.',
    ],
  },
  {
    heading: 'Os números de uma viagem',
    paragraphs: [
      'Quando uma viagem acaba, a aplicação pode perguntar-te uma vez se nos queres enviar os números dela. Nada é enviado a não ser que toques em Partilhar, e dizer que não muda mais nada.',
      'Os números são: quantos quilómetros de estrada acendeste, quantos carimbos recolheste e de que tipos, quantos dias registaste, o mês em que a viagem acabou e que versão da aplicação tens.',
      'Nunca incluem o teu percurso, nenhum sítio onde estiveste, o dia da tua viagem, nem nada sobre ti ou o teu telemóvel. Nada liga duas viagens à mesma pessoa, por isso não conseguimos saber se duas delas vieram de ti.',
      'Vão para um pequeno servidor nosso. O teu endereço de internet chega lá, como acontece com qualquer site, mas não o guardamos.',
      'Usamos estes números só para perceber como a aplicação é usada, por exemplo, quanto as pessoas andam numa viagem. Nunca os vendemos nem os passamos a ninguém.',
      'Se não tiveres rede quando tocas em Partilhar, a aplicação tenta mais uma vez da próxima vez que a abrires, e depois desiste.',
    ],
  },
  {
    heading: 'O mapa em si',
    paragraphs: [
      'O mapa que vês é da Google, o mesmo mapa usado pela maioria das aplicações num telemóvel Android. É descarregado aos poucos à medida que te deslocas por ele, por isso a Google consegue ver que parte da ilha está no teu ecrã.',
      'O mapa também envia à Google alguns dados seus. São o modelo e a versão do sistema do teu telemóvel, o teu endereço de internet, relatórios de erro se o mapa falhar, um número anónimo que a Google usa para contar os seus utilizadores, e como mexes e aproximas o mapa. É assim que o mapa da Google funciona em todas as aplicações que o usam. Nada disto é a tua viagem.',
      'Esta aplicação não envia a tua viagem à Google. A linha que mostra por onde andaste é desenhada por esta aplicação, por cima do mapa deles, a partir do registo guardado no teu telemóvel. A aplicação nunca lhes envia esse registo, nem a nós.',
      'Isto quer dizer que o mapa precisa de ligação à internet. O registo continua na mesma: a tua viagem continua a ser guardada mesmo sem rede nenhuma, e aparece no mapa assim que tiveres ligação.',
      'A Google tem a sua própria política de privacidade, que cobre o que fazem com esses pedidos de mapa.',
    ],
  },
  {
    heading: 'O que a aplicação pede permissão para fazer',
    paragraphs: [
      'A tua localização. É esta a aplicação inteira; sem ela não há mapa. Podes permitir apenas com a aplicação aberta, e continua a funcionar: és tu que inicias e paras o registo.',
      'A tua localização com a aplicação fechada. É isto que te permite esqueceres-te da aplicação durante uma semana e mesmo assim receberes o teu mapa. Podes dizer que não, e a aplicação continua a funcionar.',
      'Atividade física. É a leitura dos sensores de movimento do telemóvel descrita acima. Podes dizer que não, e a aplicação continua a funcionar.',
      'Notificações. Enquanto regista, o telemóvel mostra que está a registar, como o Android exige. Além disso, a aplicação envia no máximo duas por viagem: uma no primeiro dia para te dizer se o registo está a funcionar, e outra no fim para dizer que o teu mapa está pronto. Também avisa discretamente, sem som, quando ganhas um novo carimbo. Podes desligar esse aviso nas definições do telemóvel.',
      'Depois de uma atualização da aplicação, pode também pedir-te uma vez que a abras, para que o registo continue.',
      'Podes mudar qualquer uma destas mais tarde nas definições do telemóvel, e a aplicação continua com aquilo que permitires.',
    ],
  },
  {
    heading: 'Apagar a tua viagem',
    paragraphs: [
      'As definições têm um botão que apaga tudo o que a aplicação registou. Tem efeito imediato e completo.',
      'Não há conta, por isso não há nada para apagarmos do nosso lado nem nada para nos pedires. Apagar do teu telemóvel é tudo o que há. Os números de viagens que decidiste enviar não se distinguem dos de mais ninguém, por isso não conseguiríamos encontrar os teus para os apagar.',
      'Não guardamos cópia em lado nenhum, por isso apagar não se pode desfazer do nosso lado. Se a cópia de segurança do teu telemóvel ainda guardar uma cópia, essa é tua para remover nas definições do telemóvel.',
      'Desinstalar a aplicação também apaga tudo.',
    ],
  },
  {
    heading: 'Comprar o passaporte completo',
    paragraphs: [
      'Se desbloqueares o passaporte, é o Google Play que recebe o pagamento, não nós. Nunca vemos o teu cartão nem os teus dados bancários.',
      'A Google diz à aplicação que a compra foi feita. A aplicação guarda essa resposta, e a hora da compra, no teu telemóvel, para os teus carimbos ficarem desbloqueados.',
      'O Google Play tem a sua própria política de privacidade, que cobre o pagamento.',
    ],
  },
  {
    heading: 'Quem é responsável, e os teus direitos',
    paragraphs: [
      `A aplicação é feita por ${DEVELOPER_NAME}, o programador indicado no Google Play, que é responsável por esta política.`,
      'Como a aplicação guarda a tua viagem no teu telemóvel, podes vê-la, copiá-la e apagá-la tu mesmo, na aplicação.',
      'Se achares que algo aqui está errado, podes apresentar queixa à autoridade de proteção de dados do sítio onde vives. Em Portugal é a CNPD, em cnpd.pt.',
    ],
  },
  {
    heading: 'Crianças',
    paragraphs: [
      'Esta aplicação não se destina a crianças e não recolhemos conscientemente nada delas. A aplicação não nos envia nada sobre quem alguém é, crianças incluídas.',
    ],
  },
  {
    heading: 'Se esta política mudar',
    paragraphs: [
      'Qualquer alteração aparece aqui e a data no topo muda com ela. Esta página está guardada dentro da aplicação, por isso podes sempre ler a versão que tens de facto, mesmo sem rede.',
    ],
  },
];

/** The contact section, when there is an address to give. */
export const CONTACT_SECTION_PT = (email: string): PolicySection => ({
  heading: 'Falar connosco',
  paragraphs: [
    `Se tiveres alguma questão sobre isto, escreve para ${email}.`,
    'Não vamos conseguir procurar nada sobre a tua viagem, porque não a temos.',
  ],
});
