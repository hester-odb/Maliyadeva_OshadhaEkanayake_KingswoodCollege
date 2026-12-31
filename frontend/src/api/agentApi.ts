import {
  AgentCapabilities,
  AgentChatResponse,
  AgentChatTurn,
} from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export class AgentApi {
  constructor(private readonly client: HttpClient) {}

  public getCapabilities(): Promise<AgentCapabilities> {
    return this.client.get<AgentCapabilities>("/agent/capabilities");
  }

  public chat(message: string, history: AgentChatTurn[]): Promise<AgentChatResponse> {
    return this.client.post<AgentChatResponse>("/agent/chat", {
      message,
      history,
    });
  }
}

export const agentApi = new AgentApi(httpClient);
