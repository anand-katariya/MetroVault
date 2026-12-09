import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHouseOrHotel,
  buyProperty,
  calculateRent,
  createInitialGameState,
  declareBankruptcy,
  declineProperty,
  DEFAULT_GAME_SETTINGS,
  endTurn,
  GameSettings,
  GameState,
  getBoardMap,
  mortgageProperty,
  passAuction,
  payPrisonBail,
  placeBid,
  PlayerState,
  proposeTrade,
  RandomProvider,
  respondTrade,
  rollDice,
  sellHouseOrHotel,
  settlePendingDebt,
  unmortgageProperty,
  usePrisonReleaseCard,
} from '../../index.js';

function makePlayer(id: string, name: string, turnOrder: number): PlayerState {
  return {
    id,
    name,
    avatar: '🦊',
    token: 'crown',
    tokenColor: '#8B70E8',
    isBot: false,
    isHost: turnOrder === 0,
    isConnected: true,
    cash: 1500,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    releaseCards: 0,
    isBankrupt: false,
    doublesStreak: 0,
    turnOrder,
  };
}

function fixedRng(rolls: number[]): RandomProvider {
  let idx = 0;
  return {
    rollDie: () => {
      const val = rolls[idx % rolls.length];
      idx += 1;
      return val;
    },
    shuffle: <T>(items: T[]) => [...items],
  };
}

function setupTwoPlayerGame(
  overrides: Partial<GameSettings> = {}
): { state: GameState; settings: GameSettings } {
  const settings: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    randomizeOrder: false,
    ...overrides,
  };
  const players = [makePlayer('p1', 'Alice', 0), makePlayer('p2', 'Bob', 1)];
  const state = createInitialGameState('room-1', 'TEST01', players, settings, fixedRng([1, 2]));
  return { state, settings };
}

