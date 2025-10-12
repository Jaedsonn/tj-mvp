export interface ProblemCategory {
  id: string;
  name: string;
  keywords: string[];
  extrajudicialOptions: ExtrajudicialOption[];
  judicialOptions?: JudicialOption[];
  description: string;
}

export interface ExtrajudicialOption {
  name: string;
  type: "presencial" | "online" | "ambos";
  description: string;
  when: string;
  steps: string[];
  url?: string;
  costInfo?: string;
}

export interface JudicialOption {
  name: string;
  description: string;
  when: string;
  costInfo: string;
  url?: string;
}

export const PROBLEM_CATEGORIES: ProblemCategory[] = [
  {
    id: "danos_morais",
    name: "Danos Morais",
    keywords: [
      "dano moral",
      "humilhação",
      "constrangimento",
      "ofensa",
      "injúria",
      "difamação",
      "calúnia",
      "exposição",
      "vexatória",
    ],
    description: "Situações que causaram dano à honra, imagem ou dignidade",
    extrajudicialOptions: [
      {
        name: "Notificação Extrajudicial",
        type: "presencial",
        description:
          "Documento formal que comunica a outra parte sobre o problema e exige solução",
        when: "Quando você quer registrar formalmente o problema antes de ir à Justiça",
        steps: [
          "Procure um cartório de notas",
          "Descreva o que aconteceu e o que você quer",
          "O cartório enviará a notificação",
          "Aguarde resposta em 10-15 dias",
        ],
        costInfo: "R$ 50 a R$ 150 aproximadamente",
      },
      {
        name: "Acordo Extrajudicial (Amigável)",
        type: "ambos",
        description: "Tentativa de resolver diretamente com a pessoa/empresa",
        when: "Quando há disposição de ambas as partes em resolver",
        steps: [
          "Entre em contato e proponha uma conversa",
          "Explique o problema e o que você espera",
          "Negocie uma solução (desculpas, indenização, etc)",
          "Formalize o acordo por escrito",
        ],
      },
      {
        name: "CEJUSCs (Centro de Conciliação)",
        type: "presencial",
        description: "Centro do tribunal para acordos sem processo",
        when: "Quando a negociação direta não funcionou",
        steps: [
          "Acesse o site do tribunal da sua cidade",
          "Solicite agendamento de conciliação",
          "Compareça na data marcada",
          "Um conciliador ajudará no acordo",
        ],
        url: "https://nupemec.tjba.jus.br/nupemec/capital/",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "Para causas de até 40 salários mínimos",
        when: "Quando o valor do dano é menor",
        costInfo: "Sem advogado obrigatório até 20 salários mínimos",
        url: "https://www7.tjba.jus.br/centraagendamento/cidadao/pesquisar_solicitante.wsp",
      },
      {
        name: "Justiça Comum (com advogado)",
        description: "Para causas acima de 40 salários mínimos",
        when: "Quando o dano é grave e de valor alto",
        costInfo: "Advogado obrigatório",
        url: "https://www.tjba.jus.br/portal",
      },
    ],
  },
  {
    id: "familia",
    name: "Questões de Família",
    keywords: [
      "pensão",
      "alimentícia",
      "divórcio",
      "guarda",
      "filho",
      "pai",
      "mãe",
      "casamento",
      "separação",
      "partilha",
      "paternidade",
      "herança",
    ],
    description: "Problemas relacionados a família, divórcio, pensão, guarda",
    extrajudicialOptions: [
      {
        name: "Acordo Extrajudicial (Amigável)",
        type: "ambos",
        description: "Acordo direto entre as partes com ou sem advogado",
        when: "Quando ambos querem resolver de forma pacífica",
        steps: [
          "Conversem sobre os termos (pensão, guarda, partilha)",
          "Formalize o acordo por escrito",
          "Se tiver advogado, leve para homologação",
          "Sem advogado, procure a Defensoria Pública",
        ],
      },
      {
        name: "CEJUSCs",
        type: "presencial",
        description: "Centro de conciliação especializado em família",
        when: "Quando há dificuldade em negociar sozinhos",
        steps: [
          "Acesse o site do CEJUSC da sua cidade",
          "Agende uma sessão de conciliação",
          "Leve documentos (RG, comprovantes)",
          "Participe da mediação com conciliador",
        ],
        url: "https://nupemec.tjba.jus.br/nupemec/cejus-capital/",
      },
      {
        name: "Tabelionato/Cartório",
        type: "presencial",
        description:
          "Para divórcio, partilha, reconhecimento de paternidade sem processo",
        when: "Quando há consenso e não há filhos menores (para divórcio)",
        steps: [
          "Verifique os cartórios da sua cidade",
          "Agende um horário",
          "Leve documentos (certidões, RG, CPF)",
          "Assine a escritura pública",
        ],
        costInfo: "Varia por cartório (R$ 300 a R$ 1.000)",
      },
    ],
    judicialOptions: [
      {
        name: "Defensoria Pública",
        description:
          "Advogado gratuito para quem não pode pagar (até 3 salários mínimos)",
        when: "Quando precisa de advogado e não tem condições de contratar um",
        costInfo: "100% gratuito",
      },
      {
        name: "Advogado Particular",
        description: "Contratar advogado de família",
        when: "Quando prefere ter um advogado particular",
        costInfo: "Valor varia (geralmente R$ 2.000 a R$ 10.000)",
      },
    ],
  },
  {
    id: "dividas_consumo",
    name: "Dívidas e Direito do Consumidor",
    keywords: [
      "dívida",
      "cobrança",
      "banco",
      "cartão",
      "empréstimo",
      "financiamento",
      "consumidor",
      "produto",
      "defeito",
      "garantia",
      "negativação",
      "serasa",
      "spc",
      "taxa",
      "juros",
    ],
    description:
      "Problemas com bancos, cobranças, produtos defeituosos, negativação",
    extrajudicialOptions: [
      {
        name: "PROCON",
        type: "ambos",
        description: "Órgão de defesa do consumidor",
        when: "Quando empresa não resolve seu problema (produto defeituoso, cobrança indevida, etc)",
        steps: [
          "Acesse o site do PROCON do seu estado ou vá presencialmente",
          "Registre sua reclamação com documentos",
          "PROCON notifica a empresa",
          "Aguarde resposta em até 10 dias",
        ],
        url: "https://www.consumidor.gov.br",
      },
      {
        name: "Consumidor.gov.br",
        type: "online",
        description: "Plataforma online do governo federal para reclamações",
        when: "Quando prefere resolver 100% online",
        steps: [
          "Acesse consumidor.gov.br",
          "Faça seu cadastro",
          "Registre reclamação escolhendo a empresa",
          "Acompanhe resposta (empresa tem até 10 dias)",
        ],
        url: "https://www.consumidor.gov.br/pages/principal/?1706923503702",
      },
      {
        name: "Desenrola Brasil",
        type: "online",
        description: "Programa do governo para renegociar dívidas",
        when: "Quando está endividado e quer renegociar com descontos",
        steps: [
          "Acesse o site ou aplicativo Desenrola Brasil",
          "Consulte suas dívidas",
          "Veja as ofertas de renegociação",
          "Aceite a que for melhor para você",
        ],
        url: "https://desenrola.gov.br/novohome",
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "Para causas de até 40 salários mínimos",
        when: "Quando as vias extrajudiciais não resolveram",
        costInfo: "Sem advogado até 20 salários mínimos",
        url: "https://www7.tjba.jus.br/centraagendamento/cidadao/pesquisar_solicitante.wsp",
      },
      {
        name: "Ação Cível Pública",
        description: "Para causas acima de 40 salários mínimos",
        when: "Quando o valor envolvido é maior",
        costInfo: "Advogado obrigatório",
        url: "https://www.tjba.jus.br/portal",
      },
    ],
  },
  {
    id: "acidentes_transito",
    name: "Acidentes de Trânsito",
    keywords: [
      "acidente",
      "trânsito",
      "batida",
      "colisão",
      "carro",
      "moto",
      "seguro",
      "dpvat",
      "dano",
      "veículo",
    ],
    description: "Acidentes de trânsito e problemas com seguros",
    extrajudicialOptions: [
      {
        name: "Notificação Extrajudicial",
        type: "presencial",
        description: "Notificar a outra parte para resolver amigavelmente",
        when: "Quando houve acidente e a outra parte não quer pagar os danos",
        steps: [
          "Reúna provas (fotos, boletim de ocorrência, orçamentos)",
          "Procure um cartório e faça a notificação",
          "Cartório envia para o responsável",
          "Aguarde resposta",
        ],
        costInfo: "R$ 50 a R$ 150",
      },
      {
        name: "Acordo Amigável",
        type: "ambos",
        description: "Acordo direto ou com mediação",
        when: "Quando há disposição de resolver sem processo",
        steps: [
          "Entre em contato com a outra parte ou seguradora",
          "Apresente os valores dos danos",
          "Negocie o pagamento",
          "Formalize acordo por escrito",
        ],
      },
      {
        name: "CEJUSCs",
        type: "presencial",
        description: "Centro de conciliação",
        when: "Quando a negociação direta não funciona",
        steps: [
          "Acesse o site do CEJUSC",
          "Solicite conciliação",
          "Leve documentos e provas",
          "Participe da audiência de conciliação",
        ],
        url: "https://www.cnj.jus.br/cnj-servico-como-fazer-uma-notificacao-extrajudicial/?utm_source=chatgpt.com",
      },
      {
        name: "NPJ (Núcleo de Prática Jurídica)",
        type: "presencial",
        description: "Faculdades de Direito que oferecem assistência gratuita",
        when: "Quando precisa de orientação jurídica gratuita",
        steps: [
          "Procure universidades com curso de Direito",
          "Verifique se tem NPJ disponível",
          "Leve seus documentos",
          "Receba orientação de professores e estudantes",
        ],
        url: "https://direito.ufba.br/npj-nucleo-de-pratica-juridica",
      },
      {
        name: "Seguro",
        type: "online",
        description: "Se você ou a outra parte tem seguro, acione a seguradora",
        when: "Quando há seguro envolvido no acidente",
        steps: [
          "Entre em contato com sua seguradora",
          "Informe sobre o acidente",
          "Envie documentação solicitada",
          "Acompanhe o processo de indenização",
        ],
      },
    ],
    judicialOptions: [
      {
        name: "Juizado Especial Cível",
        description: "Para danos de até 40 salários mínimos",
        when: "Quando não houve acordo",
        costInfo: "Sem advogado até 20 salários mínimos",
      },
    ],
  },
  {
    id: "questoes_trabalhistas",
    name: "Questões Trabalhistas",
    keywords: [
      "trabalho",
      "emprego",
      "demissão",
      "demitido",
      "rescisão",
      "fgts",
      "férias",
      "13º",
      "salário",
      "horas extras",
      "descanso",
      "patrão",
      "chefe",
    ],
    description: "Problemas relacionados a trabalho e direitos trabalhistas",
    extrajudicialOptions: [
      {
        name: "Sindicatos Trabalhistas",
        type: "presencial",
        description: "Sindicato da sua categoria profissional",
        when: "Quando há problemas com empregador",
        steps: [
          "Identifique seu sindicato",
          "Procure o sindicato com seus documentos",
          "Relate o problema",
          "Sindicato pode intermediar negociação",
        ],
        url: "https://www.gov.br/trabalho-e-emprego/pt-br/servicos/sindicatos",
      },
      {
        name: "Notificação Extrajudicial",
        type: "presencial",
        description: "Notificar empregador sobre direitos não pagos",
        when: "Quando há valores devidos (rescisão, FGTS, etc)",
        steps: [
          "Liste os direitos não pagos",
          "Procure cartório e faça notificação",
          "Cartório envia ao empregador",
          "Aguarde resposta",
        ],
        costInfo: "R$ 50 a R$ 150",
      },
      {
        name: "Conciliação",
        type: "presencial",
        description: "Tentativa de acordo antes do processo",
        when: "Quando há abertura para negociar",
        steps: [
          "Procure o sindicato ou CEJUSC Trabalhista",
          "Agende sessão de conciliação",
          "Leve documentos trabalhistas",
          "Participe da mediação",
        ],
      },
    ],
    judicialOptions: [
      {
        name: "Reclamação Trabalhista",
        description: "Processo na Justiça do Trabalho",
        when: "Quando não houve acordo ou direitos não foram pagos",
        costInfo:
          "Gratuito para trabalhador que ganha até 40% do teto do INSS. Acima disso, pode precisar de advogado",
      },
    ],
  },
  {
    id: "questoes_vizinhanca",
    name: "Questões de Vizinhança",
    keywords: [
      "vizinho",
      "barulho",
      "som alto",
      "perturbação",
      "sossego",
      "obra",
      "muro",
      "árvore",
      "animal",
      "cachorro",
      "construção",
    ],
    description: "Problemas com vizinhos (barulho, obras, etc)",
    extrajudicialOptions: [
      {
        name: "Conciliação",
        type: "presencial",
        description: "Mediação entre você e o vizinho",
        when: "Quando há conflito que pode ser resolvido com diálogo",
        steps: [
          "Procure CEJUSC ou mediação comunitária",
          "Agende sessão de mediação",
          "Compareça com o vizinho",
          "Mediador ajudará a encontrar solução",
        ],
      },
      {
        name: "Notificação Extrajudicial",
        type: "presencial",
        description: "Notificar formalmente sobre o problema",
        when: "Quando conversas não resolveram",
        steps: [
          "Documente o problema (fotos, vídeos, testemunhas)",
          "Procure cartório",
          "Faça notificação descrevendo o problema",
          "Cartório envia ao vizinho",
        ],
        costInfo: "R$ 50 a R$ 150",
        url: "https://www.cnj.jus.br/cnj-servico-como-fazer-uma-notificacao-extrajudicial/?utm_source=chatgpt.com%20Notifica%C3%A7%C3%A3o%20extrajudicial%20PROCON",
      },
      {
        name: "Mediação",
        type: "presencial",
        description: "Processo facilitado por mediador neutro",
        when: "Quando querem manter boa convivência",
        steps: [
          "Procure serviços de mediação comunitária",
          "Convide o vizinho para participar",
          "Exponha os problemas",
          "Construam acordo juntos",
        ],
      },
    ],
    judicialOptions: [
      {
        name: "Ações Possessórias",
        description:
          "Nunciação de Obra Nova, Responsabilidade Civil, Usucapião, Obrigação de fazer ou não fazer",
        when: "Quando o problema envolve propriedade, invasão, danos",
        costInfo: "Depende do valor da causa e se usa Defensoria ou advogado",
      },
      {
        name: "Ação Possessória",
        description: "Para proteger sua posse do imóvel",
        when: "Quando há invasão ou perturbação da posse",
        costInfo: "Advogado necessário",
      },
    ],
  },
];

export function identifyProblemCategory(message: string): ProblemCategory {
  const messageNormalized = message.toLowerCase();

  for (const category of PROBLEM_CATEGORIES) {
    for (const keyword of category.keywords) {
      if (messageNormalized.includes(keyword.toLowerCase())) {
        return category;
      }
    }
  }

  return PROBLEM_CATEGORIES[0];
}

export function getOptionsForCategory(
  categoryId: string
): ExtrajudicialOption[] {
  const category = PROBLEM_CATEGORIES.find((cat) => cat.id === categoryId);
  return category?.extrajudicialOptions || [];
}

export function getOptionDetails(
  categoryId: string,
  optionName: string
): ExtrajudicialOption | undefined {
  const category = PROBLEM_CATEGORIES.find((cat) => cat.id === categoryId);
  return category?.extrajudicialOptions.find(
    (opt) => opt.name.toLowerCase() === optionName.toLowerCase()
  );
}
