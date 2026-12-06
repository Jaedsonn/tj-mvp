import type { ExtrajudicialOption, ProblemCategory } from "./types.js";

/**
 * Fonte da verdade do conteúdo jurídico. O texto que o usuário recebe sobre
 * prazos, custos, passos e links sai DAQUI, nunca "inventado" pelo LLM.
 *
 * Keywords: palavras inteiras (sem acento ou com, tanto faz). Use "*" no fim para
 * prefixo (ex.: "cobr*" casa com cobrança/cobrando/cobraram).
 */

const CEJUSC_URL = "https://nupemec.tjba.jus.br/nupemec/capital/";
const NOTIFICACAO_URL = "https://www.cnj.jus.br/cnj-servico-como-fazer-uma-notificacao-extrajudicial/";
const JUIZADO_URL = "https://www7.tjba.jus.br/centraagendamento/cidadao/pesquisar_solicitante.wsp";
const TJBA_URL = "https://www.tjba.jus.br/portal";

const NOTIFICACAO_ALIASES = ["notificacao", "notificar", "cartorio", "notificacao extrajudicial"];
const ACORDO_ALIASES = ["acordo", "amigavel", "negociar", "negociacao", "negociacao direta", "conversar"];
const CEJUSC_ALIASES = ["cejusc", "cejuscs", "conciliacao", "centro de conciliacao"];

