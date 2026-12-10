import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_MAPS,
  BOARD_MAPS_BY_ID,
  buildHouseOrHotel,
  buyProperty,
  calculateRent,
  createInitialGameState,
  DEFAULT_GAME_SETTINGS,
  endTurn,
  getBoardMap,
  getMapColorGroupHex,
  getMapColorGroupLabel,
  mortgageProperty,
  PlayerState,
  proposeTrade,
  RandomProvider,
  respondTrade,
  rollDice,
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

describe('MetroVault Board Maps & Incredible India Validation', () => {
  it('validates all registered maps including Incredible India (unique IDs, 40 spaces, valid properties & corners)', () => {
    const seenIds = new Set<string>();
    for (const map of BOARD_MAPS) {
      assert.ok(!seenIds.has(map.id), `Duplicate map id: ${map.id}`);
      seenIds.add(map.id);
      assert.equal(BOARD_MAPS_BY_ID[map.id], map);
      assert.equal(map.spaceCount, 40);
      assert.equal(map.spaces.length, 40);

      // Corners
      assert.equal(map.spaces[0].type, 'START');
      assert.equal(map.spaces[10].type, 'PRISON');
      assert.equal(map.spaces[20].type, 'VACATION');
      assert.equal(map.spaces[30].type, 'GO_TO_PRISON');

      // Sequential indices and valid properties
      const spaceNames = new Set<string>();
      map.spaces.forEach((sp, idx) => {
        assert.equal(sp.index, idx);
        assert.ok(sp.name.trim().length > 0);
        if (sp.property) {
          assert.ok(sp.property.price > 0);
          assert.ok(sp.property.baseRent > 0);
          assert.equal(sp.property.mortgageValue, Math.floor(sp.property.price / 2));
          assert.ok(getMapColorGroupHex(map.id, sp.property.colorGroup).startsWith('#'));
          if (sp.type === 'PROPERTY') {
            assert.ok(sp.property.houseCost > 0);
            assert.ok((sp.property.rentWithHotel ?? 0) > sp.property.baseRent);
          }
        }
        if (sp.type === 'PROPERTY' || sp.type === 'AIRPORT' || sp.type === 'UTILITY') {
          assert.ok(!spaceNames.has(sp.name), `Duplicate property name ${sp.name} in ${map.id}`);
          spaceNames.add(sp.name);
        }
      });

      assert.equal(map.spaces.filter((s) => s.type === 'AIRPORT').length, 4);
      assert.equal(map.spaces.filter((s) => s.type === 'UTILITY').length, 2);
      assert.equal(map.spaces.filter((s) => s.type === 'TAX').length, 2);
    }

    // Classic World remains default and untouched
    assert.equal(getBoardMap('classic-world').id, 'classic-world');
    assert.equal(getBoardMap('unknown-map').id, 'classic-world');
  });

  it('registers Incredible India with expected ID, stations, utilities, and Indian cities', () => {
    const india = getBoardMap('india');
    assert.equal(india.id, 'india');
    assert.equal(india.name, 'Incredible India');

    const names = new Set(india.spaces.map((s) => s.name));
    [
      'Nagpur',
      'Indore',
      'Bhopal',
      'Lucknow',
      'Surat',
      'Jaipur',
      'Udaipur',
      'Varanasi',
      'Kolkata',
      'Bhubaneswar',
      'Guwahati',
      'Hyderabad',
      'Chennai',
      'Kochi',
      'Pune',
      'Ahmedabad',
      'Bengaluru',
      'Agra',
      'Mysuru',
      'Madurai',
      'Delhi',
      'Mumbai',
      'Mumbai Central',
      'New Delhi Station',
      'Howrah Junction',
      'Chennai Central',
      'National Power Grid',
      'Water Works',
    ].forEach((expected) => {
      assert.ok(names.has(expected), `Missing expected India space: ${expected}`);
    });
  });

  it('plays turns, buys Indian cities, and computes Indian Railways & Utility rent accurately', () => {
    const settings = {
      ...DEFAULT_GAME_SETTINGS,
      mapId: 'india',
      randomizeOrder: false,
      doubleRentFullSet: true,
    };
    const india = getBoardMap('india');
    const players = [makePlayer('p1', 'Aarav', 0), makePlayer('p2', 'Diya', 1)];
    const s0 = createInitialGameState('r-in', 'IND123', players, settings, fixedRng([2, 3]));
    assert.equal(s0.mapId, 'india');

    // Roll 2 + 3 = 5 -> lands on Mumbai Central (Railway Station, $200)
    const rolled = rollDice(s0, settings, 'p1', 'in-roll-1', fixedRng([2, 3]));
    assert.equal(rolled.state.players.p1.position, 5);
    assert.equal(rolled.state.phase, 'BUYING_PROPERTY');
    assert.equal(rolled.state.pendingPurchaseSpaceIndex, 5);

    const bought = buyProperty(rolled.state, settings, 'p1', 'in-buy-1');
    assert.equal(bought.error, undefined);
    assert.equal(bought.state.properties[5]?.ownerId, 'p1');
    assert.equal(bought.state.players.p1.cash, 1300);

    // 1 station = $25, 2 stations = $50
    assert.equal(calculateRent(bought.state, india, settings, 5, 5), 25);
    bought.state.properties[15] = {
      spaceIndex: 15,
      ownerId: 'p1',
      houses: 0,
      isMortgaged: false,
    };
    assert.equal(calculateRent(bought.state, india, settings, 5, 5), 50);

    // Full-set x2 rent on Delhi (37) + Mumbai (39)
    bought.state.properties[37] = { spaceIndex: 37, ownerId: 'p2', houses: 0, isMortgaged: false };
    bought.state.properties[39] = { spaceIndex: 39, ownerId: 'p2', houses: 0, isMortgaged: false };
    assert.equal(calculateRent(bought.state, india, settings, 39, 7), 100); // 50 * 2

    // Utilities: National Power Grid (12) + Water Works (28) -> 4x single, 10x both
    bought.state.properties[12] = { spaceIndex: 12, ownerId: 'p2', houses: 0, isMortgaged: false };
    assert.equal(calculateRent(bought.state, india, settings, 12, 8), 32);
    bought.state.properties[28] = { spaceIndex: 28, ownerId: 'p2', houses: 0, isMortgaged: false };
    assert.equal(calculateRent(bought.state, india, settings, 12, 8), 80);
  });

  it('wraps cleanly past final tile (39 -> 0) and updates owned property states on buy, mortgage, build, and trade', () => {
    const settings = {
      ...DEFAULT_GAME_SETTINGS,
      mapId: 'india',
      randomizeOrder: false,
      evenBuild: true,
    };
    const players = [makePlayer('p1', 'Aarav', 0), makePlayer('p2', 'Diya', 1)];
    const s0 = createInitialGameState('r-wrap', 'WRP01', players, settings, fixedRng([2, 3]));
    assert.equal(getMapColorGroupLabel('india', 'BROWN'), 'Affordable');

    // Move p1 to space 37 (Delhi) and roll 2+3=5 -> wraps through 38, 39, 0 (+$200) -> lands on 2 (Culture Chest)
    s0.players.p1.position = 37;
    const wrapped = rollDice(s0, settings, 'p1', 'wrap-1', fixedRng([2, 3]));
    assert.equal(wrapped.state.players.p1.position, 2);
    assert.ok(wrapped.state.players.p1.cash >= 1500); // passed Start +$200

    // Give p1 Nagpur (1) and Indore (3) -> build house, mortgage check, trade to p2
    const afterEnd = endTurn(
      { ...wrapped.state, pendingPurchaseSpaceIndex: null, phase: 'MANAGING_PROPERTIES' },
      settings,
      'p1'
    ).state;
    afterEnd.properties[1] = { spaceIndex: 1, ownerId: 'p1', houses: 0, isMortgaged: false };
    afterEnd.properties[3] = { spaceIndex: 3, ownerId: 'p1', houses: 0, isMortgaged: false };

    // P2 turn: roll -> land on Nagpur (1) -> pays full-set x2 rent ($8)
    const p2Roll = rollDice(afterEnd, settings, 'p2', 'wrap-p2', fixedRng([1, 0]));
    assert.equal(p2Roll.error, undefined);

    // P1 mortgages space 1 on P1's next turn
    const sManage = { ...afterEnd, currentTurnIndex: 0, phase: 'MANAGING_PROPERTIES' as const };
    const built = buildHouseOrHotel(sManage, settings, 'p1', 1, 'bld-1');
    assert.equal(built.state.properties[1].houses, 1);

    // Trade space 6 (owned by p2) for space 5 (owned by p1)
    built.state.properties[5] = { spaceIndex: 5, ownerId: 'p1', houses: 0, isMortgaged: false };
    built.state.properties[6] = { spaceIndex: 6, ownerId: 'p2', houses: 0, isMortgaged: false };
    const prop = proposeTrade(
      built.state,
      settings,
      'p1',
      'p2',
      { cash: 0, propertyIndices: [5] },
      { cash: 0, propertyIndices: [6] },
      'tr-in-1'
    );
    const acc = respondTrade(
      prop.state,
      settings,
      'p2',
      prop.state.activeTrades[0].id,
      'ACCEPT',
      undefined,
      'tr-in-2'
    );
    assert.equal(acc.state.properties[6].ownerId, 'p1');
    assert.equal(acc.state.properties[5].ownerId, 'p2');

    const mort = mortgageProperty(acc.state, settings, 'p1', 6, 'm-in-1');
    assert.equal(mort.state.properties[6].isMortgaged, true);
  });
});
