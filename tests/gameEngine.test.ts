import { describe, expect, it } from 'vitest';
import {
  addBotToRoom,
  buildSnapshotForPlayer,
  createEmptyRoom,
  handleGameAction,
  startGameInRoom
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

describe('All Are Involved 4-game simplified engine', () => {
  it('supports Most Likely naughty pack, custom question queue & immediate ask, and reveal', () => {
    const room = makeRoomWithHumans(2);
    addBotToRoom(room);
    expect(startGameInRoom(room, 'most-likely', { pack: 'naughty' })).toBeNull();
    expect(room.activeGame?.kind).toBe('most-likely');
    if (room.activeGame?.kind !== 'most-likely') throw new Error('expected most-likely');
    expect(room.activeGame.isSpicy).toBe(true);

    // Queue a custom question
    handleGameAction(room, 'p2', 'add_question', {
      text: 'Who is most likely to spill their drink first?',
      playNow: false
    });
    expect(room.activeGame.customQueue.length).toBe(1);

    // Vote and auto-reveal
    handleGameAction(room, 'p1', 'cast_vote', { targetId: 'p2' });
    handleGameAction(room, 'p2', 'cast_vote', { targetId: 'p2' });
    expect(room.activeGame.phase).toBe('reveal');

    // Next prompt pulls from the custom queue first
    handleGameAction(room, 'p1', 'next_prompt');
    expect(room.activeGame.prompt).toBe('Who is most likely to spill their drink first?');
    expect(room.activeGame.addedBy).toBe('Player 2');

    // Ask right now replaces immediately
    handleGameAction(room, 'p1', 'add_question', {
      text: 'Who is most likely to send a risky 2 AM text?',
      playNow: true
    });
    expect(room.activeGame.prompt).toBe('Who is most likely to send a risky 2 AM text?');
    expect(room.activeGame.phase).toBe('vote');
  });

  it('runs simplified Impostor with custom word, open clues, and secret sanitization', () => {
    const room = makeRoomWithHumans(3);
    expect(startGameInRoom(room, 'impostor', { customWord: 'Midnight Taco' })).toBeNull();
    const g = room.activeGame!;
    if (g.kind !== 'impostor') throw new Error('expected impostor');
    expect(g.phase).toBe('play');
    expect(g.secretWord).toBe('Midnight Taco');

    const impId = g.impostorIds[0];
    const civId = room.players.find((p) => p.id !== impId)!.id;
    const impSnap = buildSnapshotForPlayer(room, impId);
    const civSnap = buildSnapshotForPlayer(room, civId);

    if (impSnap.activeGame?.kind === 'impostor' && civSnap.activeGame?.kind === 'impostor') {
      expect(impSnap.activeGame.secretWord).toBeNull();
      expect(civSnap.activeGame.secretWord).toBe('Midnight Taco');
    }

    handleGameAction(room, civId, 'add_clue', { text: 'Late night crunch' });
    expect(g.clues.some((c) => c.text === 'Late night crunch')).toBe(true);

    handleGameAction(room, 'p1', 'go_vote');
    handleGameAction(room, 'p1', 'cast_vote', { targetId: impId });
    handleGameAction(room, 'p2', 'cast_vote', { targetId: impId });
    handleGameAction(room, 'p3', 'cast_vote', { targetId: impId });
    expect(g.phase).toBe('reveal');
    expect(g.winner).toBe('group');
  });

  it('runs simplified Tilt It with custom word injection and remote hiding', () => {
    const room = makeRoomWithHumans(2);
    expect(startGameInRoom(room, 'tilt-it', { passThePhone: false })).toBeNull();
    handleGameAction(room, 'p2', 'add_word', { word: 'Inside Joke' });
    handleGameAction(room, 'p1', 'begin_round');

    const guesserSnap = buildSnapshotForPlayer(room, 'p1');
    const friendSnap = buildSnapshotForPlayer(room, 'p2');
    if (guesserSnap.activeGame?.kind === 'tilt-it' && friendSnap.activeGame?.kind === 'tilt-it') {
      expect(guesserSnap.activeGame.currentWord).toBeNull();
      expect(friendSnap.activeGame.currentWord).toBe('Inside Joke');
    }

    handleGameAction(room, 'p2', 'send_clue', { text: 'Something we always laugh about' });
    handleGameAction(room, 'p1', 'answer', { outcome: 'correct' });
    handleGameAction(room, 'p1', 'finish_round');
    expect(room.players[0].score).toBe(1);
  });

  it('runs simplified Who am I? with masked own identity, open questions/clues, and custom name', () => {
    const room = makeRoomWithHumans(2);
    expect(startGameInRoom(room, 'who-am-i')).toBeNull();

    handleGameAction(room, 'p2', 'set_custom_identity', { targetId: 'p1', identity: 'Shrek' });
    const snap1 = buildSnapshotForPlayer(room, 'p1');
    const snap2 = buildSnapshotForPlayer(room, 'p2');
    if (snap1.activeGame?.kind === 'who-am-i' && snap2.activeGame?.kind === 'who-am-i') {
      expect(snap1.activeGame.identities.p1).toBeNull();
      expect(snap2.activeGame.identities.p1).toBe('Shrek');
    }

    handleGameAction(room, 'p1', 'add_entry', { text: 'Am I green?', kind: 'question' });
    const qId = room.activeGame?.kind === 'who-am-i' ? room.activeGame.feed[0].id : '';
    handleGameAction(room, 'p2', 'reply_entry', { entryId: qId, reply: 'yes' });
    handleGameAction(room, 'p2', 'add_entry', { text: 'You love onions!', kind: 'clue' });

    const updatedSnap = buildSnapshotForPlayer(room, 'p1');
    if (updatedSnap.activeGame?.kind === 'who-am-i') {
      expect(updatedSnap.activeGame.feed.length).toBe(2);
      expect(updatedSnap.activeGame.feed.find((e) => e.id === qId)?.yesCount).toBe(1);
    }

    expect(handleGameAction(room, 'p1', 'guess_identity', { guess: 'Shrek' })).toBeNull();
    expect(room.players[0].score).toBe(3);
  });
});
