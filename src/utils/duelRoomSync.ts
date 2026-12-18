import { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export type DuelRoomStatus = 'waiting' | 'ready' | 'playing' | 'finished';

export interface DuelRoomDoc {
  roomCode: string;
  hostUid: string;
  hostName: string;
  hostFighter: string;
  guestUid: string;
  guestName: string;
  guestFighter: string;
  arena: string;
  status: DuelRoomStatus;
  hostReady: boolean;
  guestReady: boolean;
  offerSdp: string;
  answerSdp: string;
  matchNonce: number;
}

export interface FighterSyncSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number;
  energy: number;
  action: string;
  actionTimer: number;
  actionDuration: number;
  comboCount: number;
  isBlocking: boolean;
}

export interface ProjectileSyncSnapshot {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  radius: number;
  damage: number;
  color: string;
  glow: string;
  style: string;
  isSuper: boolean;
  life: number;
}

export interface GuestInputPacket {
  left: boolean;
  right: boolean;
  jump: boolean;
  crouch: boolean;
  guard: boolean;
  attackKind: '' | 'punch' | 'kick' | 'special' | 'super';
  attackSeq: number;
  seq: number;
}

export interface HostStatePacket {
  matchState: string;
  round: number;
  timer: number;
  p1Wins: number;
  p2Wins: number;
  p1Score: number;
  p2Score: number;
  bannerText: string;
  bannerSub: string;
  matchWinner: '' | 'P1' | 'P2' | 'DRAW';
  sfxSeq: number;
  sfxType: string;
  seq: number;
  p1: FighterSyncSnapshot;
  p2: FighterSyncSnapshot;
  projectiles?: ProjectileSyncSnapshot[];
}

export type DuelControlPacket =
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number }
  | { type: 'chat'; kind?: 'chat' | 'reaction'; sender: string; text: string; nonce: number }
  | { type: 'rematch'; sender: string; nonce: number };

