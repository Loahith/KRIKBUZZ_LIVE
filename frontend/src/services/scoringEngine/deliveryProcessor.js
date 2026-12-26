import {
  BOWLER_CREDITED_WICKETS,
  DELIVERY_TYPES,
  INNINGS_STATUS,
  MATCH_STATUS,
  WICKET_TYPES,
} from './constants.js';
import {
  calculateEconomyRate,
  calculateRunRate,
  calculateStrikeRate,
  formatCricketOvers,
} from './cricketMath.js';
import { validateDelivery } from './validation.js';

function createBatterEntry(name) {
  return {
    name,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
    isOut: false,
    dismissal: 'not out',
    hasBatted: false,
  };
}

function createBowlerEntry(name) {
  return {
    name,
    legalBalls: 0,
    overs: '0.0',
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    economy: 0,
    wides: 0,
    noBalls: 0,
    currentOverBowlerRuns: 0,
    currentOverLegalBalls: 0,
  };
}

function cloneState(state) {
  return {
    ...state,
    score: { ...state.score },
    extras: { ...state.extras },
    batters: Object.fromEntries(
      Object.entries(state.batters).map(([k, v]) => [k, { ...v }])
    ),
    bowlers: Object.fromEntries(
      Object.entries(state.bowlers).map(([k, v]) => [k, { ...v }])
    ),
    battingOrder: [...state.battingOrder],
    fallOfWickets: state.fallOfWickets.map((f) => ({ ...f })),
    balls: state.balls.map((b) => ({
      ...b,
      extras: { ...b.extras },
      wicket: b.wicket ? { ...b.wicket } : null,
    })),
    processedSeqs: [...state.processedSeqs],
  };
}

export function createInitialMatchState({
  id = 'sample-match-001',
  format = 'T20 International',
  series = 'Sample Series',
  venue = 'Sample Stadium, City',
  date = 'Today',
  toss = 'India won the toss and elected to bat',
  battingTeam,
  bowlingTeam,
  battingOrder,
  openingBowler,
  innings = 1,
  maxOvers = 20,
  target = null,
}) {
  if (!Array.isArray(battingOrder) || battingOrder.length < 2) {
    throw new Error('battingOrder must include at least 2 players.');
  }

  const batters = {};
  battingOrder.forEach((player) => {
    batters[player] = createBatterEntry(player);
  });

  const striker = battingOrder[0];
  const nonStriker = battingOrder[1];
  batters[striker].hasBatted = true;
  batters[nonStriker].hasBatted = true;

  const bowlers = {};
  if (openingBowler) {
    bowlers[openingBowler] = createBowlerEntry(openingBowler);
  }

  return {
    id,
    format,
    series,
    venue,
    date,
    toss,
    innings,
    maxOvers,
    maxWickets: Math.min(10, battingOrder.length - 1),
    target,
    status: MATCH_STATUS.LIVE,
    inningsStatus: INNINGS_STATUS.IN_PROGRESS,
    inningsResult: '',
    battingTeam: { ...battingTeam },
    bowlingTeam: { ...bowlingTeam },
    battingOrder: [...battingOrder],
    nextBatterIndex: 2,
    striker,
    nonStriker,
    currentBowler: openingBowler,
    score: {
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      overs: '0.0',
      runRate: 0,
    },
    extras: {
      wide: 0,
      noBall: 0,
      bye: 0,
      legBye: 0,
      penalty: 0,
      total: 0,
    },
    batters,
    bowlers,
    fallOfWickets: [],
    balls: [],
    processedSeqs: [],
    latestBall: null,
  };
}