describe('MetroVault Game Engine', () => {
  it('initializes with custom startingCash and deterministic order when randomizeOrder is false', () => {
    const { state } = setupTwoPlayerGame({ startingCash: 2500 });
    assert.equal(state.phase, 'ROLLING_DICE');
    assert.deepEqual(state.playerOrder, ['p1', 'p2']);
    assert.equal(state.players.p1.cash, 2500);
    assert.equal(state.players.p2.cash, 2500);
  });

  it('moves player, buys unowned property, and enforces duplicate actionId protection', () => {
    const { state: s0, settings } = setupTwoPlayerGame();
    // Roll 1 + 2 = 3 -> lands on Rio de Janeiro ($80)
    const r1 = rollDice(s0, settings, 'p1', 'act-roll-1', fixedRng([1, 2]));
    assert.equal(r1.error, undefined);
    assert.equal(r1.state.players.p1.position, 3);
    assert.equal(r1.state.phase, 'BUYING_PROPERTY');

    // Duplicate actionId is ignored safely
    const dup = rollDice(r1.state, settings, 'p1', 'act-roll-1', fixedRng([1, 2]));
    assert.equal(dup.ignored, true);

    const b1 = buyProperty(r1.state, settings, 'p1', 'act-buy-1');
    assert.equal(b1.error, undefined);
    assert.equal(b1.state.properties[3]?.ownerId, 'p1');
    assert.equal(b1.state.players.p1.cash, 1420);
    assert.equal(b1.state.phase, 'MANAGING_PROPERTIES');
  });

  it('respects x2 rent on full-set properties and noRentInPrison setting', () => {
    const { state: s0, settings } = setupTwoPlayerGame({
      doubleRentFullSet: true,
      noRentInPrison: true,
    });
    const map = getBoardMap(settings.mapId);

    // Give p1 both brown properties (Salvador=1, Rio=3)
    s0.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };
    s0.properties[3] = { spaceIndex: 3, ownerId: 'p1', houses: 0, isMortgaged: false };

    const fullSetRent = calculateRent(s0, map, settings, 3, 5);
    assert.equal(fullSetRent, 12); // baseRent 6 * 2

    const noDoubleRent = calculateRent(
      s0,
      map,
      { ...settings, doubleRentFullSet: false },
      3,
      5
    );
    assert.equal(noDoubleRent, 6);

    // Owner in prison collects 0 when noRentInPrison is true
    s0.players.p1.inPrison = true;
    assert.equal(calculateRent(s0, map, settings, 3, 5), 0);
    assert.equal(
      calculateRent(s0, map, { ...settings, noRentInPrison: false }, 3, 5),
      12
    );
  });

  it('enforces evenBuild when building and selling houses and hotels', () => {
    const { state: s0, settings } = setupTwoPlayerGame({ evenBuild: true });
    s0.phase = 'MANAGING_PROPERTIES';
    s0.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };
    s0.properties[3] = { spaceIndex: 3, ownerId: 'p1', houses: 0, isMortgaged: false };

    // Build 1st house on Salvador (1)
    const b1 = buildHouseOrHotel(s0, settings, 'p1', 1, 'b1');
    assert.equal(b1.error, undefined);
    assert.equal(b1.state.properties[1].houses, 1);

    // Cannot build 2nd house on Salvador before Rio has 1 house
    const b2Bad = buildHouseOrHotel(b1.state, settings, 'p1', 1, 'b2');
    assert.ok(b2Bad.error?.includes('Even build'));

    // Build on Rio (3) succeeds
    const b2Good = buildHouseOrHotel(b1.state, settings, 'p1', 3, 'b3');
    assert.equal(b2Good.error, undefined);
    assert.equal(b2Good.state.properties[3].houses, 1);

    // Upgrade to Hotel (5) after reaching 4 houses each
    let cur = b2Good.state;
    for (let h = 2; h <= 5; h++) {
      cur = buildHouseOrHotel(cur, settings, 'p1', 1).state;
      cur = buildHouseOrHotel(cur, settings, 'p1', 3).state;
    }
    assert.equal(cur.properties[1].houses, 5);
    assert.equal(cur.properties[3].houses, 5);

    // Sell hotel evenly
    const sold = sellHouseOrHotel(cur, settings, 'p1', 1);
    assert.equal(sold.state.properties[1].houses, 4);
  });

  it('handles mortgage & unmortgage and rejects when mortgageEnabled is false', () => {
    const { state: s0, settings } = setupTwoPlayerGame({ mortgageEnabled: true });
    s0.phase = 'MANAGING_PROPERTIES';
    s0.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };

    const disabled = mortgageProperty(
      s0,
      { ...settings, mortgageEnabled: false },
      'p1',
      1
    );
    assert.ok(disabled.error);

    const m1 = mortgageProperty(s0, settings, 'p1', 1, 'm1');
    assert.equal(m1.error, undefined);
    assert.equal(m1.state.properties[1].isMortgaged, true);
    assert.equal(m1.state.players.p1.cash, 1530); // +$30 (50% of $60)

    const map = getBoardMap(settings.mapId);
    assert.equal(calculateRent(m1.state, map, settings, 1, 5), 0);

    const um1 = unmortgageProperty(m1.state, settings, 'p1', 1, 'um1');
    assert.equal(um1.error, undefined);
    assert.equal(um1.state.properties[1].isMortgaged, false);
    assert.equal(um1.state.players.p1.cash, 1530 - 33); // 30 * 1.1 = 33
  });

  it('runs live auction when player declines property with auctionEnabled true', () => {
    const { state: s0, settings } = setupTwoPlayerGame({ auctionEnabled: true });
    const rolled = rollDice(s0, settings, 'p1', 'r1', fixedRng([1, 2]));
    const declined = declineProperty(rolled.state, settings, 'p1', 'd1', 1000);
    assert.equal(declined.state.phase, 'AUCTION');
    assert.ok(declined.state.activeAuction);

    const bid = placeBid(declined.state, settings, 'p2', 60, 'bid1', 1200);
    assert.equal(bid.state.activeAuction?.highestBid, 60);
    assert.equal(bid.state.activeAuction?.highestBidderId, 'p2');

    // p1 passes -> p2 wins immediately
    const passed = passAuction(bid.state, settings, 'p1', 'pass1');
    assert.equal(passed.state.phase, 'MANAGING_PROPERTIES');
    assert.equal(passed.state.activeAuction, null);
    assert.equal(passed.state.properties[3]?.ownerId, 'p2');
    assert.equal(passed.state.players.p2.cash, 1440);
  });

  it('executes multi-asset trade with counteroffer and mutual acceptance', () => {
    const { state: s0, settings } = setupTwoPlayerGame();
    s0.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };
    s0.properties[6] = { spaceIndex: 6, ownerId: 'p2', houses: 0, isMortgaged: false };

    const proposed = proposeTrade(
      s0,
      settings,
      'p1',
      'p2',
      { cash: 50, propertyIndices: [1] },
      { cash: 0, propertyIndices: [6] },
      't1'
    );
    assert.equal(proposed.error, undefined);
    const tradeId = proposed.state.activeTrades[0].id;

    const countered = respondTrade(
      proposed.state,
      settings,
      'p2',
      tradeId,
      'COUNTER',
      {
        offer: { cash: 0, propertyIndices: [6] },
        request: { cash: 80, propertyIndices: [1] },
      },
      't2'
    );
    assert.equal(countered.error, undefined);
    assert.equal(countered.state.activeTrades[0].status, 'COUNTERED');

    const accepted = respondTrade(countered.state, settings, 'p1', tradeId, 'ACCEPT', undefined, 't3');
    assert.equal(accepted.error, undefined);
    assert.equal(accepted.state.activeTrades[0].status, 'ACCEPTED');
    assert.equal(accepted.state.properties[6].ownerId, 'p1');
    assert.equal(accepted.state.properties[1].ownerId, 'p2');
    assert.equal(accepted.state.players.p1.cash, 1420);
    assert.equal(accepted.state.players.p2.cash, 1580);
  });

  it('accumulates taxes into Vacation Pool and awards it on Vacation when enabled', () => {
    const { state: s0, settings } = setupTwoPlayerGame({ vacationCash: true });
    // Roll 1 + 3 = 4 -> Income Tax (-$200) -> goes to vacationPool
    const r1 = rollDice(s0, settings, 'p1', 'tax1', fixedRng([1, 3]));
    assert.equal(r1.state.players.p1.cash, 1300);
    assert.equal(r1.state.vacationPool, 200);

    // Move p1 to index 15 and roll 5 -> lands on Vacation (20)
    const afterEnd = endTurn(r1.state, settings, 'p1', 'e1').state;
    const afterP2 = endTurn(
      rollDice(afterEnd, settings, 'p2', 'r2', fixedRng([1, 2])).state,
      settings,
      'p2'
    );
    // Buy/decline p2 first
    const declinedP2 = declineProperty(
      rollDice(afterEnd, settings, 'p2', 'r2b', fixedRng([1, 2])).state,
      { ...settings, auctionEnabled: false },
      'p2'
    );
    const p1Turn = endTurn(declinedP2.state, settings, 'p2').state;
    p1Turn.players.p1.position = 15;
    const vac = rollDice(p1Turn, settings, 'p1', 'v1', fixedRng([2, 3]));
    assert.equal(vac.state.players.p1.position, 20);
    assert.equal(vac.state.vacationPool, 0);
    assert.equal(vac.state.players.p1.cash, 1500); // 1300 + 200
  });

  it('handles Prison bail, release card, 3 doubles to prison, and bankruptcy/victory', () => {
    const { state: s0, settings } = setupTwoPlayerGame();

    // 3 consecutive doubles sends player to Prison
    const d1 = rollDice(s0, settings, 'p1', 'd1', fixedRng([2, 2]));
    const e1 = endTurn(
      { ...d1.state, pendingPurchaseSpaceIndex: null, phase: 'MANAGING_PROPERTIES' },
      settings,
      'p1'
    );
    const d2 = rollDice(e1.state, settings, 'p1', 'd2', fixedRng([3, 3]));
    const e2 = endTurn(
      { ...d2.state, pendingPurchaseSpaceIndex: null, phase: 'MANAGING_PROPERTIES' },
      settings,
      'p1'
    );
    const d3 = rollDice(e2.state, settings, 'p1', 'd3', fixedRng([4, 4]));
    assert.equal(d3.state.players.p1.inPrison, true);
    assert.equal(d3.state.players.p1.position, 10);

    // Test release card and bail
    const withCard = { ...d3.state, phase: 'ROLLING_DICE' as const, hasRolledThisTurn: false };
    withCard.players.p1.releaseCards = 1;
    const released = usePrisonReleaseCard(withCard, settings, 'p1', 'rel1');
    assert.equal(released.state.players.p1.inPrison, false);
    assert.equal(released.state.players.p1.releaseCards, 0);

    withCard.players.p1.inPrison = true;
    const bailed = payPrisonBail(withCard, settings, 'p1', 'bail1');
    assert.equal(bailed.state.players.p1.inPrison, false);
    assert.equal(bailed.state.players.p1.cash, 1250); // 1500 - 200 (Income Tax at space 4) - 50 bail

    // Pending debt settlement + Bankruptcy -> Game Over
    s0.players.p1.cash = 10;
    s0.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };
    const debtState = rollDice(s0, settings, 'p1', 'debt-roll', fixedRng([1, 3]));
    // Income tax $200 > cash $10 + mortgage $30 = $40 -> immediate bankruptcy -> p2 wins!
    assert.equal(debtState.state.players.p1.isBankrupt, true);
    assert.equal(debtState.state.phase, 'GAME_OVER');
    assert.equal(debtState.state.winnerId, 'p2');
  });

  it('allows settling pending debt after mortgaging a property', () => {
    const { state: s0, settings } = setupTwoPlayerGame();
    // Give p1 cash $120 and Shenzhen ($400, mortgage $200) -> max liquid = $320 >= $200 tax
    s0.players.p1.cash = 120;
    s0.properties[39] = { spaceIndex: 39, ownerId: 'p1', houses: 0, isMortgaged: false };

    const taxed = rollDice(s0, settings, 'p1', 't-roll', fixedRng([1, 3]));
    assert.ok(taxed.state.pendingDebt);
    assert.equal(taxed.state.players.p1.isBankrupt, false);

    const mortgaged = mortgageProperty(taxed.state, settings, 'p1', 39, 't-mort');
    assert.equal(mortgaged.state.players.p1.cash, 320);

    const settled = settlePendingDebt(mortgaged.state, settings, 'p1', 't-settle');
    assert.equal(settled.error, undefined);
    assert.equal(settled.state.pendingDebt, null);
    assert.equal(settled.state.players.p1.cash, 120);
  });

  it('handles voluntary bankruptcy declaration cleanly', () => {
    const { state: s0, settings } = setupTwoPlayerGame();
    const res = declareBankruptcy(s0, settings, 'p1', 'bk-1');
    assert.equal(res.state.players.p1.isBankrupt, true);
    assert.equal(res.state.phase, 'GAME_OVER');
    assert.equal(res.state.winnerId, 'p2');
  });
});
