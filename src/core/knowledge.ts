/**
 * ===================================================================================
 * BASE DE CONHECIMENTO CENTRAL (KNOWLEDGE BASE)
 * ===================================================================================
 * Este arquivo é a "fonte da verdade" para o chatbot. Ele traduz os fluxos
 * visuais dos mapas mentais em uma estrutura de dados que os agentes de IA podem
 * consultar para guiar a conversa, apresentar opções e fornecer planos de ação.
 *
 * Cada categoria de conflito contém métodos extrajudiciais e judiciais,
 * cada um com descrições e próximos passos práticos para o usuário.
 * ===================================================================================
 */

// --- INTERFACES DE TIPOS (geralmente ficariam em src/types/index.ts) ---

/** Um passo prático e acionável para o usuário seguir. */
export interface ActionableStep {
  title: string;
  details: string;
}

/** Define um método de resolução, seja ele extrajudicial ou judicial. */
export interface ConflictMethod {
  name: string;
  description: string;
  whenToUse: string;
  nextSteps: ActionableStep[];
}

/** Define uma categoria de conflito e os métodos disponíveis para ela. */
export interface ConflictCategory {
  displayName: string;
  extrajudicial: ConflictMethod[];
  judicial: ConflictMethod[];
}

/** A estrutura completa da nossa base de conhecimento. */
export type KnowledgeBase = Record<string, ConflictCategory>;


// --- A BASE DE CONHECIMENTO ---

