const roomService = require('../services/roomService');
const auctionService = require('../services/auctionService');
const { ROOM_STATUS, POWER_TYPES, GAME_CONFIG } = require('../constants/gameEnums');

const REVEAL_MS = 7000;

const HEADLINE_TEMPLATES = {
  jackpot: [
    '{winner} strikes pure gold! Bags ₹{amount} in high-stakes heist!',
    'Fortune favors {winner}! A massive ₹{amount} windfall unlocked!',
    'Jackpot cracked by {winner}! Walks away with ₹{amount}!'
  ],
  bomb: [
    'BOOM! {winner} gets scorched by a ₹{amount} blast!',
    'Total devastation! {winner} opens the vault and loses ₹{amount}!',
    'Lethal trap sprung! {winner} burns ₹{amount} into ash!'
  ],
  pickpocket: [
    '{winner} turns pickpocket! Swipes ₹{amount} right from the table!',
    'Sleight of hand! {winner} stealthily steals ₹{amount} in broad daylight!',
    'Shadow heist! {winner} loots ₹{amount} from unsuspecting rivals!'
  ]
};

function pushSystemChat(io, room, text) {
  const sysMsg = {
    id: Date.now() + Math.random(),
    type: 'system',
    text,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
  room.chatHistory.push(sysMsg);
  io.to(room.roomCode).emit('receive_message', sysMsg);
}

function startRoundLoop(io, room) {
  if (room.timerInterval) clearInterval(room.timerInterval);

  auctionService.startRound(room);
  io.to(room.roomCode).emit('room_updated', roomService.sanitizeRoomForPublic(room));

  Object.entries(room.roundData.insiderMap).forEach(([playerSocketId, secretInfo]) => {
    io.to(playerSocketId).emit('secret_peek', secretInfo);
  });

  pushSystemChat(
    io,
    room,
    `🔔 Round ${room.currentRound}/${room.totalRounds} shuru! Boli ₹${GAME_CONFIG.BASE_BID} se start hai.`
  );

  room.timerInterval = setInterval(async () => {
    if (!room.roundData) return;
    room.roundData.timeLeft -= 1;

    io.to(room.roomCode).emit('timer_tick', { timeLeft: room.roundData.timeLeft });

    if (room.roundData.timeLeft <= 0) {
      clearInterval(room.timerInterval);
      const result = await auctionService.resolveRound(room.roomCode);
      if (result) {
        const {
          revealedItem,
          conditionLabel,
          trueValue,
          winnerAlias,
          net,
          headline,
          outcomeSummary,
          isGameOver
        } = result;

        const amount = result.room.roundData?.highestBid || 0;
        const vaultType = net >= 0 ? 'jackpot' : 'bomb';

        io.to(room.roomCode).emit('round_reveal', {
          item: revealedItem,
          conditionLabel,
          trueValue,
          winnerAlias,
          net,
          headline,
          vaultType,
          amount,
          cashDelta: net
        });

        pushSystemChat(io, room, outcomeSummary);
        io.to(room.roomCode).emit('round_revealed', {
          room: roomService.sanitizeRoomForPublic(result.room),
          revealedItem,
          revealedBox: result.revealedBox,
          conditionLabel,
          trueValue,
          net,
          outcomeSummary,
          isGameOver,
          awards: result.awards || [],
          rivalryHeadline: result.rivalryHeadline || ''
        });

        if (!result.isGameOver) {
          setTimeout(() => {
            const currentRoom = roomService.getRoomByCode(room.roomCode);
            if (currentRoom && currentRoom.status === ROOM_STATUS.REVEAL) {
              io.to(room.roomCode).emit('round_start', { round: currentRoom.currentRound + 1 });
              startRoundLoop(io, currentRoom);
            }
          }, REVEAL_MS);
        } else {
          setTimeout(() => {
            const currentRoom = roomService.getRoomByCode(room.roomCode);
            if (currentRoom) {
              const sanitized = roomService.sanitizeRoomForPublic(currentRoom);
              io.to(room.roomCode).emit('match_ended', { room: sanitized });
              io.to(room.roomCode).emit('room_updated', sanitized);
            }
          }, REVEAL_MS);
        }
      }
    }
  }, 1000);
}

module.exports = (io) => {
  io.on('connection', (socket) => {
    socket.on('create_room', ({ playerName, mode, roundSeconds, totalRounds } = {}, callback) => {
      const safeName = typeof playerName === 'string' && playerName.trim() ? playerName.trim().slice(0, 16) : 'Player 1';
      const safeMode = mode === '1v1' ? '1v1' : 'group';
      const room = roomService.createRoom({
        hostName: safeName,
        mode: safeMode,
        roundSeconds,
        totalRounds
      });
      const res = roomService.addPlayerToRoom({
        roomCode: room.roomCode,
        socketId: socket.id,
        playerName: safeName
      });

      socket.join(room.roomCode);
      pushSystemChat(io, res.room, `🎉 ${safeName} ne HeraPheri Club table banayi (${safeMode.toUpperCase()}).`);
      if (typeof callback === 'function') {
        callback({ room: roomService.sanitizeRoomForPublic(res.room) });
      }
    });

    socket.on('join_room', ({ roomCode, playerName } = {}, callback) => {
      const safeName = typeof playerName === 'string' && playerName.trim() ? playerName.trim().slice(0, 16) : 'Guest';
      const res = roomService.addPlayerToRoom({
        roomCode,
        socketId: socket.id,
        playerName: safeName
      });
      if (res.error) return typeof callback === 'function' && callback({ error: res.error });

      socket.join(res.room.roomCode);
      pushSystemChat(io, res.room, `👋 ${safeName} ne table join ki!`);
      io.to(res.room.roomCode).emit('room_updated', roomService.sanitizeRoomForPublic(res.room));
      if (typeof callback === 'function') {
        callback({ room: roomService.sanitizeRoomForPublic(res.room) });
      }
    });

    socket.on('start_game', ({ roomCode } = {}) => {
      const room = roomService.getRoomByCode(roomCode);
      if (!room || room.hostId !== socket.id || room.players.length < 2) return;
      startRoundLoop(io, room);
    });

    socket.on('place_bid', ({ roomCode, amount } = {}, callback) => {
      const res = auctionService.placeBid(roomCode, socket.id, amount);
      if (res.error) return typeof callback === 'function' && callback({ error: res.error });

      pushSystemChat(io, res.room, `💰 ${res.bidderName} ne ₹${res.amount} ki boli lagayi!`);
      io.to(res.room.roomCode).emit('room_updated', roomService.sanitizeRoomForPublic(res.room));
      if (typeof callback === 'function') callback({ success: true });
    });

    socket.on('use_power', ({ roomCode } = {}, callback) => {
      const res = auctionService.usePowerCard(roomCode, socket.id);
      if (res.error) return typeof callback === 'function' && callback({ error: res.error });

      if (res.powerType === POWER_TYPES.SWAP) {
        pushSystemChat(io, res.room, `🔄 ${res.actorName} ne ADLA-BADLI card chala! Active lot badal gaya!`);
        io.to(res.room.roomCode).emit('room_updated', roomService.sanitizeRoomForPublic(res.room));
      } else if (res.powerType === POWER_TYPES.PEEK) {
        // Keep Jasoosi (Peek) completely secret — do not notify or broadcast to other players
        socket.emit('secret_peek', {
          itemIndex: 0,
          conditionLabel: res.conditionLabel,
          item: res.item,
          boxIndex: 0,
          box: res.secretBox
        });
        socket.emit('room_updated', roomService.sanitizeRoomForPublic(res.room));
      }
      if (typeof callback === 'function') callback({ success: true });
    });

    socket.on('send_message', ({ roomCode, text, replyTo = null } = {}) => {
      const room = roomService.getRoomByCode(roomCode);
      if (!room || typeof text !== 'string' || !text.trim()) return;

      const sender = room.players.find((p) => p.id === socket.id);
      if (!sender) return;

      const msg = {
        id: Date.now() + Math.random(),
        type: 'user',
        senderId: socket.id,
        senderName: sender.name,
        text: text.trim().slice(0, 160),
        replyTo,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      // Track chat activity and active-round bluffing metrics
      if (sender.stats) {
        sender.stats.bluffMessagesCount += 1;
        if (room.status === ROOM_STATUS.BIDDING && room.roundData) {
          room.roundData.chatSendersInRound[socket.id] =
            (room.roundData.chatSendersInRound[socket.id] || 0) + 1;
        }
      }

      room.chatHistory.push(msg);
      io.to(room.roomCode).emit('receive_message', msg);
    });

    socket.on('typing', ({ roomCode, isTyping } = {}) => {
      const room = roomService.getRoomByCode(roomCode);
      const sender = room?.players.find((p) => p.id === socket.id);
      if (!sender) return;
      socket.to(room.roomCode).emit('player_typing', { senderName: sender.name, isTyping: Boolean(isTyping) });
    });

    socket.on('send_reaction', ({ roomCode, emoji } = {}) => {
      const room = roomService.getRoomByCode(roomCode);
      const sender = room?.players.find((p) => p.id === socket.id);
      if (!sender || typeof emoji !== 'string' || !emoji.trim()) return;
      io.to(room.roomCode).emit('receive_reaction', {
        id: Date.now() + Math.random(),
        senderName: sender.name,
        emoji: emoji.trim().slice(0, 8)
      });
    });

    socket.on('disconnect', () => {
      const res = roomService.removePlayerBySocket(socket.id);
      if (res) {
        pushSystemChat(io, res.room, `🚪 ${res.removedPlayer.name} table chhod kar chala gaya.`);

        // Agar chalte game mein player leave kare aur 1 ya 0 players bachein
        if (res.room.status !== ROOM_STATUS.LOBBY && res.room.status !== ROOM_STATUS.ENDED && res.room.players.length < 2) {
          if (res.room.timerInterval) clearInterval(res.room.timerInterval);
          res.room.status = ROOM_STATUS.ENDED;
          pushSystemChat(io, res.room, `⚠️ Khel khatam! Table par zaroori khiladi nahi bache.`);
          io.to(res.room.roomCode).emit('game_aborted', {
            message: 'Game samapt ho gaya kyunki khiladi match chhod kar chale gaye.',
            room: roomService.sanitizeRoomForPublic(res.room)
          });
        }

        io.to(res.room.roomCode).emit('room_updated', roomService.sanitizeRoomForPublic(res.room));
      }
    });
  });
};