const mongoose = require('mongoose');
const { getRandomItemLots, shuffle } = require('../game/items');
const {
  GAME_MODES,
  ROOM_STATUS,
  BOX_TYPES,
  POWER_TYPES,
  GAME_CONFIG
} = require('../constants/gameEnums');
const roomService = require('./roomService');
const Match = require('../models/Match');

// In-memory match history fallback used when MongoDB is not connected
const inMemoryMatches = [];

function formatOrdinal(num) {
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

class AuctionService {
  startRound(room) {
    // Initialize item lots, insiders, and round-scoped chat tracking
    room.currentRound += 1;
    room.status = ROOM_STATUS.BIDDING;

    const roundDuration = room.roundSeconds || GAME_CONFIG.ROUND_SECONDS;

    if (room.mode === GAME_MODES.ONE_VS_ONE) {
      const items = getRandomItemLots(2);
      room.roundData = {
        items,
        boxes: items,
        activeItem: items[0],
        selectedItemIndex: 0,
        selectedBoxIndex: 0,
        insiderMap: {
          [room.players[0].id]: {
            itemIndex: 0,
            conditionLabel: items[0].condition.label,
            item: { name: items[0].name, icon: items[0].icon, basePrice: items[0].basePrice, clue: items[0].clue },
            boxIndex: 0,
            box: { title: items[0].name, description: items[0].condition.label, type: 'item' }
          },
          [room.players[1].id]: {
            itemIndex: 1,
            conditionLabel: items[1].condition.label,
            item: { name: items[1].name, icon: items[1].icon, basePrice: items[1].basePrice, clue: items[1].clue },
            boxIndex: 1,
            box: { title: items[1].name, description: items[1].condition.label, type: 'item' }
          }
        },
        chatSendersInRound: {},
        highestBid: GAME_CONFIG.BASE_BID,
        highestBidderId: null,
        highestBidderName: null,
        timeLeft: roundDuration
      };
    } else {
      const [item] = getRandomItemLots(1);
      const shuffledPlayers = shuffle(room.players);
      const insiderCount = room.players.length >= 5 ? 2 : 1;
      const insiders = shuffledPlayers.slice(0, insiderCount);

      const insiderMap = {};
      insiders.forEach((p) => {
        insiderMap[p.id] = {
          itemIndex: 0,
          conditionLabel: item.condition.label,
          item: { name: item.name, icon: item.icon, basePrice: item.basePrice, clue: item.clue },
          boxIndex: 0,
          box: { title: item.name, description: item.condition.label, type: 'item' }
        };
      });

      room.roundData = {
        items: [item],
        boxes: [item],
        activeItem: item,
        selectedItemIndex: 0,
        selectedBoxIndex: 0,
        insiderMap,
        chatSendersInRound: {},
        highestBid: GAME_CONFIG.BASE_BID,
        highestBidderId: null,
        highestBidderName: null,
        timeLeft: roundDuration
      };
    }

    return room;
  }

  placeBid(roomCode, socketId, amount) {// checks if bidder has enough cash and if bid is higher than current highest bid, then updates the roundData with new highest bid and bidder info
    const room = roomService.getRoomByCode(roomCode);
    if (!room || room.status !== ROOM_STATUS.BIDDING) {
      return { error: 'Cant bid currently ' };
    }

    const player = room.players.find((p) => p.id === socketId);
    if (!player) return { error: 'cant find player' };

    const bidAmount = Number(amount);
    if (!Number.isInteger(bidAmount) || bidAmount <= 0) {
      return { error: 'Bid amount must be a positive whole number.' };
    }

    // Prevent consecutive bids from the current highest bidder
    if (room.roundData.highestBidderId === player.id) {
      return { error: 'You already hold the highest bid! Wait for another player to outbid you.' };
    }

    if (room.roundData.highestBidderId === null) {
      if (bidAmount < room.roundData.highestBid) {
        return { error: `Boli kam se kam ₹${room.roundData.highestBid} se shuru karo!` };
      }
    } else if (bidAmount <= room.roundData.highestBid) {
      return { error: `Boli ₹${room.roundData.highestBid} se zyada honi chahiye!` };
    }

    if (bidAmount > player.cash) {
      return { error: 'you dont have enough cash' };
    }

    room.roundData.highestBid = bidAmount;
    room.roundData.highestBidderId = player.id;
    room.roundData.highestBidderName = player.name;

    if (room.roundData.timeLeft < GAME_CONFIG.SNIPE_EXTENSION_SECONDS) {
      room.roundData.timeLeft = GAME_CONFIG.SNIPE_EXTENSION_SECONDS;
    }

    return { room, bidderName: player.name, amount: bidAmount };
  }

  usePowerCard(roomCode, socketId) {
    const room = roomService.getRoomByCode(roomCode);
    if (!room || room.status !== ROOM_STATUS.BIDDING) {
      return { error: 'Power card abhi use nahi ho sakta.' };
    }

    const player = room.players.find((p) => p.id === socketId);
    if (!player || player.powerUsed) {
      return { error: 'Power card already use ho chuka hai!' };
    }

    player.powerUsed = true;

    if (room.mode === GAME_MODES.ONE_VS_ONE) {
      room.roundData.selectedItemIndex = room.roundData.selectedItemIndex === 0 ? 1 : 0;
      room.roundData.selectedBoxIndex = room.roundData.selectedItemIndex;
      room.roundData.activeItem = room.roundData.items[room.roundData.selectedItemIndex];
      return {
        room,
        powerType: POWER_TYPES.SWAP,
        actorName: player.name,
        newItemIndex: room.roundData.selectedItemIndex,
        newBoxIndex: room.roundData.selectedItemIndex
      };
    }

    const activeItem = room.roundData.activeItem || room.roundData.items[0];
    room.roundData.insiderMap[player.id] = {
      itemIndex: 0,
      conditionLabel: activeItem.condition.label,
      item: { name: activeItem.name, icon: activeItem.icon, basePrice: activeItem.basePrice, clue: activeItem.clue },
      boxIndex: 0,
      box: { title: activeItem.name, description: activeItem.condition.label, type: 'item' }
    };
    return {
      room,
      powerType: POWER_TYPES.PEEK,
      actorName: player.name,
      conditionLabel: activeItem.condition.label,
      item: { name: activeItem.name, icon: activeItem.icon, basePrice: activeItem.basePrice, clue: activeItem.clue },
      secretBox: { title: activeItem.name, description: activeItem.condition.label, type: 'item' }
    };
  }
  // Resolve round outcome once timer hits 00s and persist match awards on final round
  async resolveRound(roomCode) {
    const room = roomService.getRoomByCode(roomCode);
    if (!room || !room.roundData) return null;

    room.status = ROOM_STATUS.REVEAL;
    const activeItem = room.roundData.activeItem || room.roundData.items[room.roundData.selectedItemIndex || 0];
    const condition = activeItem.condition;
    const fine = condition.fine || 0;
    const trueValue = Math.round(activeItem.basePrice * condition.multiplier) - fine;

    const winnerId = room.roundData.highestBidderId;
    let outcomeSummary = '';
    let winnerAlias = 'Nobody';
    let net = 0;
    let headline = '';

    if (!winnerId) {
      outcomeSummary = `Kisi ne boli nahi lagayi! "${activeItem.name}" unsold reh gaya.`;
      headline = `Nobody bid on "${activeItem.name}"! The lot returned to the seller.`;
    } else {
      const winner = room.players.find((p) => p.id === winnerId);
      if (!winner) {
        outcomeSummary = `Winner table chhod kar chala gaya! "${activeItem.name}" wapas chala gaya.`;
        headline = `Winner vanished! "${activeItem.name}" went unclaimed.`;
      } else {
        winnerAlias = winner.name;
        const bidPaid = room.roundData.highestBid;
        net = trueValue - bidPaid;

        winner.cash += net;
        winner.stats.totalSpent += bidPaid;
        if (net >= 0) {
          winner.stats.jackpotsWon += 1;
        } else {
          winner.stats.bombsWon += 1;
          const chatSenders = room.roundData.chatSendersInRound || {};
          room.players.forEach((p) => {
            if (p.id !== winner.id && chatSenders[p.id] > 0) {
              p.stats.successfulBluffs += chatSenders[p.id];
            }
          });
        }

        winner.boxesWon = winner.boxesWon || [];
        winner.boxesWon.push({
          round: room.currentRound,
          title: activeItem.name,
          icon: activeItem.icon || '📦',
          conditionLabel: condition.label,
          bidPaid,
          trueValue,
          type: net >= 0 ? 'jackpot' : 'bomb',
          value: net
        });

        const templates = condition.headlines || [
          '{winner} claims the lot with net ₹{amount}!'
        ];
        const template = templates[Math.floor(Math.random() * templates.length)];
        headline = template
          .replace(/{winner}/g, winnerAlias)
          .replace(/{amount}/g, Math.abs(net).toLocaleString('en-IN'));

        outcomeSummary = net >= 0
          ? `🤑 ${winner.name} won "${activeItem.name}" (${condition.label}) for ₹${bidPaid}! Net Munafa: +₹${net} (True Value: ₹${trueValue})`
          : `💥 ${winner.name} bought "${activeItem.name}" (${condition.label}) for ₹${bidPaid}! Net Loss: -₹${Math.abs(net)} (True Value: ₹${trueValue})`;
      }
    }

    let awards = [];
    let rivalryHeadline = '';

    const isGameOver = room.currentRound >= room.totalRounds;
    if (isGameOver) {
      room.status = ROOM_STATUS.ENDED;
      room.players.sort((a, b) => b.cash - a.cash);
      awards = this.computeAwards(room);
      rivalryHeadline = await this.generateRivalryHeadline(room);
      room.awards = awards;
      room.rivalryHeadline = rivalryHeadline;
      await this.persistMatchResult(room, awards, rivalryHeadline);
    }

    const publicItem = {
      name: activeItem.name,
      icon: activeItem.icon,
      basePrice: activeItem.basePrice,
      clue: activeItem.clue
    };

    return {
      room,
      revealedItem: publicItem,
      revealedBox: { title: activeItem.name, type: net >= 0 ? 'jackpot' : 'bomb', value: net, description: condition.label },
      conditionLabel: condition.label,
      trueValue,
      winnerAlias,
      net,
      headline,
      outcomeSummary,
      isGameOver,
      awards,
      rivalryHeadline
    };
  }

  /**
   * Computes post-match comedy awards from player metrics accumulated during rounds.
   */
  computeAwards(room) {
    const awards = [];
    const players = room.players || [];
    if (players.length === 0) return awards;

    // 1. Bomb King: Highest bombsWon (>= 1)
    const bombCandidates = [...players]
      .filter((p) => (p.stats?.bombsWon || 0) >= 1)
      .sort((a, b) => b.stats.bombsWon - a.stats.bombsWon || a.cash - b.cash);

    if (bombCandidates.length > 0) {
      const bombKing = bombCandidates[0];
      awards.push({
        title: 'Bomb King',
        playerName: bombKing.name,
        reason: `Detonated ${bombKing.stats.bombsWon} mystery bomb${bombKing.stats.bombsWon > 1 ? 's' : ''} at the auction table.`
      });
    }

    // 2. Master Bluffer (Sabse Bada Jhootha): Sent chat messages in rounds where an opponent bought a bomb
    const blufferCandidates = [...players]
      .filter((p) => (p.stats?.successfulBluffs || 0) >= 1)
      .sort(
        (a, b) =>
          b.stats.successfulBluffs - a.stats.successfulBluffs ||
          (b.stats.bluffMessagesCount || 0) - (a.stats.bluffMessagesCount || 0)
      );

    if (blufferCandidates.length > 0) {
      const masterBluffer = blufferCandidates[0];
      awards.push({
        title: 'Master Bluffer (Sabse Bada Jhootha)',
        playerName: masterBluffer.name,
        reason: `Sent ${masterBluffer.stats.successfulBluffs} chat bluff${masterBluffer.stats.successfulBluffs > 1 ? 's' : ''} in rounds where rivals bought bombs.`
      });
    }

    // 3. Big-Hearted Fool (Dil ka Bada Bewakoof): Highest totalSpent relative to net gain
    const spenderCandidates = [...players]
      .filter((p) => (p.stats?.totalSpent || 0) > 0)
      .sort((a, b) => {
        const netA = a.cash - room.startingCash;
        const netB = b.cash - room.startingCash;
        const ratioA = a.stats.totalSpent - netA;
        const ratioB = b.stats.totalSpent - netB;
        return ratioB - ratioA || b.stats.totalSpent - a.stats.totalSpent;
      });

    if (spenderCandidates.length > 0) {
      const fool = spenderCandidates[0];
      const netGain = fool.cash - room.startingCash;
      const formattedSpent = fool.stats.totalSpent.toLocaleString('en-IN');
      const formattedNet =
        netGain >= 0
          ? `+₹${netGain.toLocaleString('en-IN')}`
          : `-₹${Math.abs(netGain).toLocaleString('en-IN')}`;

      awards.push({
        title: 'Big-Hearted Fool (Dil ka Bada Bewakoof)',
        playerName: fool.name,
        reason: `Splurged ₹${formattedSpent} in bids for a net purse change of ${formattedNet}.`
      });
    }

    return awards;
  }

  /**
   * Queries past match history between winner and runner-up to build a rivalry headline.
   */
  async generateRivalryHeadline(room) {
    const champion = room.players[0];
    const runnerUp = room.players[1];
    if (!champion) return '';

    const fallbackHeadline = runnerUp
      ? `${champion.name} outbid ${runnerUp.name} to sweep the ₹${champion.cash.toLocaleString('en-IN')} club purse!`
      : `${champion.name} swept the ${room.mode.toUpperCase()} table with ₹${champion.cash.toLocaleString('en-IN')}!`;

    if (!runnerUp) return fallbackHeadline;

    try {
      let priorWinsAgainstRunnerUp = 0;
      let priorLossesToRunnerUp = 0;

      if (mongoose.connection.readyState === 1) {
        const [wins, losses] = await Promise.all([
          Match.find({
            winnerName: champion.name,
            'participants.name': runnerUp.name
          }).lean(),
          Match.find({
            winnerName: runnerUp.name,
            'participants.name': champion.name
          }).lean()
        ]);
        priorWinsAgainstRunnerUp = wins.length;
        priorLossesToRunnerUp = losses.length;
      } else {
        priorWinsAgainstRunnerUp = inMemoryMatches.filter(
          (m) =>
            m.winnerName === champion.name &&
            m.participants.some((p) => p.name === runnerUp.name)
        ).length;
        priorLossesToRunnerUp = inMemoryMatches.filter(
          (m) =>
            m.winnerName === runnerUp.name &&
            m.participants.some((p) => p.name === champion.name)
        ).length;
      }

      if (priorWinsAgainstRunnerUp >= 1) {
        const totalWins = priorWinsAgainstRunnerUp + 1;
        return `${champion.name} looted ${runnerUp.name} for the ${formatOrdinal(totalWins)} time at the club!`;
      }

      if (priorLossesToRunnerUp >= 1) {
        return `${champion.name} settled the score against rival ${runnerUp.name} with ₹${champion.cash.toLocaleString('en-IN')}!`;
      }
    } catch (err) {
      console.error('⚠️ Rivalry query error:', err.message);
    }

    return fallbackHeadline;
  }

  async persistMatchResult(room, awards = [], rivalryHeadline = '') {
    try {
      const champion = room.players[0];
      if (!champion) return;

      const participants = room.players.map((p) => ({
        name: p.name,
        finalCash: p.cash
      }));

      const headline =
        rivalryHeadline ||
        `BREAKING: ${champion.name} swept the ${room.mode.toUpperCase()} table with ₹${champion.cash.toLocaleString('en-IN')}!`;

      const matchPayload = {
        roomCode: room.roomCode,
        mode: room.mode,
        winnerName: champion.name,
        winnerCash: champion.cash,
        headline,
        rivalryHeadline: headline,
        awards,
        participants
      };

      if (mongoose.connection.readyState !== 1) {
        inMemoryMatches.unshift(matchPayload);
        if (inMemoryMatches.length > 50) inMemoryMatches.pop();
        return;
      }

      await Match.create(matchPayload);
    } catch (err) {
      console.error('⚠️ Match persist error:', err.message);
    }
  }
}

module.exports = new AuctionService();