function formatDismissalText(wicket, bowlerName) {
  const fielder = wicket.fielder;
  switch (wicket.type) {
    case WICKET_TYPES.BOWLED:
      return `b ${bowlerName}`;
    case WICKET_TYPES.CAUGHT:
      return fielder ? `c ${fielder} b ${bowlerName}` : `c & b ${bowlerName}`;
    case WICKET_TYPES.LBW:
      return `lbw b ${bowlerName}`;
    case WICKET_TYPES.STUMPED:
      return fielder ? `st ${fielder} b ${bowlerName}` : `st b ${bowlerName}`;
    case WICKET_TYPES.HIT_WICKET:
      return `hit wicket b ${bowlerName}`;
    case WICKET_TYPES.RUN_OUT:
      return fielder ? `run out (${fielder})` : 'run out';
    default:
      return 'out';
  }
}

function resolveDeliveryLabel({
  wicket,
  wideRuns,
  noBallRuns,
  byeRuns,
  legByeRuns,
  batterRuns,
  totalRuns,
}) {
  if (wicket) return 'WICKET';
  if (wideRuns > 0) return wideRuns > 1 ? `WD+${wideRuns - 1}` : 'WIDE';
  if (noBallRuns > 0) {
    return batterRuns > 0 ? `NB+${batterRuns}` : 'NO BALL';
  }
  if (byeRuns > 0) return `B${byeRuns}`;
  if (legByeRuns > 0) return `LB${legByeRuns}`;
  if (batterRuns === 4) return 'FOUR';
  if (batterRuns === 6) return 'SIX';
  if (totalRuns === 0) return 'DOT';
  return String(batterRuns);
}

function resolveDeliveryType({
  wideRuns,
  noBallRuns,
  byeRuns,
  legByeRuns,
  batterRuns,
}) {
  if (wideRuns > 0) return DELIVERY_TYPES.WIDE;
  if (noBallRuns > 0) return DELIVERY_TYPES.NO_BALL;
  if (byeRuns > 0) return DELIVERY_TYPES.BYE;
  if (legByeRuns > 0) return DELIVERY_TYPES.LEG_BYE;
  if (batterRuns === 6) return DELIVERY_TYPES.SIX;
  if (batterRuns === 4) return DELIVERY_TYPES.FOUR;
  if (batterRuns === 3) return DELIVERY_TYPES.TRIPLE;
  if (batterRuns === 2) return DELIVERY_TYPES.DOUBLE;
  if (batterRuns === 1) return DELIVERY_TYPES.SINGLE;
  return DELIVERY_TYPES.DOT;
}

/**
 * Pure cricket scoring reducer.
 * Applies one structured delivery to match state following MCC/ICC scoring laws.
 */
