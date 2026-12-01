const { GAME_CONFIG } = require('../constants/gameEnums');

const rooms = new Map();

function generateUniqueCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return rooms.has(code) ? generateUniqueCode() : code;
}

class RoomService {
  createRoom({ hostName, mode = 'group', roundSeconds, totalRounds }) {
    const roomCode = generateUniqueCode();
    const is1v1 = mode === '1v1';
    const parsedDuration = Number(roundSeconds);
    const validRoundSeconds =
      Number.isInteger(parsedDuration) &&
      parsedDuration >= GAME_CONFIG.MIN_ROUND_SECONDS &&
      parsedDuration <= GAME_CONFIG.MAX_ROUND_SECONDS
        ? parsedDuration
        : GAME_CONFIG.ROUND_SECONDS;

    const defaultRounds = is1v1 ? 5 : 6;
    const parsedRounds = Number(totalRounds);
    const validTotalRounds =
      Number.isInteger(parsedRounds) &&
      parsedRounds >= GAME_CONFIG.MIN_ROUNDS &&
      parsedRounds <= GAME_CONFIG.MAX_ROUNDS
        ? parsedRounds
        : defaultRounds;

    const room = {
      roomCode,
      mode,
      status: 'lobby', // 'lobby' | 'bidding' | 'reveal' | 'ended'
      hostId: null, // Will be bound when host connects via Socket
      maxPlayers: is1v1 ? 2 : 7,
      totalRounds: validTotalRounds,
      currentRound: 0,
      roundSeconds: validRoundSeconds,
      startingCash: is1v1 ? 1500 : 1000,
      players: [],
      roundData: null,
      awards: [],
      rivalryHeadline: '',
      chatHistory: [],
      timerInterval: null,
      createdAt: Date.now()
    };

    rooms.set(roomCode, room);

    // Auto-clean rooms created via REST API if no player joins within 10 minutes
    setTimeout(() => {
      const existing = rooms.get(roomCode);
      if (existing && existing.players.length === 0) {
        if (existing.timerInterval) clearInterval(existing.timerInterval);
        rooms.delete(roomCode);
      }
    }, 10 * 60 * 1000);

    return room;
  }

  getRoomByCode(roomCode) {
    if (typeof roomCode !== 'string') return null;
    return rooms.get(roomCode.trim().toUpperCase()) || null;
  }

  checkRoomAvailability(roomCode) {
    const room = this.getRoomByCode(roomCode);
    if (!room) {
      return { available: false, status: 404, message: 'cant find room , please check your code again' };
    }
    if (room.status !== 'lobby') {
      return { available: false, status: 400, message: 'Match has already begun' };
    }
    if (room.players.length >= room.maxPlayers) {
      return { available: false, status: 400, message: `Room is already full! (Max ${room.maxPlayers} players)` };
    }
    return {
      available: true,
      roomSummary: {
        roomCode: room.roomCode,
        mode: room.mode,
        playerCount: room.players.length,
        maxPlayers: room.maxPlayers
      }
    };
  }

  addPlayerToRoom({ roomCode, socketId, playerName }) {
    const check = this.checkRoomAvailability(roomCode);
    if (!check.available) return { error: check.message };

    const room = this.getRoomByCode(roomCode);
    const isFirstPlayer = room.players.length === 0;

    if (isFirstPlayer) {
      room.hostId = socketId;
    }

    const newPlayer = {
      id: socketId,
      name: playerName,
      cash: room.startingCash,
      powerUsed: false,
      boxesWon: [],
      stats: {
        bombsWon: 0,
        jackpotsWon: 0,
        totalSpent: 0,
        bluffMessagesCount: 0,
        successfulBluffs: 0,
        stealsInflicted: []
      }
    };

    room.players.push(newPlayer);
    return { room, player: newPlayer };
  }

  removePlayerBySocket(socketId) {
    for (const [code, room] of rooms.entries()) {
      const idx = room.players.findIndex((p) => p.id === socketId);
      if (idx !== -1) {
        const [removed] = room.players.splice(idx, 1);
        if (room.players.length === 0) {
          if (room.timerInterval) clearInterval(room.timerInterval);
          rooms.delete(code);
          return null;
        }
        if (room.hostId === socketId) {
          room.hostId = room.players[0].id;
        }
        return { room, removedPlayer: removed };
      }
    }
    return null;
  }

  sanitizeRoomForPublic(room) {
    return {
      roomCode: room.roomCode,
      mode: room.mode,
      status: room.status,
      hostId: room.hostId,
      maxPlayers: room.maxPlayers,
      totalRounds: room.totalRounds,
      currentRound: room.currentRound,
      roundSeconds: room.roundSeconds,
      players: room.players,
      roundData: room.roundData
        ? {
            items: (room.roundData.items || []).map((it) => ({
              name: it.name,
              icon: it.icon,
              basePrice: it.basePrice,
              clue: it.clue
            })),
            item: room.roundData.activeItem
              ? {
                  name: room.roundData.activeItem.name,
                  icon: room.roundData.activeItem.icon,
                  basePrice: room.roundData.activeItem.basePrice,
                  clue: room.roundData.activeItem.clue
                }
              : null,
            itemCount: (room.roundData.items || []).length,
            boxCount: (room.roundData.items || room.roundData.boxes || []).length,
            selectedItemIndex: room.roundData.selectedItemIndex ?? room.roundData.selectedBoxIndex ?? 0,
            selectedBoxIndex: room.roundData.selectedItemIndex ?? room.roundData.selectedBoxIndex ?? 0,
            highestBid: room.roundData.highestBid,
            highestBidderId: room.roundData.highestBidderId,
            highestBidderName: room.roundData.highestBidderName,
            timeLeft: room.roundData.timeLeft
          }
        : null,
      awards: room.awards || [],
      rivalryHeadline: room.rivalryHeadline || '',
      chatHistory: room.chatHistory
    };
  }
}

module.exports = new RoomService();

// we used map means active rams are stored in  RAM , used santitization so that insider info cant be expose in dev tools 