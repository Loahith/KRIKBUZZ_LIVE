export const DELIVERY_TYPES = {
  DOT: 'dot',
  SINGLE: 'single',
  DOUBLE: 'double',
  TRIPLE: 'triple',
  FOUR: 'four',
  SIX: 'six',
  WIDE: 'wide',
  NO_BALL: 'no_ball',
  BYE: 'bye',
  LEG_BYE: 'leg_bye',
};

export const WICKET_TYPES = {
  BOWLED: 'bowled',
  CAUGHT: 'caught',
  LBW: 'lbw',
  RUN_OUT: 'run_out',
  STUMPED: 'stumped',
  HIT_WICKET: 'hit_wicket',
};

export const BOWLER_CREDITED_WICKETS = new Set([
  WICKET_TYPES.BOWLED,
  WICKET_TYPES.CAUGHT,
  WICKET_TYPES.LBW,
  WICKET_TYPES.STUMPED,
  WICKET_TYPES.HIT_WICKET,
]);

export const INNINGS_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const MATCH_STATUS = {
  UPCOMING: 'UPCOMING',
  LIVE: 'LIVE',
  COMPLETED: 'COMPLETED',
};