export function applyDelivery(prevState, rawDelivery) {
  const validated = validateDelivery(rawDelivery, prevState);
  const {
    seq,
    bowlerName,
    batterRuns,
    wideRuns,
    noBallRuns,
    byeRuns,
    legByeRuns,
    penaltyRuns,
  } = validated;

  const state = cloneState(prevState);

  const isWide = wideRuns > 0;
  const isNoBall = noBallRuns > 0;
  const isLegalBall = !isWide && !isNoBall;

  const extraTotal = wideRuns + noBallRuns + byeRuns + legByeRuns + penaltyRuns;
  const totalRuns = batterRuns + extraTotal;

  // Ensure striker & bowler entries exist
  if (!state.batters[state.striker]) {
    state.batters[state.striker] = createBatterEntry(state.striker);
  }
  if (!state.bowlers[bowlerName]) {
    state.bowlers[bowlerName] = createBowlerEntry(bowlerName);
  }

  state.currentBowler = bowlerName;
  const striker = state.batters[state.striker];
  const bowler = state.bowlers[bowlerName];
  striker.hasBatted = true;

  // Over / legal ball number before incrementing legal balls
  const overIndex = Math.floor(state.score.legalBalls / 6);
  const legalBallNumber = isLegalBall
    ? (state.score.legalBalls % 6) + 1
    : state.score.legalBalls % 6;

  // 1. Update team score & extras
  state.score.runs += totalRuns;
  state.extras.wide += wideRuns;
  state.extras.noBall += noBallRuns;
  state.extras.bye += byeRuns;
  state.extras.legBye += legByeRuns;
  state.extras.penalty += penaltyRuns;
  state.extras.total += extraTotal;

  if (isLegalBall) {
    state.score.legalBalls += 1;
  }

  // 2. Update batter statistics (wide is NOT a ball faced; no-ball IS faced)
  if (!isWide) {
    striker.balls += 1;
  }
  if (batterRuns > 0) {
    striker.runs += batterRuns;
    if (batterRuns === 4) striker.fours += 1;
    if (batterRuns === 6) striker.sixes += 1;
  }
  striker.strikeRate = calculateStrikeRate(striker.runs, striker.balls);

  // 3. Update bowler statistics (byes & leg-byes are NOT charged to the bowler)
  const bowlerRunsOnBall = batterRuns + wideRuns + noBallRuns;
  bowler.runsConceded += bowlerRunsOnBall;
  bowler.currentOverBowlerRuns += bowlerRunsOnBall;
  if (isWide) bowler.wides += wideRuns;
  if (isNoBall) bowler.noBalls += 1;

  if (isLegalBall) {
    bowler.legalBalls += 1;
    bowler.currentOverLegalBalls += 1;

    if (bowler.currentOverLegalBalls === 6) {
      if (bowler.currentOverBowlerRuns === 0) {
        bowler.maidens += 1;
      }
      bowler.currentOverLegalBalls = 0;
      bowler.currentOverBowlerRuns = 0;
    }
  }
  bowler.overs = formatCricketOvers(bowler.legalBalls);
  bowler.economy = calculateEconomyRate(bowler.runsConceded, bowler.legalBalls);

  // 4. Process wicket (if any)
  let wicketRecord = null;
  if (rawDelivery.wicket) {
    const outName = rawDelivery.wicket.batterOut || state.striker;
    const outBatter = state.batters[outName];
    const dismissal = formatDismissalText(rawDelivery.wicket, bowlerName);

    outBatter.isOut = true;
    outBatter.dismissal = dismissal;
    state.score.wickets += 1;

    if (BOWLER_CREDITED_WICKETS.has(rawDelivery.wicket.type)) {
      bowler.wickets += 1;
    }

    wicketRecord = {
      type: rawDelivery.wicket.type,
      batterOut: outName,
      fielder: rawDelivery.wicket.fielder || null,
      dismissal,
    };

    state.fallOfWickets.push({
      wicketNumber: state.score.wickets,
      batter: outName,
      runs: state.score.runs,
      overs: formatCricketOvers(state.score.legalBalls),
      dismissal,
    });
  }

  // 5. Strike rotation for odd runs crossed on this ball
  const extraWideRunCrossed = wideRuns > 1 ? wideRuns - 1 : 0;
  const runsCrossed = batterRuns + byeRuns + legByeRuns + extraWideRunCrossed;
  if (runsCrossed % 2 === 1) {
    const temp = state.striker;
    state.striker = state.nonStriker;
    state.nonStriker = temp;
  }

  // 6. Replace dismissed batter if innings continues
  const isAllOut = state.score.wickets >= state.maxWickets;
  if (wicketRecord && !isAllOut) {
    const nextBatter =
      rawDelivery.nextBatter || state.battingOrder[state.nextBatterIndex];

    if (nextBatter && state.batters[nextBatter]) {
      state.batters[nextBatter].hasBatted = true;
      if (state.striker === wicketRecord.batterOut) {
        state.striker = nextBatter;
      } else {
        state.nonStriker = nextBatter;
      }
      if (!rawDelivery.nextBatter) {
        state.nextBatterIndex += 1;
      }
    }
  }

  // 7. End-of-over strike rotation (after 6 legal balls)
  const overCompleted = isLegalBall && state.score.legalBalls % 6 === 0;
  if (overCompleted && !isAllOut) {
    const temp = state.striker;
    state.striker = state.nonStriker;
    state.nonStriker = temp;
  }

  // 8. Recompute team overs & run rate using integer legalBalls
  state.score.overs = formatCricketOvers(state.score.legalBalls);
  state.score.runRate = calculateRunRate(state.score.runs, state.score.legalBalls);

  // 9. Check innings completion
  const oversCompleted = state.score.legalBalls >= state.maxOvers * 6;
  const targetChased = state.target !== null && state.score.runs >= state.target;

  if (targetChased) {
    state.inningsStatus = INNINGS_STATUS.COMPLETED;
    state.status = MATCH_STATUS.COMPLETED;
    state.inningsResult = `${state.battingTeam.name} won by ${state.maxWickets - state.score.wickets} wickets`;
  } else if (isAllOut) {
    state.inningsStatus = INNINGS_STATUS.COMPLETED;
    state.status = state.innings === 2 ? MATCH_STATUS.COMPLETED : MATCH_STATUS.LIVE;
    state.inningsResult = `${state.battingTeam.name} all out for ${state.score.runs}`;
  } else if (oversCompleted) {
    state.inningsStatus = INNINGS_STATUS.COMPLETED;
    state.status = state.innings === 2 ? MATCH_STATUS.COMPLETED : MATCH_STATUS.LIVE;
    state.inningsResult = `Innings completed: ${state.battingTeam.name} ${state.score.runs}/${state.score.wickets}`;
  }

  // 10. Structured delivery record
  const label = resolveDeliveryLabel({
    wicket: wicketRecord,
    wideRuns,
    noBallRuns,
    byeRuns,
    legByeRuns,
    batterRuns,
    totalRuns,
  });

  const deliveryType = resolveDeliveryType({
    wideRuns,
    noBallRuns,
    byeRuns,
    legByeRuns,
    batterRuns,
  });

  const recordedBall = {
    seq,
    innings: state.innings,
    over: overIndex,
    legalBallNumber,
    displayBall: isLegalBall
      ? `${overIndex}.${legalBallNumber}`
      : `${overIndex}.${state.score.legalBalls % 6}*`,
    isLegalBall,
    overCompleted,
    batter: striker.name,
    bowler: bowlerName,
    batterRuns,
    extras: {
      wide: wideRuns,
      noBall: noBallRuns,
      bye: byeRuns,
      legBye: legByeRuns,
      penalty: penaltyRuns,
      total: extraTotal,
    },
    totalRuns,
    wicket: wicketRecord,
    deliveryType,
    label,
    commentary:
      rawDelivery.commentary ||
      buildDefaultCommentary(striker.name, bowlerName, label, totalRuns, wicketRecord),
  };

  state.balls.push(recordedBall);
  state.processedSeqs.push(seq);
  state.latestBall = {
    label,
    type: deliveryType,
    seq,
  };

  return state;
}

