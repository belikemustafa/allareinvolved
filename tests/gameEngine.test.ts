import { describe, expect, it } from 'vitest';
import {
  addBotToRoom,
  buildSnapshotForPlayer,
  createEmptyRoom,
  handleGameAction,
  scoreOneInHundredEntries,
  startGameInRoom
} from '../worker/engine';
import { ONE_IN_HUNDRED_PROMPTS } from '../src/data/decks';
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

describe('All Are Involved multiplayer engine', () => {
  it('sanitizes Impostor secret word so impostors never receive it before reveal', () => {
    const room = makeRoomWithHumans(4);
    const err = startGameInRoom(room, 'impostor', { mode: 'one-word', category: 'Food' });
    expect(err).toBeNull();
    expect(room.activeGame?.kind).toBe('impostor');

    const game = room.activeGame!;
    if (game.kind !== 'impostor') throw new Error('expected impostor');
    const impId = game.impostorIds[0];
    const civId = room.players.find((p) => !game.impostorIds.includes(p.id))!.id;

    const impSnap = buildSnapshotForPlayer(room, impId);
    const civSnap = buildSnapshotForPlayer(room, civId);

    expect(impSnap.activeGame?.kind).toBe('impostor');
    if (impSnap.activeGame?.kind === 'impostor' && civSnap.activeGame?.kind === 'impostor') {
      expect(impSnap.activeGame.isImpostor).toBe(true);
      expect(impSnap.activeGame.secretWord).toBeNull();
      expect(civSnap.activeGame.isImpostor).toBe(false);
      expect(civSnap.activeGame.secretWord).toBe(game.secretWord);
    }
  });

  it('gives caught impostor a final guess and awards group victory on miss', () => {
    const room = makeRoomWithHumans(3);
    startGameInRoom(room, 'impostor', { category: 'Food' });
    const game = room.activeGame!;
    if (game.kind !== 'impostor') throw new Error('expected impostor');
    const impId = game.impostorIds[0];

    handleGameAction(room, 'p1', 'start_vote');
    handleGameAction(room, 'p1', 'cast_vote', { targetId: impId });
    handleGameAction(room, 'p2', 'cast_vote', { targetId: impId });
    handleGameAction(room, 'p3', 'cast_vote', { targetId: impId });

    expect(game.phase).toBe('impostor-guess');
    handleGameAction(room, impId, 'impostor_guess', { guess: 'definitely wrong word' });
    expect(game.phase).toBe('reveal');
    expect(game.winner).toBe('group');
  });

  it('scores 1 in 100 as (100 - popularity) and halves duplicate answers', () => {
    const fruitPrompt = ONE_IN_HUNDRED_PROMPTS.find((p) => p.id === 'fruit')!;
    const room = makeRoomWithHumans(3);
    const entries = scoreOneInHundredEntries(fruitPrompt, room.players, {
      p1: 'Apple',
      p2: 'apples', // alias duplicate of apple (popularity 86 -> base 14 -> half 7)
      p3: 'Feijoa'  // popularity 1 -> 99 pts
    });

    const e1 = entries.find((e) => e.playerId === 'p1')!;
    const e2 = entries.find((e) => e.playerId === 'p2')!;
    const e3 = entries.find((e) => e.playerId === 'p3')!;

    expect(e1.isDuplicate).toBe(true);
    expect(e2.isDuplicate).toBe(true);
    expect(e1.points).toBe(Math.floor((100 - 86) / 2));
    expect(e2.points).toBe(Math.floor((100 - 86) / 2));
    expect(e3.isDuplicate).toBe(false);
    expect(e3.popularity).toBe(1);
    expect(e3.points).toBe(99);
  });

  it('masks each player own identity in Who am I? and keeps turn on YES verdict', () => {
    const room = makeRoomWithHumans(3);
    startGameInRoom(room, 'who-am-i', { assignMode: 'auto' });
    const snap1 = buildSnapshotForPlayer(room, 'p1');
    if (snap1.activeGame?.kind !== 'who-am-i') throw new Error('expected who-am-i');

    expect(snap1.activeGame.identities.p1).toBeNull();
    expect(snap1.activeGame.identities.p2).toBeTruthy();

    const firstTurn = snap1.activeGame.currentTurnIndex;
    handleGameAction(room, 'p1', 'ask_question', { text: 'Am I alive?', spoken: false });
    handleGameAction(room, 'p1', 'resolve_question', { verdict: 'yes' });
    expect(room.activeGame?.kind === 'who-am-i' && room.activeGame.currentTurnIndex).toBe(firstTurn);

    handleGameAction(room, 'p1', 'ask_question', { text: 'Am I an actor?', spoken: false });
    handleGameAction(room, 'p1', 'resolve_question', { verdict: 'no' });
    expect(room.activeGame?.kind === 'who-am-i' && room.activeGame.currentTurnIndex).toBe((firstTurn + 1) % 3);
  });

  it('hides Tilt It active word from remote guesser and scores correct answers', () => {
    const room = makeRoomWithHumans(2);
    startGameInRoom(room, 'tilt-it', { passThePhone: false });
    handleGameAction(room, 'p1', 'begin_round');

    const guesserSnap = buildSnapshotForPlayer(room, 'p1');
    const clueGiverSnap = buildSnapshotForPlayer(room, 'p2');
    if (guesserSnap.activeGame?.kind !== 'tilt-it' || clueGiverSnap.activeGame?.kind !== 'tilt-it') {
      throw new Error('expected tilt-it');
    }

    expect(guesserSnap.activeGame.currentWord).toBeNull();
    expect(clueGiverSnap.activeGame.currentWord).toBeTruthy();

    handleGameAction(room, 'p1', 'answer', { outcome: 'correct' });
    handleGameAction(room, 'p1', 'answer', { outcome: 'skip' });
    handleGameAction(room, 'p1', 'finish_round');
    expect(room.players[0].score).toBe(1);
  });

  it('runs Spectrum Dial, Bluff Check, Most Likely, and bot fill cleanly', () => {
    const room = makeRoomWithHumans(2);
    addBotToRoom(room);
    expect(room.players.length).toBe(3);

    // Spectrum
    expect(startGameInRoom(room, 'spectrum')).toBeNull();
    const spec = room.activeGame!;
    if (spec.kind === 'spectrum') {
      handleGameAction(room, spec.psychicId, 'submit_clue', { clue: 'Campfire' });
      const target = spec.target;
      const guesser = room.players.find((p) => !p.isBot && p.id !== spec.psychicId)!;
      handleGameAction(room, guesser.id, 'submit_guess', { value: target });
      expect(spec.phase).toBe('reveal');
      expect(spec.pointsAwarded[guesser.id]).toBe(4);
    }

    // Bluff Check
    expect(startGameInRoom(room, 'bluff-check')).toBeNull();
    const bluff = room.activeGame!;
    if (bluff.kind === 'bluff-check') {
      if (bluff.phase === 'compose') {
        handleGameAction(room, bluff.hotSeatId, 'submit_statements', {
          statements: ['Truth A', 'Truth B', 'Sneaky Lie'],
          lieIndex: 2
        });
      }
      const voter = room.players.find((p) => !p.isBot && p.id !== bluff.hotSeatId);
      if (voter) handleGameAction(room, voter.id, 'cast_vote', { index: 2 });
      handleGameAction(room, 'p1', 'reveal');
      expect(bluff.phase).toBe('reveal');
    }

    // Most Likely
    expect(startGameInRoom(room, 'most-likely')).toBeNull();
    handleGameAction(room, 'p1', 'cast_vote', { targetId: 'p2' });
    handleGameAction(room, 'p2', 'cast_vote', { targetId: 'p2' });
    expect(room.activeGame?.kind === 'most-likely' && room.activeGame.phase).toBe('reveal');
  });
});