export const knowledgeBase: KnowledgeBase = {
  danosMorais: {
    displayName: "Danos Morais",
    extrajudicial: [
      {
        name: "Notificação Extrajudicial",
        description: "Um documento formal, geralmente enviado por um advogado, comunicando a outra parte sobre o problema e dando um prazo para uma solução amigável.",
        whenToUse: "Ideal como primeiro passo formal para demonstrar a seriedade da sua reclamação antes de considerar uma ação judicial.",
        nextSteps: [
          { title: "Consulte um Advogado", details: "Um profissional poderá redigir a notificação com os termos técnicos corretos para ter mais efeito." },
          { title: "Reúna as Provas", details: "Junte e-mails, prints de conversas, fotos, contratos e qualquer outra prova que demonstre o dano sofrido." },
        ],
      },
      {
        name: "PROCON",
        description: "Órgão público de defesa do consumidor que intermedia conflitos entre consumidores e empresas de forma gratuita.",
        whenToUse: "Quando o dano moral foi causado por uma empresa em uma relação de consumo (produto com defeito, serviço mal prestado, cobrança indevida).",
        nextSteps: [
          { title: "Verifique o Atendimento", details: "Acesse o site do PROCON do seu estado para ver se o atendimento é presencial (com agendamento) ou online." },
          { title: "Separe os Documentos", details: "Tenha em mãos RG, CPF, comprovante de residência e todos os documentos da reclamação (nota fiscal, contrato, etc.)." },
        ],
      },
      {
        name: "Consumidor.gov.br",
        description: "Uma plataforma online do Governo Federal onde você pode registrar uma reclamação diretamente contra uma empresa cadastrada.",
        whenToUse: "É uma alternativa rápida e totalmente digital ao PROCON para resolver problemas de consumo com empresas que participam da plataforma.",
        nextSteps: [
          { title: "Acesse o Site", details: "Entre em consumidor.gov.br e faça seu cadastro." },
          { title: "Registre a Reclamação", details: "Escolha a empresa, descreva o problema detalhadamente e anexe suas provas. A empresa tem um prazo para responder." },
        ],
      },
      {
        name: "CEJUSC",
        description: "Centro Judiciário de Solução de Conflitos e Cidadania. Promove sessões de conciliação e mediação gratuitas para tentar um acordo.",
        whenToUse: "Quando a questão envolve pessoas físicas ou empresas e você busca um acordo mediado por um terceiro imparcial, sem os custos de um processo.",
        nextSteps: [
          { title: "Localize o CEJUSC", details: "Procure o CEJUSC mais próximo na sua cidade. Geralmente funcionam nos fóruns." },
          { title: "Solicite uma Sessão", details: "Informe-se sobre como agendar uma sessão de conciliação ou mediação para o seu caso." },
        ],
      },
    ],
    judicial: [
      {
        name: "Juizado Especial Cível (Pequenas Causas)",
        description: "Uma via judicial mais rápida, simples e barata para resolver causas de menor complexidade e valor.",
        whenToUse: "Para causas de até 40 salários mínimos. A presença de um advogado é opcional para causas de até 20 salários mínimos e obrigatória para causas entre 20 e 40.",
        nextSteps: [
          { title: "Calcule o Valor da Causa", details: "Some todos os valores envolvidos no seu pedido, incluindo a indenização por danos morais." },
          { title: "Procure o Juizado", details: "Dirija-se ao Juizado Especial Cível (JEC) da sua cidade com seus documentos pessoais e todas as provas." },
        ],
      },
      {
        name: "Justiça Comum",
        description: "A via judicial tradicional, para casos mais complexos ou de valor elevado.",
        whenToUse: "Obrigatória para causas com valor acima de 40 salários mínimos ou que exijam uma prova técnica complexa (perícia).",
        nextSteps: [
          { title: "Contrate um Advogado", details: "A representação por um advogado é obrigatória na Justiça Comum." },
          { title: "Prepare-se para um Processo Mais Longo", details: "Os processos na Justiça Comum costumam ser mais demorados e ter mais etapas que no Juizado Especial." },
        ],
      },
    ],
  },

  familia: {
    displayName: "Questões de Família",
    extrajudicial: [
      {
        name: "Acordo Extrajudicial Amigável",
        description: "As partes, com ou sem a ajuda de advogados, chegam a um consenso sobre questões como pensão, guarda de filhos ou partilha de bens, e formalizam em um documento.",
        whenToUse: "Quando há diálogo e consenso entre as partes. Pode ser feito com a assistência de um ou mais advogados, o que é sempre recomendado.",
        nextSteps: [
          { title: "Dialogar", details: "Converse com a outra parte para entender se um acordo amigável é possível." },
          { title: "Procurar Advogado(s)", details: "Mesmo em acordo, um advogado garante que seus direitos sejam protegidos. Pode ser um advogado para cada parte ou um para ambos." },
        ],
      },
      {
        name: "Advocacia Colaborativa",
        description: "Um método onde as partes e seus respectivos advogados se comprometem a resolver o conflito de forma colaborativa, sem litígio judicial.",
        whenToUse: "Quando as partes desejam uma solução pacífica e estruturada, com apoio profissional, e querem evitar o desgaste de um processo judicial.",
        nextSteps: [
          { title: "Encontrar Profissionais", details: "Procure por advogados especializados em Práticas Colaborativas na sua região." },
          { title: "Assinar o Termo de Participação", details: "Todos se comprometem a não levar o caso à justiça enquanto a negociação estiver em andamento." },
        ],
      },
      {
        name: "CEJUSC",
        description: "Promove sessões de mediação familiar para ajudar a construir acordos sobre guarda, visitação, pensão, entre outros.",
        whenToUse: "Quando o diálogo direto é difícil e a ajuda de um mediador neutro pode facilitar a comunicação e a construção de um acordo.",
        nextSteps: [
          { title: "Localize o CEJUSC", details: "Procure o CEJUSC mais próximo, geralmente localizado no Fórum da sua cidade." },
          { title: "Solicite uma Mediação Familiar", details: "Verifique os procedimentos para agendar uma sessão." },
        ],
      },
      {
        name: "Tabelionato / Cartório",
        description: "Permite realizar procedimentos como divórcio, dissolução de união estável e inventário de forma rápida e direta, desde que haja consenso.",
        whenToUse: "Apenas quando todas as partes são maiores, capazes e estão em total acordo. Para divórcio, não pode haver filhos menores ou incapazes.",
        nextSteps: [
          { title: "Verificar os Requisitos", details: "Confirme se seu caso atende a todos os critérios para a resolução em cartório." },
          { title: "Contratar um Advogado", details: "A presença de um advogado é obrigatória para assistir as partes no ato." },
        ],
      },
    ],
    judicial: [
      {
        name: "Ação de Bens (Divórcio / Herança)",
        description: "Processo judicial para resolver a partilha de bens quando não há acordo entre as partes em um divórcio ou inventário.",
        whenToUse: "Quando não há consenso sobre a divisão do patrimônio, sendo necessário que um juiz decida a questão.",
        nextSteps: [
          { title: "Contratar um Advogado", details: "É indispensável a contratação de um advogado para iniciar e acompanhar o processo." },
          { title: "Levantar Documentação", details: "Reúna todos os documentos dos bens (matrículas de imóveis, documentos de veículos, extratos de investimentos)." },
        ],
      },
    ],
  },
  
  dividasConsumo: {
    displayName: "Dívidas e Relações de Consumo",
    extrajudicial: [
      {
        name: "Negociação Amigável Direta",
        description: "Entrar em contato diretamente com a empresa ou pessoa para quem você deve para tentar negociar a dívida (descontos, parcelamento).",
        whenToUse: "Como primeiro passo, antes que a dívida se torne um problema maior. Muitas empresas têm canais específicos para negociação.",
        nextSteps: [
            { title: "Entre em Contato", details: "Ligue ou use os canais de atendimento da empresa para iniciar a negociação." },
            { title: "Formalize o Acordo", details: "Após chegar a um consenso, peça que o acordo seja enviado por escrito (e-mail, documento) antes de efetuar qualquer pagamento." }
        ]
      },
      {
        name: "Desenrola Brasil",
        description: "Programa do Governo Federal para renegociação de dívidas, oferecendo descontos e condições especiais de pagamento.",
        whenToUse: "Para pessoas físicas com dívidas que se enquadram nos critérios do programa. É preciso verificar se o programa está ativo e se você é elegível.",
        nextSteps: [
            { title: "Acesse a Plataforma Oficial", details: "Utilize o site ou aplicativo oficial do programa para verificar sua elegibilidade e as dívidas disponíveis para negociação." },
            { title: "Escolha a Oferta", details: "Analise as propostas de renegociação e escolha a que melhor se encaixa no seu orçamento." }
        ]
      },
      { name: "PROCON", description: "...", whenToUse: "...", nextSteps: [] },
      { name: "Consumidor.gov.br", description: "...", whenToUse: "...", nextSteps: [] },
      { name: "CEJUSC", description: "...", whenToUse: "...", nextSteps: [] },
    ],
    judicial: [
      { name: "Juizado Especial Cível (Pequenas Causas)", description: "...", whenToUse: "...", nextSteps: [] },
      {
        name: "Ação Civil Pública",
        description: "Uma ação judicial movida por órgãos como o Ministério Público ou associações para defender os direitos de um grupo de consumidores.",
        whenToUse: "Você não inicia essa ação, mas pode ser beneficiado por ela. Acontece quando uma empresa prejudica um grande número de pessoas com a mesma prática abusiva.",
        nextSteps: [
          { title: "Acompanhe Notícias", details: "Fique atento a notícias sobre ações contra a empresa com a qual você teve problemas." },
          { title: "Procure Órgãos de Defesa", details: "Relate seu problema ao Ministério Público ou a associações de defesa do consumidor." }
        ]
      }
    ]
  },

  acidentesTransito: {
    displayName: "Acidentes de Trânsito",
    extrajudicial: [
        {
            name: "Acordo Amigável Direto",
            description: "Resolver a questão diretamente com a outra parte envolvida no acidente, formalizando um acordo sobre o pagamento dos danos.",
            whenToUse: "Para acidentes apenas com danos materiais, onde os envolvidos são colaborativos e concordam sobre a culpa e os valores.",
            nextSteps: [
                { title: "Registre um Boletim de Ocorrência", details: "Mesmo em acordo, faça o B.O. online ou presencial. É uma segurança para ambos." },
                { title: "Faça Orçamentos", details: "Obtenha pelo menos 3 orçamentos em oficinas diferentes para os reparos." },
                { title: "Formalize o Acordo", details: "Escreva um documento simples onde as partes concordam com o valor e a forma de pagamento, e assinem." }
            ]
        },
        {
            name: "Acionar o Seguro",
            description: "Entrar em contato com a sua seguradora (ou a do terceiro, se for o caso) para que ela cubra os custos dos reparos e outros danos previstos na apólice.",
            whenToUse: "Quando um dos envolvidos possui seguro automotivo com cobertura para danos a terceiros ou para o próprio veículo.",
            nextSteps: [
                { title: "Comunique o Sinistro", details: "Ligue para a sua seguradora o mais rápido possível para avisar sobre o acidente." },
                { title: "Envie a Documentação", details: "A seguradora irá solicitar o B.O., CNH, documento do veículo e outras informações." }
            ]
        },
        // CEJUSC e Notificação Extrajudicial também se aplicam.
        { name: "CEJUSC", description: "...", whenToUse: "...", nextSteps: [] },
        { name: "Notificação Extrajudicial", description: "...", whenToUse: "...", nextSteps: [] },
        {
          name: "NPJ (Núcleo de Prática Jurídica)",
          description: "Escritórios de advocacia mantidos por faculdades de Direito, que oferecem assistência jurídica gratuita para a população de baixa renda.",
          whenToUse: "Se você não tem condições de pagar por um advogado para tentar uma notificação ou conciliação.",
          nextSteps: [
            { title: "Encontre um NPJ", details: "Pesquise por faculdades de Direito na sua cidade e entre em contato com o Núcleo de Prática Jurídica." },
            { title: "Verifique os Critérios", details: "Informe-se sobre os critérios de renda e os tipos de caso que eles atendem." }
          ]
        },
    ],
    judicial: [
      // Aqui entraria a Ação de Reparação de Danos na Justiça Comum ou JEC.
      { name: "Juizado Especial Cível (Pequenas Causas)", description: "...", whenToUse: "...", nextSteps: [] },
      { name: "Justiça Comum", description: "...", whenToUse: "...", nextSteps: [] },
    ]
  },

  questoesTrabalhistas: {
    displayName: "Questões Trabalhistas",
    extrajudicial: [
      {
        name: "Sindicato da Categoria",
        description: "O sindicato que representa sua profissão pode oferecer orientação e mediar a negociação de verbas rescisórias e outros direitos com o empregador.",
        whenToUse: "Como um forte aliado para garantir que seus direitos estão sendo calculados e pagos corretamente, especialmente em rescisões.",
        nextSteps: [
          { title: "Identifique seu Sindicato", details: "Descubra qual é o sindicato que representa sua categoria profissional na sua região." },
          { title: "Agende uma Consulta", details: "Entre em contato para obter orientação jurídica e verificar a possibilidade de mediação." }
        ]
      },
      // Notificação Extrajudicial e Acordo Amigável também se aplicam.
      { name: "Notificação Extrajudicial", description: "...", whenToUse: "...", nextSteps: [] },
      { name: "Acordo Amigável Direto", description: "...", whenToUse: "...", nextSteps: [] },
    ],
    judicial: [
      {
        name: "Justiça do Trabalho (Conciliação e Ação)",
        description: "A via judicial especializada para resolver todos os tipos de conflitos entre empregados e empregadores.",
        whenToUse: "Quando as tentativas de acordo amigável falham e você precisa que a justiça reconheça e determine o pagamento dos seus direitos.",
        nextSteps: [
          { title: "Procure um Advogado Trabalhista", details: "É altamente recomendável ter um especialista para te representar." },
          { title: "Primeira Audiência", details: "A primeira etapa na Justiça do Trabalho é sempre uma tentativa de conciliação mediada pelo juiz." }
        ]
      }
    ]
  },

  questoesVizinhanca: {
    displayName: "Questões de Vizinhança",
    extrajudicial: [
      {
        name: "Conciliação",
        description: "Um terceiro neutro (conciliador) ajuda os vizinhos a encontrarem uma solução para o problema (barulho, infiltrações, etc.). Pode ser feita no CEJUSC.",
        whenToUse: "Quando o diálogo direto já se esgotou e é preciso uma ajuda externa para restabelecer a comunicação e encontrar uma solução prática.",
        nextSteps: [
          { title: "Convide o Vizinho", details: "Proponha ao seu vizinho a participação em uma sessão de conciliação para resolver o impasse de forma amigável." },
          { title: "Procure o CEJUSC", details: "Caso ele aceite, vocês podem solicitar juntos uma sessão no CEJUSC." }
        ]
      },
      {
        name: "Mediação",
        description: "Similar à conciliação, mas o mediador foca em restabelecer o diálogo entre as partes para que elas mesmas construam a solução.",
        whenToUse: "Ideal para conflitos onde a relação entre os vizinhos precisa ser preservada a longo prazo.",
        nextSteps: [
          { title: "Busque um Mediador", details: "Existem mediadores privados ou serviços oferecidos por câmaras de mediação e também no CEJUSC." }
        ]
      }
    ],
    judicial: [
      {
        name: "Ações Judiciais Específicas",
        description: "Existem diversas ações na Justiça para problemas de vizinhança, como perturbação do sossego, uso indevido da propriedade, etc.",
        whenToUse: "Quando as tentativas amigáveis falham e o problema persiste, tornando-se a única alternativa para garantir seu direito.",
        nextSteps: [
          { title: "Consulte um Advogado", details: "Um advogado especialista em direito imobiliário ou de vizinhança poderá indicar a ação correta para o seu caso (Nunciação de Obra Nova, Ação de Obrigação de Fazer ou Não Fazer, etc.)." },
          { title: "Produza Provas", details: "Grave vídeos do barulho, tire fotos de danos, faça um boletim de ocorrência e junte testemunhas. Provas são essenciais." }
        ]
      }
    ]
  },
};