function buildDefaultCommentary(batter, bowler, label, totalRuns, wicket) {
  if (wicket) {
    return `${bowler} to ${batter}: OUT! (${wicket.dismissal})`;
  }
  if (label === 'FOUR') {
    return `${bowler} to ${batter}: Driven crisply to the boundary for FOUR.`;
  }
  if (label === 'SIX') {
    return `${bowler} to ${batter}: Launched over the ropes for SIX!`;
  }
  if (label === 'DOT') {
    return `${bowler} to ${batter}: Tight line, no run.`;
  }
  if (label.startsWith('WD') || label === 'WIDE') {
    return `${bowler} to ${batter}: Wide called by the umpire (${totalRuns} extra).`;
  }
  if (label.startsWith('NB') || label === 'NO BALL') {
    return `${bowler} to ${batter}: No-ball! (${totalRuns} total run${totalRuns === 1 ? '' : 's'}).`;
  }
  return `${bowler} to ${batter}: ${totalRuns} run${totalRuns === 1 ? '' : 's'} taken.`;
}

export function replayDeliveries(initialConfig, deliveries = []) {
  const ordered = [...deliveries].sort((a, b) => a.seq - b.seq);
  return ordered.reduce((acc, delivery) => applyDelivery(acc, delivery), createInitialMatchState(initialConfig));
}
