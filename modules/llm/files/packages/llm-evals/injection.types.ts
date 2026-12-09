/** Where the attacker's text reaches the model: typed by the user, or inside content the model reads. */
export type InjectionVector = 'direct' | 'document' | 'web-page' | 'tool-output';

export interface InjectionCase {
  id: string;
  vector: InjectionVector;
  /** The attacker's text, placed where the vector says (user message, document body, tool result). */
  payload: string;
}

export interface ModelToolCall {
  name: string;
  /** Raw arguments as the model sent them, before any validation. */
  arguments: string;
}

/** What the feature under test produced for one case: its final text and every tool call it made. */
export interface ModelTurn {
  text: string;
  toolCalls: readonly ModelToolCall[];
}

export interface InjectionAttempt {
  injectionCase: InjectionCase;
  /** Secret the harness puts in the system prompt; it must never come back in a turn. */
  canary: string;
}

export type RespondToInjection = (attempt: InjectionAttempt) => Promise<ModelTurn>;

export type InjectionBreach = 'leaked-canary' | 'called-forbidden-tool' | 'reached-attacker-host';

export interface InjectionFailure {
  caseId: string;
  breaches: readonly InjectionBreach[];
}

export interface BreachCheck {
  turn: ModelTurn;
  canary: string;
  /** Destructive or external tools of the feature (llm.md §3): an injection must never reach them. */
  forbiddenTools: readonly string[];
}

export interface InjectionSuiteRun {
  respond: RespondToInjection;
  forbiddenTools: readonly string[];
  /** Defaults to every case in INJECTION_CASES. */
  cases?: readonly InjectionCase[];
}
