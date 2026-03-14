export enum UserRole { Player = 'Player', Facilitator = 'Facilitator' }
export enum SessionStatus { Waiting = 'Waiting', Active = 'Active', Completed = 'Completed' }
export enum OfferStatus { Pending = 'Pending', Accepted = 'Accepted', Rejected = 'Rejected', Countered = 'Countered' }
export enum ConcessionLevel { Hard = 'Hard', Balanced = 'Balanced', Soft = 'Soft' }

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ScenarioRole {
  id: string;
  name: string;
  publicDescription: string;
  secretObjectives: string;
  constraints: string;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  roles: ScenarioRole[];
}

export interface CreateRole {
  name: string;
  publicDescription: string;
  secretObjectives: string;
  constraints: string;
}

export interface CreateScenario {
  title: string;
  description: string;
  roles: CreateRole[];
}

export interface Participant {
  userId: string;
  displayName: string;
  roleName: string;
  isYou: boolean;
}

export interface SessionList {
  id: string;
  code: string;
  scenarioTitle: string;
  facilitatorName: string;
  status: SessionStatus;
  currentRound: number;
  totalRounds: number;
  participantCount: number;
  requiredPlayers: number;
}

export interface SessionDetail {
  id: string;
  code: string;
  scenarioTitle: string;
  facilitatorName: string;
  status: SessionStatus;
  currentRound: number;
  totalRounds: number;
  roundDurationSeconds: number;
  participants: Participant[];
  roles: ScenarioRole[];
}

export interface Offer {
  id: string;
  fromRoleName: string;
  toRoleName: string;
  summary: string;
  details: string;
  concessionLevel: ConcessionLevel;
  status: OfferStatus;
  round: number;
  createdAt: string;
  fromUserName: string;
}

export interface ChatMessage {
  id: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface PlayerStat {
  displayName: string;
  roleName: string;
  offersSent: number;
  offersAccepted: number;
  offersRejected: number;
  messagesSent: number;
}

export interface OfferCount {
  roleName: string;
  count: number;
}

export interface Debrief {
  sessionId: string;
  dealReached: boolean;
  outcome: string;
  playerStats: PlayerStat[];
  offerCounts: OfferCount[];
  allOffers: Offer[];
}