export interface QuickChatPacket {
  senderUid: string;
  senderName: string;
  kind: 'chat' | 'reaction' | 'rematch';
  text: string;
  nonce: number;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function sanitizeDuelName(name?: string | null): string {
  const cleaned = (name || '')
    .replace(/[^a-zA-Z0-9 _\-.]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned || 'Fighter';
}

export async function createDuelRoom(params: {
  user: User;
  hostFighter: string;
  guestFighter: string;
  arena: string;
}): Promise<DuelRoomDoc> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const roomCode = generateRoomCode();
    const path = `duelRooms/${roomCode}`;
    const roomRef = doc(db, 'duelRooms', roomCode);
    try {
      const existing = await getDoc(roomRef);
      if (existing.exists()) continue;

      const hostName = sanitizeDuelName(params.user.displayName);
      const roomPayload: DuelRoomDoc = {
        roomCode,
        hostUid: params.user.uid,
        hostName,
        hostFighter: params.hostFighter,
        guestUid: '',
        guestName: '',
        guestFighter: params.guestFighter,
        arena: params.arena,
        status: 'waiting',
        hostReady: true,
        guestReady: false,
        offerSdp: '',
        answerSdp: '',
        matchNonce: 0,
      };

      await setDoc(roomRef, {
        ...roomPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return roomPayload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  throw new Error('Could not allocate a unique room code. Please try again.');
}

export async function joinDuelRoom(params: {
  roomCode: string;
  user: User;
  guestFighter: string;
}): Promise<DuelRoomDoc> {
  const code = normalizeRoomCode(params.roomCode);
  if (code.length !== 6) {
    throw new Error('Enter a valid 6-character room code.');
  }
  const path = `duelRooms/${code}`;
  const roomRef = doc(db, 'duelRooms', code);

  let snap;
  try {
    snap = await getDoc(roomRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap || !snap.exists()) {
    throw new Error('Room not found. Double-check the 6-character code.');
  }

  const data = snap.data() as Partial<DuelRoomDoc>;
  if (data.status === 'finished') {
    throw new Error('This match room has already ended.');
  }

  const guestName = sanitizeDuelName(params.user.displayName);
  const existingGuestUid = typeof data.guestUid === 'string' ? data.guestUid : '';

  if (existingGuestUid && existingGuestUid !== params.user.uid) {
    throw new Error('Room is full — another player has already joined.');
  }

  if (!existingGuestUid) {
    try {
      await updateDoc(roomRef, {
        guestUid: params.user.uid,
        guestName,
        guestFighter: params.guestFighter,
        guestReady: true,
        status: 'ready',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    roomCode: code,
    hostUid: String(data.hostUid || ''),
    hostName: String(data.hostName || 'Host'),
    hostFighter: String(data.hostFighter || 'RYO'),
    guestUid: params.user.uid,
    guestName,
    guestFighter: existingGuestUid ? String(data.guestFighter || params.guestFighter) : params.guestFighter,
    arena: String(data.arena || 'Chinese New Year'),
    status: existingGuestUid ? ((data.status as DuelRoomStatus) || 'ready') : 'ready',
    hostReady: Boolean(data.hostReady ?? true),
    guestReady: true,
    offerSdp: String(data.offerSdp || ''),
    answerSdp: String(data.answerSdp || ''),
    matchNonce: typeof data.matchNonce === 'number' ? data.matchNonce : 0,
  };
}

export async function updateHostDuelRoom(
  roomCode: string,
  patch: Partial<
    Pick<
      DuelRoomDoc,
      'hostFighter' | 'arena' | 'hostReady' | 'status' | 'offerSdp' | 'matchNonce'
    >
  >
): Promise<void> {
  const path = `duelRooms/${roomCode}`;
  try {
    await updateDoc(doc(db, 'duelRooms', roomCode), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGuestDuelRoom(
  roomCode: string,
  patch: Partial<Pick<DuelRoomDoc, 'guestFighter' | 'guestReady' | 'answerSdp'>>
): Promise<void> {
  const path = `duelRooms/${roomCode}`;
  try {
    await updateDoc(doc(db, 'duelRooms', roomCode), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveOrCloseDuelRoom(
  roomCode: string,
  role: 'host' | 'guest'
): Promise<void> {
  const path = `duelRooms/${roomCode}`;
  const roomRef = doc(db, 'duelRooms', roomCode);
  try {
    if (role === 'host') {
      const snap = await getDoc(roomRef);
      if (!snap.exists()) return;
      const data = snap.data() as Partial<DuelRoomDoc>;
      if (!data.guestUid && data.status === 'waiting') {
        await deleteDoc(roomRef);
      } else if (data.status !== 'finished') {
        await updateDoc(roomRef, {
          status: 'finished',
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await updateDoc(roomRef, {
        guestUid: '',
        guestName: '',
        guestReady: false,
        status: 'waiting',
        offerSdp: '',
        answerSdp: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Best-effort cleanup when leaving room
  }
}

export function subscribeDuelRoom(
  roomCode: string,
  onRoom: (room: DuelRoomDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `duelRooms/${roomCode}`;
  return onSnapshot(
    doc(db, 'duelRooms', roomCode),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      const d = snap.data() as Partial<DuelRoomDoc>;
      onRoom({
        roomCode: String(d.roomCode || roomCode),
        hostUid: String(d.hostUid || ''),
        hostName: String(d.hostName || 'Player 1'),
        hostFighter: String(d.hostFighter || 'RYO'),
        guestUid: String(d.guestUid || ''),
        guestName: String(d.guestName || ''),
        guestFighter: String(d.guestFighter || 'KAI'),
        arena: String(d.arena || 'Chinese New Year'),
        status: (d.status as DuelRoomStatus) || 'waiting',
        hostReady: Boolean(d.hostReady ?? true),
        guestReady: Boolean(d.guestReady ?? false),
        offerSdp: String(d.offerSdp || ''),
        answerSdp: String(d.answerSdp || ''),
        matchNonce: typeof d.matchNonce === 'number' ? d.matchNonce : 0,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function writeGuestInputFallback(
  roomCode: string,
  uid: string,
  pkt: GuestInputPacket
): Promise<void> {
  const path = `duelRooms/${roomCode}/guestInput/current`;
  try {
    await setDoc(doc(db, 'duelRooms', roomCode, 'guestInput', 'current'), {
      senderUid: uid,
      left: pkt.left,
      right: pkt.right,
      jump: pkt.jump,
      crouch: pkt.crouch,
      guard: pkt.guard,
      attackKind: pkt.attackKind,
      attackSeq: pkt.attackSeq,
      seq: pkt.seq,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function writeHostStateFallback(
  roomCode: string,
  uid: string,
  pkt: HostStatePacket
): Promise<void> {
  const path = `duelRooms/${roomCode}/hostState/current`;
  try {
    await setDoc(doc(db, 'duelRooms', roomCode, 'hostState', 'current'), {
      senderUid: uid,
      matchState: pkt.matchState,
      round: pkt.round,
      timer: pkt.timer,
      p1Wins: pkt.p1Wins,
      p2Wins: pkt.p2Wins,
      p1Score: pkt.p1Score,
      p2Score: pkt.p2Score,
      bannerText: pkt.bannerText.slice(0, 64),
      bannerSub: pkt.bannerSub.slice(0, 64),
      matchWinner: pkt.matchWinner,
      sfxSeq: pkt.sfxSeq,
      sfxType: pkt.sfxType.slice(0, 16),
      seq: pkt.seq,
      p1: {
        x: Math.round(pkt.p1.x * 10) / 10,
        y: Math.round(pkt.p1.y * 10) / 10,
        vx: Math.round(pkt.p1.vx * 100) / 100,
        vy: Math.round(pkt.p1.vy * 100) / 100,
        facing: pkt.p1.facing,
        hp: Math.max(0, Math.min(100, Math.round(pkt.p1.hp * 10) / 10)),
        displayHp: Math.max(0, Math.min(100, Math.round(pkt.p1.displayHp * 10) / 10)),
        energy: Math.max(0, Math.min(100, Math.round(pkt.p1.energy * 10) / 10)),
        action: pkt.p1.action,
        actionTimer: Math.round(pkt.p1.actionTimer),
        actionDuration: Math.round(pkt.p1.actionDuration),
        comboCount: Math.max(0, Math.min(99, Math.round(pkt.p1.comboCount))),
        isBlocking: Boolean(pkt.p1.isBlocking),
      },
      p2: {
        x: Math.round(pkt.p2.x * 10) / 10,
        y: Math.round(pkt.p2.y * 10) / 10,
        vx: Math.round(pkt.p2.vx * 100) / 100,
        vy: Math.round(pkt.p2.vy * 100) / 100,
        facing: pkt.p2.facing,
        hp: Math.max(0, Math.min(100, Math.round(pkt.p2.hp * 10) / 10)),
        displayHp: Math.max(0, Math.min(100, Math.round(pkt.p2.displayHp * 10) / 10)),
        energy: Math.max(0, Math.min(100, Math.round(pkt.p2.energy * 10) / 10)),
        action: pkt.p2.action,
        actionTimer: Math.round(pkt.p2.actionTimer),
        actionDuration: Math.round(pkt.p2.actionDuration),
        comboCount: Math.max(0, Math.min(99, Math.round(pkt.p2.comboCount))),
        isBlocking: Boolean(pkt.p2.isBlocking),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeGuestInputFallback(
  roomCode: string,
  onInput: (pkt: GuestInputPacket) => void
): Unsubscribe {
  const path = `duelRooms/${roomCode}/guestInput/current`;
  return onSnapshot(
    doc(db, 'duelRooms', roomCode, 'guestInput', 'current'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onInput({
        left: Boolean(d.left),
        right: Boolean(d.right),
        jump: Boolean(d.jump),
        crouch: Boolean(d.crouch),
        guard: Boolean(d.guard),
        attackKind: (d.attackKind as GuestInputPacket['attackKind']) || '',
        attackSeq: Number(d.attackSeq || 0),
        seq: Number(d.seq || 0),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Ignore transient fallback listener errors if room closed
      }
    }
  );
}

export function subscribeHostStateFallback(
  roomCode: string,
  onState: (pkt: HostStatePacket) => void
): Unsubscribe {
  const path = `duelRooms/${roomCode}/hostState/current`;
  return onSnapshot(
    doc(db, 'duelRooms', roomCode, 'hostState', 'current'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      if (!d.p1 || !d.p2) return;
      onState({
        matchState: String(d.matchState || 'FIGHTING'),
        round: Number(d.round || 1),
        timer: Number(d.timer ?? 99),
        p1Wins: Number(d.p1Wins || 0),
        p2Wins: Number(d.p2Wins || 0),
        p1Score: Number(d.p1Score || 0),
        p2Score: Number(d.p2Score || 0),
        bannerText: String(d.bannerText || ''),
        bannerSub: String(d.bannerSub || ''),
        matchWinner: (d.matchWinner as HostStatePacket['matchWinner']) || '',
        sfxSeq: Number(d.sfxSeq || 0),
        sfxType: String(d.sfxType || ''),
        seq: Number(d.seq || 0),
        p1: d.p1 as FighterSyncSnapshot,
        p2: d.p2 as FighterSyncSnapshot,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Ignore transient fallback listener errors if room closed
      }
    }
  );
}

export async function writeQuickChatFallback(
  roomCode: string,
  uid: string,
  senderName: string,
  kind: 'chat' | 'reaction' | 'rematch',
  text: string,
  nonce: number
): Promise<void> {
  const path = `duelRooms/${roomCode}/quickChat/latest`;
  try {
    await setDoc(doc(db, 'duelRooms', roomCode, 'quickChat', 'latest'), {
      senderUid: uid,
      senderName: sanitizeDuelName(senderName),
      kind,
      text: text.trim().slice(0, 48) || 'GG!',
      nonce: Math.max(0, Math.floor(nonce)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeQuickChatFallback(
  roomCode: string,
  onPacket: (pkt: QuickChatPacket) => void
): Unsubscribe {
  const path = `duelRooms/${roomCode}/quickChat/latest`;
  return onSnapshot(
    doc(db, 'duelRooms', roomCode, 'quickChat', 'latest'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onPacket({
        senderUid: String(d.senderUid || ''),
        senderName: String(d.senderName || 'Player'),
        kind: (d.kind as QuickChatPacket['kind']) || 'chat',
        text: String(d.text || ''),
        nonce: Number(d.nonce || 0),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Ignore transient fallback listener errors if room closed
      }
    }
  );
}

export const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export async function waitForIceGathering(
  pc: RTCPeerConnection,
  timeoutMs = 1200
): Promise<string> {
  if (pc.iceGatheringState === 'complete' && pc.localDescription?.sdp) {
    return pc.localDescription.sdp;
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      window.clearTimeout(timer);
      resolve(pc.localDescription?.sdp || '');
    };
    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') {
        finish();
      }
    };
    const timer = window.setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onStateChange);
  });
}
