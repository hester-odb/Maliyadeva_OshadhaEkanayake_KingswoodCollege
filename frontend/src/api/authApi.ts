import { AuthPayload, User, UserRole } from "../types/domain";
import { HttpClient, httpClient } from "./httpClient";

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
  role: UserRole;
  district: string;
  phone_mock: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export class AuthApi {
  constructor(private readonly client: HttpClient) {}

  public register(payload: RegisterRequest): Promise<AuthPayload> {
    return this.client.post<AuthPayload>("/auth/register", payload);
  }

  public login(payload: LoginRequest): Promise<AuthPayload> {
    return this.client.post<AuthPayload>("/auth/login", payload);
  }

  public getCurrentProfile(): Promise<{ user: User }> {
    return this.client.get<{ user: User }>("/auth/me");
  }
}

export const authApi = new AuthApi(httpClient);
