import { describe, expect, it } from 'vitest';
import {
  addBotToRoom,
  buildSnapshotForPlayer,
  createEmptyRoom,
  handleGameAction,
  startGameInRoom,
  unlockUltraSpicy
} from '../worker/engine';
import type { Player } from '../worker/types';

function makeRoomWithHumans(count: number) {
  const room = createEmptyRoom('TEST42');
  for (let i = 0; i < count; i++) {
    const p: Player = {
      id: `p${i + 1}`,
      name: `Player ${i + 1}`,
      avatar: 'fox',
      score: 0,
      isHost: i === 0,
      isBot: false,
      connected: true
    };
    room.players.push(p);
  }
  return room;
}

describe('All Are Involved Ultra Spicy (1243) & Who am I? Host-Assign Engine', () => {
  it('locks Ultra Spicy behind passcode 1243 across Most Likely, Impostor, and Tilt It', () => {
    const room = makeRoomWithHumans(3);

    // Blocked before unlock
    expect(startGameInRoom(room, 'most-likely', { pack: 'ultra-spicy' })).toContain('passcode');
    expect(startGameInRoom(room, 'impostor', { category: 'Ultra Spicy' })).toContain('passcode');
    expect(startGameInRoom(room, 'tilt-it', { category: 'Ultra Spicy' })).toContain('passcode');

    // Wrong passcode rejected
    expect(unlockUltraSpicy(room, '9999')).toContain('Incorrect');
    expect(room.ultraSpicyUnlocked).toBe(false);

    // Correct passcode 1243 unlocks all three
    expect(unlockUltraSpicy(room, '1243')).toBeNull();
    expect(room.ultraSpicyUnlocked).toBe(true);

    expect(startGameInRoom(room, 'most-likely', { pack: 'ultra-spicy' })).toBeNull();
    expect(startGameInRoom(room, 'impostor', { category: 'Ultra Spicy' })).toBeNull();
    expect(startGameInRoom(room, 'tilt-it', { category: 'Ultra Spicy' })).toBeNull();
  });

  it('supports Most Likely Famous Movies, Spicy, custom question queue & immediate ask', () => {
    const room = makeRoomWithHumans(2);
    addBotToRoom(room);
    expect(startGameInRoom(room, 'most-likely', { pack: 'movies' })).toBeNull();
    if (room.activeGame?.kind !== 'most-likely') throw new Error('expected most-likely');
    expect(room.activeGame.tag).toBe('movies');

    handleGameAction(room, 'p2', 'add_question', {
      text: 'Who is most likely to spill their drink first?',
      playNow: false
    });
    expect(room.activeGame.customQueue.length).toBe(1);

    handleGameAction(room, 'p1', 'cast_vote', { targetId: 'p2' });
    handleGameAction(room, 'p2', 'cast_vote', { targetId: 'p2' });
    expect(room.activeGame.phase).toBe('reveal');

    handleGameAction(room, 'p1', 'next_prompt');
    expect(room.activeGame.prompt).toBe('Who is most likely to spill their drink first?');
    expect(room.activeGame.addedBy).toBe('Player 2');
  });

  it('supports Who am I? choice between computer-generated and host-typed (with random other player typing host)', () => {
    const room = makeRoomWithHumans(3);
    expect(startGameInRoom(room, 'who-am-i', {}, 'p1')).toBeNull();
    if (room.activeGame?.kind !== 'who-am-i') throw new Error('expected who-am-i');
    expect(room.activeGame.phase).toBe('choose-mode');

    // Choose host-typed mode
    expect(handleGameAction(room, 'p1', 'choose_assign_mode', { mode: 'host' })).toBeNull();
    expect(room.activeGame.phase).toBe('assign');
    const assignerId = room.activeGame.hostAssignerId!;
    expect(['p2', 'p3']).toContain(assignerId);

    // Host submits names for p2 and p3
    expect(
      handleGameAction(room, 'p1', 'submit_other_identities', {
        identities: { p2: 'Iron Man', p3: 'Taylor Swift' }
      })
    ).toBeNull();
    expect(room.activeGame.hostSubmittedOthers).toBe(true);
    expect(room.activeGame.phase).toBe('assign'); // still waiting on random friend!

    // Wrong player cannot submit host's identity
    const otherId = assignerId === 'p2' ? 'p3' : 'p2';
    expect(handleGameAction(room, otherId, 'submit_starter_identity', { identity: 'Shrek' })).toContain('randomly chosen');

    // Random chosen player submits host's identity -> transitions straight to play!
    expect(handleGameAction(room, assignerId, 'submit_starter_identity', { identity: 'Shrek' })).toBeNull();
    expect(room.activeGame.phase).toBe('play');

    // Host never sees their own identity ("Shrek"), while others see it
    const hostSnap = buildSnapshotForPlayer(room, 'p1');
    const friendSnap = buildSnapshotForPlayer(room, 'p2');
    if (hostSnap.activeGame?.kind === 'who-am-i' && friendSnap.activeGame?.kind === 'who-am-i') {
      expect(hostSnap.activeGame.identities.p1).toBeNull();
      expect(hostSnap.activeGame.identities.p2).toBe('Iron Man');
      expect(friendSnap.activeGame.identities.p1).toBe('Shrek');
      expect(friendSnap.activeGame.identities.p2).toBeNull();
    }
  });

  it('supports Who am I? computer-generated mode and Impostor sanitization', () => {
    const room = makeRoomWithHumans(3);
    expect(startGameInRoom(room, 'who-am-i', {}, 'p1')).toBeNull();
    expect(handleGameAction(room, 'p1', 'choose_assign_mode', { mode: 'computer' })).toBeNull();
    expect(room.activeGame?.kind === 'who-am-i' && room.activeGame.phase).toBe('play');

    expect(startGameInRoom(room, 'impostor', { customWord: 'Midnight Taco' })).toBeNull();
    if (room.activeGame?.kind !== 'impostor') throw new Error('expected impostor');
    const impId = room.activeGame.impostorIds[0];
    const impSnap = buildSnapshotForPlayer(room, impId);
    if (impSnap.activeGame?.kind === 'impostor') {
      expect(impSnap.activeGame.secretWord).toBeNull();
    }
  });
});
