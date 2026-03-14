import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import * as signalR from '@microsoft/signalr';
import {
  AuthResponse, User, SessionList, SessionDetail,
  Offer, ChatMessage, Debrief, Scenario
} from '../../shared/models/models';

const API = 'http://localhost:8080/api';
const HUB = 'http://localhost:8080/hubs/negotiation';

// ── Auth Service ──────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private _user = new BehaviorSubject<User | null>(null);
  user$ = this._user.asObservable();

  constructor() {
    const saved = localStorage.getItem('tf_user');
    if (saved) this._user.next(JSON.parse(saved));
  }

  get currentUser(): User | null { return this._user.value; }
  get token(): string | null { return localStorage.getItem('tf_token'); }
  get isLoggedIn(): boolean { return !!this.token; }

  register(body: { email: string; password: string; displayName: string; role: string }) {
    return this.http.post<AuthResponse>(`${API}/auth/register`, body).pipe(tap(r => this.save(r)));
  }

  login(body: { email: string; password: string }) {
    return this.http.post<AuthResponse>(`${API}/auth/login`, body).pipe(tap(r => this.save(r)));
  }

  logout() {
    localStorage.removeItem('tf_token');
    localStorage.removeItem('tf_user');
    this._user.next(null);
  }

  private save(r: AuthResponse) {
    localStorage.setItem('tf_token', r.token);
    localStorage.setItem('tf_user', JSON.stringify(r.user));
    this._user.next(r.user);
  }
}

// ── Session Service ───────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class SessionService {
  private http = inject(HttpClient);

  getActive(): Observable<SessionList[]> {
    return this.http.get<SessionList[]>(`${API}/sessions`);
  }

  getById(id: string): Observable<SessionDetail> {
    return this.http.get<SessionDetail>(`${API}/sessions/${id}`);
  }

  create(body: { scenarioId: string; totalRounds: number; roundDurationSeconds: number }) {
    return this.http.post<SessionDetail>(`${API}/sessions`, body);
  }

  join(code: string) {
    return this.http.post<any>(`${API}/sessions/${code}/join`, {});
  }

  start(id: string) {
    return this.http.post(`${API}/sessions/${id}/start`, {});
  }

  getResults(id: string): Observable<Debrief> {
    return this.http.get<Debrief>(`${API}/sessions/${id}/results`);
  }
}

// ── Offer Service ─────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class OfferService {
  private http = inject(HttpClient);

  getAll(sessionId: string): Observable<Offer[]> {
    return this.http.get<Offer[]>(`${API}/sessions/${sessionId}/offers`);
  }

  create(sessionId: string, body: any) {
    return this.http.post<Offer>(`${API}/sessions/${sessionId}/offers`, body);
  }

  updateStatus(sessionId: string, offerId: string, status: string) {
    return this.http.patch<Offer>(`${API}/sessions/${sessionId}/offers/${offerId}/status`, { status });
  }
}

// ── Chat Service ──────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class ChatService {
  private http = inject(HttpClient);

  getAll(sessionId: string): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${API}/sessions/${sessionId}/chat`);
  }
}

// ── Scenario Service ──────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class ScenarioService {
  private http = inject(HttpClient);

  getAll(): Observable<Scenario[]> { return this.http.get<Scenario[]>(`${API}/scenarios`); }

  create(body: CreateScenario) {
    return this.http.post<Scenario>(`${API}/scenarios`, body);
  }
}

// ── SignalR Hub Service ───────────────────────────────────
@Injectable({ providedIn: 'root' })
export class NegotiationHubService {
  private auth = inject(AuthService);
  private connection: signalR.HubConnection | null = null;

  private _offers = new BehaviorSubject<Offer[]>([]);
  private _messages = new BehaviorSubject<ChatMessage[]>([]);
  private _timerSecs = new BehaviorSubject<number>(0);
  private _connected = new BehaviorSubject<boolean>(false);
  private _roundChanged = new BehaviorSubject<any>(null);
  private _sessionEnded = new BehaviorSubject<boolean>(false);

  offers$ = this._offers.asObservable();
  messages$ = this._messages.asObservable();
  timerSecs$ = this._timerSecs.asObservable();
  connected$ = this._connected.asObservable();
  roundChanged$ = this._roundChanged.asObservable();
  sessionEnded$ = this._sessionEnded.asObservable();

  async connect(sessionId: string, existingOffers: Offer[], existingMessages: ChatMessage[]) {
    this._offers.next(existingOffers);
    this._messages.next(existingMessages);

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB, { accessTokenFactory: () => this.auth.token ?? '' })
      .withAutomaticReconnect()
      .build();

    this.connection.on('OfferReceived', (offer: Offer) => {
      this._offers.next([...this._offers.value, offer]);
    });

    this.connection.on('OfferStatusChanged', (updated: Offer) => {
      this._offers.next(this._offers.value.map(o => o.id === updated.id ? updated : o));
    });

    this.connection.on('ChatMessage', (msg: ChatMessage) => {
      this._messages.next([...this._messages.value, msg]);
    });

    this.connection.on('TimerTick', ({ secondsRemaining }: { secondsRemaining: number }) => {
      this._timerSecs.next(secondsRemaining);
    });

    this.connection.on('RoundChanged', (data: any) => {
      this._roundChanged.next(data);
    });

    this.connection.on('SessionEnded', () => {
      this._sessionEnded.next(true);
    });

    this.connection.onreconnected(() => this._connected.next(true));
    this.connection.onclose(() => this._connected.next(false));

    await this.connection.start();
    this._connected.next(true);
    await this.connection.invoke('JoinSession', sessionId);
  }

  async sendOffer(sessionId: string, offer: any) {
    await this.connection?.invoke('SendOffer', sessionId, offer);
  }

  async respondToOffer(sessionId: string, offerId: string, status: string) {
    await this.connection?.invoke('RespondToOffer', sessionId, offerId, status);
  }

  async sendChat(sessionId: string, text: string) {
    await this.connection?.invoke('SendChat', sessionId, text);
  }

  async disconnect() {
    await this.connection?.stop();
    this._connected.next(false);
  }
}