export const PROBLEM_CATEGORIES: readonly ProblemCategory[] = [
  {
    id: "dividas_consumo",
    name: "Dívidas e Direito do Consumidor",
    description: "Problemas com bancos, cobranças, produtos defeituosos e negativação do nome",
    keywords: [
      "divida*", "cobr*", "banco", "cartao", "emprestimo*", "financiamento", "consumidor",
      "produto", "defeito*", "defeituoso", "garantia", "assistencia tecnica", "negativ*",
      "nome sujo", "cpf sujo", "limpar meu nome", "limpar o nome", "serasa", "spc", "taxa*",
      "juros", "fatura", "loja", "compra", "comprei", "reembolso", "estorno", "operadora",
      "plano de saude", "conta de luz", "conta de agua",
    ],
    extrajudicialOptions: [
      {
        name: "PROCON",
        aliases: ["procon"],
        type: "presencial ou online",
        description: "órgão público e gratuito de defesa do consumidor",
        when: "Quando a empresa não resolve seu problema (produto com defeito, cobrança indevida etc.)",
        steps: [
          "Procure o PROCON do seu estado ou município (site ou atendimento presencial)",
          "Registre a reclamação levando RG, CPF, comprovante de residência e provas (nota fiscal, faturas, prints)",
          "O PROCON notifica a empresa",
          "Acompanhe a resposta, que costuma sair em até 10 dias",
        ],
        costInfo: "Gratuito",
      },
      {
        name: "Consumidor.gov.br",
        aliases: ["consumidor.gov.br", "consumidor.gov", "consumidor gov", "site do governo", "plataforma"],
        type: "online",
        description: "plataforma online do Governo Federal para reclamar diretamente com a empresa",
        when: "Quando você prefere resolver 100% pela internet e a empresa participa da plataforma",
        steps: [
          "Acesse consumidor.gov.br e faça seu cadastro (pode usar a conta gov.br)",
          "Procure a empresa e registre a reclamação, anexando suas provas",
          "A empresa tem até 10 dias para responder",
          "Avalie a resposta: se não resolver, você ainda pode ir ao PROCON ou ao Juizado",
        ],
        url: "https://www.consumidor.gov.br",
        costInfo: "Gratuito",
      },
      {
        name: "Desenrola Brasil",
        aliases: ["desenrola", "renegociar", "renegociacao"],
        type: "online",
        description: "programa do governo para renegociar dívidas com desconto",
        when: "Quando a dívida é real e você quer renegociar com condições melhores",
        steps: [
          "Acesse o site do Desenrola Brasil com sua conta gov.br",
          "Consulte as dívidas disponíveis para renegociação",
          "Compare as ofertas de desconto e parcelamento",
          "Aceite a que cabe no seu orçamento e guarde o comprovante",
        ],
        url: "https://desenrola.gov.br",
        costInfo: "Gratuito",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "para causas de até 40 salários mínimos",
        when: "Quando as vias extrajudiciais não resolveram",
        costInfo: "Gratuito em 1ª instância; sem advogado até 20 salários mínimos",
        url: JUIZADO_URL,
      },
      {
        name: "Justiça Comum (com advogado)",
        description: "para causas acima de 40 salários mínimos",
        when: "Quando o valor envolvido é maior",
        costInfo: "Advogado obrigatório (ou Defensoria Pública, se você não puder pagar)",
        url: TJBA_URL,
      },
    ],
  },
  {
    id: "familia",
    name: "Questões de Família",
    description: "Pensão alimentícia, divórcio, guarda, partilha e paternidade",
    keywords: [
      "pensao", "alimenticia", "divorcio", "divorciar", "guarda", "filho*", "filha*", "pai", "mae",
      "casamento", "separacao", "separar", "partilha", "paternidade", "heranca", "inventario",
      "ex marido", "ex mulher", "ex esposa", "ex-marido", "ex-mulher", "uniao estavel", "visita*",
    ],
    extrajudicialOptions: [
      {
        name: "Acordo Extrajudicial (Amigável)",
        aliases: ACORDO_ALIASES,
        type: "presencial ou online",
        description: "acordo direto entre as partes, com ou sem advogado",
        when: "Quando os dois lados querem resolver de forma pacífica",
        steps: [
          "Conversem sobre os termos (valor da pensão, guarda, visitas, partilha)",
          "Coloquem o acordo por escrito, com datas e valores",
          "Leve o acordo para ser homologado (validado) pela Justiça",
          "Se não tiver advogado, a Defensoria Pública pode fazer a homologação de graça",
        ],
      },
      {
        name: "CEJUSC (Centro de Conciliação)",
        aliases: CEJUSC_ALIASES,
        type: "presencial",
        description: "centro do tribunal com mediadores especializados em família",
        when: "Quando há dificuldade de negociar sozinhos",
        steps: [
          "Procure o CEJUSC da sua cidade (geralmente funciona no fórum)",
          "Agende uma sessão de conciliação ou mediação",
          "Leve RG, CPF, certidões e comprovantes de renda e despesas",
          "Participe da sessão: o acordo feito lá já tem validade judicial",
        ],
        url: "https://nupemec.tjba.jus.br/nupemec/cejus-capital/",
        costInfo: "Gratuito",
      },
      {
        name: "Cartório (Tabelionato de Notas)",
        aliases: ["cartorio", "tabelionato", "escritura"],
        type: "presencial",
        description: "faz divórcio, partilha e inventário consensuais sem processo",
        when: "Quando há consenso entre todos e não há filhos menores ou incapazes (para divórcio e inventário)",
        steps: [
          "Escolha um cartório de notas e agende atendimento",
          "Contrate um advogado ou procure a Defensoria (a presença de um deles é obrigatória)",
          "Leve certidões, RG, CPF e documentos dos bens",
          "Assine a escritura pública",
        ],
        costInfo: "Varia por estado e pelo valor dos bens (aprox. R$ 300 a R$ 1.000). Há gratuidade para quem comprovar baixa renda",
      },
    ],
    judicialOptions: [
      {
        name: "Defensoria Pública",
        description: "advogado gratuito para quem não pode pagar",
        when: "Quando você precisa entrar com ação (pensão, guarda, divórcio) e não tem condições de pagar advogado",
        costInfo: "Gratuito",
      },
      {
        name: "Advogado particular",
        description: "advogado de família contratado",
        when: "Quando você prefere ou pode contratar um profissional",
        costInfo: "Honorários variam bastante; consulte a tabela da OAB do seu estado",
      },
    ],
  },
  {
    id: "questoes_trabalhistas",
    name: "Questões Trabalhistas",
    description: "Demissão, rescisão, FGTS, salário, férias e outros direitos do trabalhador",
    keywords: [
      "trabalho", "trabalhava", "trabalhista", "emprego", "empregador", "empresa onde trabalho",
      "demissao", "demitid*", "mandado embora", "mandaram embora", "rescisao", "fgts", "ferias",
      "13º", "decimo terceiro", "salario", "horas extras", "hora extra", "patrao", "chefe",
      "carteira assinada", "clt", "seguro desemprego", "aviso previo", "assedio",
    ],
    extrajudicialOptions: [
      {
        name: "Sindicato da categoria",
        aliases: ["sindicato", "sindicatos"],
        type: "presencial",
        description: "o sindicato da sua profissão orienta e pode intermediar a negociação",
        when: "Quando há problemas com o empregador e você quer apoio para negociar",
        steps: [
          "Descubra qual é o sindicato da sua categoria",
          "Vá ao sindicato com carteira de trabalho, contracheques e termo de rescisão (se houver)",
          "Relate o problema",
          "O sindicato pode orientar, conferir cálculos e intermediar um acordo",
        ],
        url: "https://www.gov.br/trabalho-e-emprego/pt-br",
      },
      {
        name: "Notificação Extrajudicial",
        aliases: NOTIFICACAO_ALIASES,
        type: "presencial",
        description: "documento formal cobrando do empregador os direitos não pagos",
        when: "Quando há valores devidos (rescisão, FGTS, salários atrasados)",
        steps: [
          "Liste os direitos não pagos, com datas e valores",
          "Procure um cartório (ou um advogado) para fazer a notificação",
          "A notificação é entregue ao empregador",
          "Aguarde o prazo de resposta e guarde o comprovante de entrega",
        ],
        url: NOTIFICACAO_URL,
        costInfo: "Aproximadamente R$ 50 a R$ 150 no cartório",
      },
      {
        name: "Conciliação trabalhista",
        aliases: [...CEJUSC_ALIASES, "mediacao"],
        type: "presencial",
        description: "tentativa de acordo com ajuda de um conciliador, antes do processo",
        when: "Quando existe abertura para negociar",
        steps: [
          "Procure o sindicato ou o CEJUSC da Justiça do Trabalho",
          "Agende a sessão de conciliação",
          "Leve seus documentos trabalhistas",
          "Participe da sessão e só assine o acordo se estiver de acordo com os valores",
        ],
        costInfo: "Gratuito",
      },
    ],
    judicialOptions: [
      {
        name: "Reclamação Trabalhista",
        description: "processo na Justiça do Trabalho",
        when: "Quando não houve acordo ou os direitos não foram pagos (prazo: até 2 anos após sair do emprego)",
        costInfo: "Pode ser feita sem advogado; há justiça gratuita para quem ganha até 40% do teto do INSS",
      },
    ],
  },
  {
    id: "questoes_vizinhanca",
    name: "Questões de Vizinhança",
    description: "Barulho, obras, muros, árvores, animais e outros conflitos com vizinhos",
    keywords: [
      "vizinho*", "vizinha*", "barulho", "som alto", "perturbacao", "sossego", "obra", "muro",
      "arvore", "animal", "cachorro", "latindo", "construcao", "infiltracao", "goteira", "condominio",
    ],
    extrajudicialOptions: [
      {
        name: "Mediação comunitária",
        aliases: ["mediacao", "mediador", "comunitaria"],
        type: "presencial",
        description: "um mediador neutro ajuda você e o vizinho a conversar",
        when: "Quando vocês querem manter uma boa convivência",
        steps: [
          "Procure um serviço de mediação comunitária ou o CEJUSC",
          "Convide o vizinho para participar",
          "Exponha o problema com calma e ouça o outro lado",
          "Construam juntos um acordo por escrito",
        ],
        costInfo: "Gratuito",
      },
      {
        name: "Notificação Extrajudicial",
        aliases: NOTIFICACAO_ALIASES,
        type: "presencial",
        description: "aviso formal ao vizinho sobre o problema",
        when: "Quando as conversas não resolveram",
        steps: [
          "Documente o problema (fotos, vídeos, horários, testemunhas)",
          "Procure um cartório",
          "Faça a notificação descrevendo o problema e o que você pede",
          "O cartório entrega ao vizinho e você guarda o comprovante",
        ],
        url: NOTIFICACAO_URL,
        costInfo: "Aproximadamente R$ 50 a R$ 150",
      },
      {
        name: "CEJUSC (Centro de Conciliação)",
        aliases: CEJUSC_ALIASES,
        type: "presencial",
        description: "sessão de conciliação no tribunal, sem abrir processo",
        when: "Quando é preciso alguém do Judiciário para intermediar",
        steps: [
          "Procure o CEJUSC da sua cidade",
          "Agende a sessão de conciliação",
          "Leve suas provas",
          "Participe da sessão: o acordo tem validade judicial",
        ],
        url: CEJUSC_URL,
        costInfo: "Gratuito",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "para pedir que o vizinho pare (obrigação de fazer/não fazer) e/ou indenização até 40 salários mínimos",
        when: "Quando o problema continua depois das tentativas de acordo",
        costInfo: "Gratuito em 1ª instância; sem advogado até 20 salários mínimos",
        url: JUIZADO_URL,
      },
      {
        name: "Ação possessória (com advogado)",
        description: "para proteger a posse do imóvel em caso de invasão ou obra irregular",
        when: "Quando há invasão do terreno ou obra que prejudica seu imóvel",
        costInfo: "Advogado necessário (ou Defensoria Pública)",
      },
    ],
  },
  {
    id: "acidentes_transito",
    name: "Acidentes de Trânsito",
    description: "Batidas, danos ao veículo e problemas com seguradoras",
    keywords: [
      "acidente*", "transito", "batida", "bateram", "bati", "colisao", "carro", "moto", "seguro",
      "seguradora", "veiculo", "atropel*", "onibus", "uber", "boletim de ocorrencia",
    ],
    extrajudicialOptions: [
      {
        name: "Acordo Amigável",
        aliases: ACORDO_ALIASES,
        type: "presencial ou online",
        description: "acerto direto com o outro motorista ou a seguradora dele",
        when: "Quando há disposição para resolver sem processo",
        steps: [
          "Reúna provas: fotos, boletim de ocorrência e 3 orçamentos",
          "Entre em contato com a outra parte ou a seguradora dela",
          "Apresente os valores e negocie o pagamento",
          "Formalize o acordo por escrito antes de receber",
        ],
      },
      {
        name: "Acionar o seguro",
        aliases: ["seguro", "seguradora", "acionar"],
        type: "online",
        description: "se você ou a outra parte tem seguro, a seguradora pode cobrir o prejuízo",
        when: "Quando há seguro envolvido no acidente",
        steps: [
          "Ligue para a seguradora e abra o aviso de sinistro",
          "Informe os dados do acidente e da outra parte",
          "Envie os documentos pedidos (boletim de ocorrência, CNH, fotos)",
          "Acompanhe a vistoria e o pagamento da indenização",
        ],
      },
      {
        name: "Notificação Extrajudicial",
        aliases: NOTIFICACAO_ALIASES,
        type: "presencial",
        description: "cobrança formal ao responsável pelo acidente",
        when: "Quando a outra parte não quer pagar os danos",
        steps: [
          "Reúna provas (fotos, boletim de ocorrência, orçamentos)",
          "Procure um cartório e faça a notificação",
          "O cartório entrega ao responsável",
          "Aguarde a resposta e guarde o comprovante",
        ],
        url: NOTIFICACAO_URL,
        costInfo: "Aproximadamente R$ 50 a R$ 150",
      },
      {
        name: "CEJUSC (Centro de Conciliação)",
        aliases: CEJUSC_ALIASES,
        type: "presencial",
        description: "sessão de conciliação gratuita no tribunal",
        when: "Quando a negociação direta não funcionou",
        steps: [
          "Procure o CEJUSC da sua cidade",
          "Solicite uma sessão de conciliação",
          "Leve documentos e provas",
          "Participe da audiência de conciliação",
        ],
        url: CEJUSC_URL,
        costInfo: "Gratuito",
      },
      {
        name: "NPJ (Núcleo de Prática Jurídica)",
        aliases: ["npj", "faculdade", "universidade", "nucleo de pratica"],
        type: "presencial",
        description: "faculdades de Direito que dão orientação jurídica gratuita",
        when: "Quando você precisa de orientação jurídica gratuita",
        steps: [
          "Procure universidades com curso de Direito na sua cidade",
          "Verifique se o NPJ atende o seu tipo de caso",
          "Leve seus documentos",
          "Receba orientação de professores e estudantes",
        ],
        url: "https://direito.ufba.br/npj-nucleo-de-pratica-juridica",
        costInfo: "Gratuito",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "para danos de até 40 salários mínimos",
        when: "Quando não houve acordo",
        costInfo: "Gratuito em 1ª instância; sem advogado até 20 salários mínimos",
        url: JUIZADO_URL,
      },
    ],
  },
  {
    id: "danos_morais",
    name: "Danos Morais",
    description: "Situações que causaram dano à honra, imagem ou dignidade",
    keywords: [
      "dano moral", "danos morais", "humilha*", "constrang*", "ofensa", "ofendeu", "ofendid*",
      "injuria", "difamacao", "difamou", "calunia", "exposicao", "vexatori*", "xingou", "xingad*",
      "racismo", "discriminacao", "preconceito",
    ],
    extrajudicialOptions: [
      {
        name: "Notificação Extrajudicial",
        aliases: NOTIFICACAO_ALIASES,
        type: "presencial",
        description: "documento formal que comunica a outra parte sobre o problema e exige solução",
        when: "Quando você quer registrar formalmente o problema antes de ir à Justiça",
        steps: [
          "Reúna as provas (prints, e-mails, testemunhas, fotos)",
          "Procure um cartório de notas ou um advogado",
          "Descreva o que aconteceu e o que você pede (retratação, indenização)",
          "Aguarde a resposta, normalmente em 10 a 15 dias",
        ],
        url: NOTIFICACAO_URL,
        costInfo: "Aproximadamente R$ 50 a R$ 150",
      },
      {
        name: "Acordo Extrajudicial (Amigável)",
        aliases: ACORDO_ALIASES,
        type: "presencial ou online",
        description: "tentativa de resolver diretamente com a pessoa ou empresa",
        when: "Quando há disposição dos dois lados para resolver",
        steps: [
          "Entre em contato e proponha uma conversa",
          "Explique o problema e o que você espera",
          "Negocie uma solução (retratação, indenização etc.)",
          "Formalize o acordo por escrito",
        ],
      },
      {
        name: "CEJUSC (Centro de Conciliação)",
        aliases: CEJUSC_ALIASES,
        type: "presencial",
        description: "centro do tribunal para fazer acordos sem processo",
        when: "Quando a negociação direta não funcionou",
        steps: [
          "Procure o CEJUSC da sua cidade",
          "Solicite o agendamento de uma conciliação",
          "Compareça na data marcada com suas provas",
          "Um conciliador vai ajudar a construir o acordo",
        ],
        url: CEJUSC_URL,
        costInfo: "Gratuito",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "para causas de até 40 salários mínimos",
        when: "Quando o valor pedido é menor",
        costInfo: "Gratuito em 1ª instância; sem advogado até 20 salários mínimos",
        url: JUIZADO_URL,
      },
      {
        name: "Justiça Comum (com advogado)",
        description: "para causas acima de 40 salários mínimos",
        when: "Quando o dano é grave e de valor alto",
        costInfo: "Advogado obrigatório (ou Defensoria Pública)",
        url: TJBA_URL,
      },
    ],
  },
];

export function getCategory(categoryId: string | undefined): ProblemCategory | undefined {
  return PROBLEM_CATEGORIES.find((c) => c.id === categoryId);
}

export function getOptions(categoryId: string | undefined): readonly ExtrajudicialOption[] {
  return getCategory(categoryId)?.extrajudicialOptions ?? [];
}

export function getOption(
  categoryId: string | undefined,
  optionName: string | undefined,
): ExtrajudicialOption | undefined {
  if (!optionName) return undefined;
  return getOptions(categoryId).find((o) => o.name === optionName);
}
