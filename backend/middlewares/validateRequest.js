const { GAME_CONFIG } = require('../constants/gameEnums');

const validateCreateRoom = (req, res, next) => {
  const { playerName, mode, roundSeconds, totalRounds } = req.body;

  if (!playerName || typeof playerName !== 'string' || playerName.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Players name couldnt be empty and must be at least 2 characters long.'
    });
  }

  if (mode && !['1v1', 'group'].includes(mode)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid mode. only "1v1" or "group" allowed.'
    });
  }

  if (roundSeconds !== undefined && roundSeconds !== null) {
    const parsedSeconds = Number(roundSeconds);
    if (
      !Number.isInteger(parsedSeconds) ||
      parsedSeconds < GAME_CONFIG.MIN_ROUND_SECONDS ||
      parsedSeconds > GAME_CONFIG.MAX_ROUND_SECONDS
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid round duration. Must be between ${GAME_CONFIG.MIN_ROUND_SECONDS} and ${GAME_CONFIG.MAX_ROUND_SECONDS} seconds.`
      });
    }
    req.body.roundSeconds = parsedSeconds;
  } else {
    req.body.roundSeconds = GAME_CONFIG.ROUND_SECONDS;
  }

  if (totalRounds !== undefined && totalRounds !== null) {
    const parsedRounds = Number(totalRounds);
    if (
      !Number.isInteger(parsedRounds) ||
      parsedRounds < GAME_CONFIG.MIN_ROUNDS ||
      parsedRounds > GAME_CONFIG.MAX_ROUNDS
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid rounds count. Must be between ${GAME_CONFIG.MIN_ROUNDS} and ${GAME_CONFIG.MAX_ROUNDS} rounds.`
      });
    }
    req.body.totalRounds = parsedRounds;
  }

  req.body.playerName = playerName.trim();
  req.body.mode = mode || 'group';
  next();
};

const validateRoomCodeParam = (req, res, next) => {
  const { roomCode } = req.params;
  if (!roomCode || roomCode.trim().length !== 4) {
    return res.status(400).json({
      success: false,
      message: 'Room code must be exactly 4 characters long.'
    });
  }
  req.params.roomCode = roomCode.trim().toUpperCase();
  next();
};

module.exports = { validateCreateRoom, validateRoomCodeParam };