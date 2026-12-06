export const STAGES = ["CONFIRMATION", "OPTIONS", "DETAILS", "ACTION_PLAN"] as const;
export type Stage = (typeof STAGES)[number];

export type Role = "user" | "model";

export interface ChatMessage {
  role: Role;
  content: string;
  createdAt?: Date;
}

/** Dados coletados ao longo da conversa guiada (persistidos em collected_data). */
export interface CollectedData {
  problemType?: string;
  selectedOption?: string;
  /** true quando pedimos para o usuário escolher a categoria manualmente. */
  awaitingCategoryChoice?: boolean;
}

export interface ConversationState {
  stage: Stage;
  data: CollectedData;
}

export const INITIAL_STATE: ConversationState = { stage: "CONFIRMATION", data: {} };

export interface ExtrajudicialOption {
  name: string;
  /** Termos que identificam esta opção quando o usuário escreve em vez de digitar o número. */
  aliases: string[];
  type: "presencial" | "online" | "presencial ou online";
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

export interface ProblemCategory {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  extrajudicialOptions: ExtrajudicialOption[];
  judicialOptions: JudicialOption[];
}
