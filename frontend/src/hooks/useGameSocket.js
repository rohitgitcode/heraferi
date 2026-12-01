import { useState, useEffect, useRef } from 'react';
import socket from '../services/socket';
import soundEngine from '../utils/soundEngine';

/**
 * Encapsulates real-time Socket.io event subscriptions, game state,
 * secret insider intel, and table chat actions.
 */
export function useGameSocket(addToast) {
    const [room, setRoom] = useState(null);
    const [currentUserId, setCurrentUserId] = useState('');
    const [playerName, setPlayerName] = useState('');
    const [secretPeek, setSecretPeek] = useState(null);
    const [typingUsers, setTypingUsers] = useState([]);
    const [reactions, setReactions] = useState([]);
    const [roundRevealData, setRoundRevealData] = useState(null);
    const [isChatOpenMobile, setIsChatOpenMobile] = useState(false);
    const [unreadChatCount, setUnreadChatCount] = useState(0);
    const [latestChatBanner, setLatestChatBanner] = useState(null);

    const isChatOpenMobileRef = useRef(isChatOpenMobile);
    const bannerTimeoutRef = useRef(null);
    const currentRoundRef = useRef(0);
    const newPeekReceivedRef = useRef(false);
    const addToastRef = useRef(addToast);

    useEffect(() => {
        addToastRef.current = addToast;
    }, [addToast]);

    useEffect(() => {
        isChatOpenMobileRef.current = isChatOpenMobile;
    }, [isChatOpenMobile]);

    useEffect(() => {
        const onConnect = () => setCurrentUserId(socket.id);
        const onConnectError = () =>
            addToastRef.current?.('Unable to reach game server. Check if backend is running.', 'error');

        const onRoomUpdated = (updatedRoom) => {
            const isNewRound =
                currentRoundRef.current !== 0 && currentRoundRef.current !== updatedRoom.currentRound;
            currentRoundRef.current = updatedRoom.currentRound;

            if (updatedRoom.status === 'ended') {
                setRoundRevealData(null);
                setSecretPeek(null);
            } else if (isNewRound && updatedRoom.status === 'bidding') {
                // If a new bidding round starts and no new peek was received for it yet, clear stale peek
                if (!newPeekReceivedRef.current) {
                    setSecretPeek(null);
                }
                newPeekReceivedRef.current = false;
            }

            setRoom((prev) => {
                if (
                    prev?.roundData &&
                    updatedRoom.roundData &&
                    updatedRoom.status === 'bidding' &&
                    updatedRoom.roundData.highestBidderId &&
                    updatedRoom.roundData.highestBid > prev.roundData.highestBid
                ) {
                    soundEngine.playBidTap();
                }
                if (isNewRound && updatedRoom.status === 'bidding') {
                    // Reset stale reveal flags from previous round
                    return {
                        ...updatedRoom,
                        revealedBox: null,
                        outcomeSummary: null
                    };
                }
                if (updatedRoom.status === 'ended' && prev) {
                    return {
                        ...updatedRoom,
                        awards: updatedRoom.awards?.length ? updatedRoom.awards : prev.awards || [],
                        rivalryHeadline: updatedRoom.rivalryHeadline || prev.rivalryHeadline || ''
                    };
                }
                return updatedRoom;
            });
        };

        const onTimerTick = ({ timeLeft }) => {
            if (timeLeft > 0 && timeLeft <= 5) {
                soundEngine.playHeartbeatTick();
            }
            setRoom((prev) =>
                prev?.roundData ? { ...prev, roundData: { ...prev.roundData, timeLeft } } : prev
            );
        };

        const onSecretPeek = (secretInfo) => {
            newPeekReceivedRef.current = true;
            setSecretPeek(secretInfo);
            addToastRef.current?.('Confidential insider intel received! Check the vault banner.', 'info');
        };

        const onRoundRevealed = ({
            room: updatedRoom,
            revealedBox,
            outcomeSummary,
            isGameOver,
            awards = [],
            rivalryHeadline = ''
        }) => {
            newPeekReceivedRef.current = false;
            setSecretPeek(null);
            setRoom({
                ...updatedRoom,
                status: isGameOver ? 'ended' : 'reveal',
                revealedBox,
                outcomeSummary,
                awards,
                rivalryHeadline
            });
        };

        const onReceiveMessage = (message) => {
            setRoom((prev) =>
                prev ? { ...prev, chatHistory: [...(prev.chatHistory || []), message] } : prev
            );
            if (message.type === 'user') {
                if (!isChatOpenMobileRef.current) {
                    setUnreadChatCount((c) => c + 1);
                    // Flash floating message preview at top
                    setLatestChatBanner(message);
                    if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current);
                    bannerTimeoutRef.current = setTimeout(() => {
                        setLatestChatBanner(null);
                    }, 4000);
                }
            }
        };

        const onPlayerTyping = ({ senderName, isTyping }) => {
            setTypingUsers((prev) =>
                isTyping
                    ? prev.includes(senderName)
                        ? prev
                        : [...prev, senderName]
                    : prev.filter((name) => name !== senderName)
            );
        };

        const onReceiveReaction = (reactionItem) => {
            setReactions((prev) => [...prev, reactionItem]);
            setTimeout(() => {
                setReactions((prev) => prev.filter((r) => r.id !== reactionItem.id));
            }, 2400);
        };

        const onRoundReveal = (data) => {
            soundEngine.playHammerBang();
            if (data.winnerAlias && data.winnerAlias !== 'Nobody') {
                if ((data.net ?? 0) >= 0) {
                    soundEngine.playCashRegister();
                } else {
                    const isPolice = /police|chori|seized|raid/i.test(data.conditionLabel || '');
                    soundEngine.playPoliceSiren(isPolice);
                }
            }
            setRoundRevealData(data);
        };
        const onRoundStart = () => setRoundRevealData(null);
        const onMatchEnded = ({ room: finalRoom }) => {
            setRoundRevealData(null);
            setSecretPeek(null);
            if (finalRoom) {
                setRoom(finalRoom);
            }
        };

        socket.on('connect', onConnect);
        socket.on('connect_error', onConnectError);
        socket.on('room_updated', onRoomUpdated);
        socket.on('timer_tick', onTimerTick);
        socket.on('secret_peek', onSecretPeek);
        socket.on('round_reveal', onRoundReveal);
        socket.on('round_start', onRoundStart);
        socket.on('round_revealed', onRoundRevealed);
        socket.on('match_ended', onMatchEnded);
        socket.on('receive_message', onReceiveMessage);
        socket.on('player_typing', onPlayerTyping);
        socket.on('receive_reaction', onReceiveReaction);

        return () => {
            socket.off('connect', onConnect);
            socket.off('connect_error', onConnectError);
            socket.off('room_updated', onRoomUpdated);
            socket.off('timer_tick', onTimerTick);
            socket.off('secret_peek', onSecretPeek);
            socket.off('round_reveal', onRoundReveal);
            socket.off('round_start', onRoundStart);
            socket.off('round_revealed', onRoundRevealed);
            socket.off('match_ended', onMatchEnded);
            socket.off('receive_message', onReceiveMessage);
            socket.off('player_typing', onPlayerTyping);
            socket.off('receive_reaction', onReceiveReaction);
        };
    }, [addToast]);

    const ensureConnected = (callback) => {
        if (socket.connected) {
            setCurrentUserId(socket.id);
            callback();
            return;
        }
        socket.connect();
        socket.once('connect', () => {
            setCurrentUserId(socket.id);
            callback();
        });
    };

    const createRoom = ({ playerName: alias, mode, roundSeconds, totalRounds }, done) => {
        setPlayerName(alias);
        ensureConnected(() => {
            socket.emit('create_room', { playerName: alias, mode, roundSeconds, totalRounds }, (res) => {
                if (done) done();
                if (res?.error) return addToast(res.error, 'error');
                setRoom(res.room);
                setSecretPeek(null);
                addToast(`Table ${res.room.roomCode} opened!`, 'success');
            });
        });
    };

    const joinRoom = ({ roomCode, playerName: alias }, done) => {
        setPlayerName(alias);
        ensureConnected(() => {
            socket.emit('join_room', { roomCode, playerName: alias }, (res) => {
                if (done) done();
                if (res?.error) return addToast(res.error, 'error');
                setRoom(res.room);
                setSecretPeek(null);
                addToast(`Joined Table #${res.room.roomCode}`, 'success');
            });
        });
    };

    const startGame = () => room && socket.emit('start_game', { roomCode: room.roomCode });

    const placeBid = (amount) => {
        if (!room) return;
        socket.emit('place_bid', { roomCode: room.roomCode, amount }, (res) => {
            if (res?.error) addToast(res.error, 'error');
        });
    };

    const usePower = () => {
        if (!room) return;
        socket.emit('use_power', { roomCode: room.roomCode }, (res) => {
            if (res?.error) addToast(res.error, 'error');
            else addToast('Trump card activated!', 'success');
        });
    };

    const sendMessage = ({ text, replyTo }) => {
        if (!room) return;
        socket.emit('send_message', { roomCode: room.roomCode, senderName: playerName, text, replyTo });
    };

    const setTyping = (isTyping) => {
        if (!room) return;
        socket.emit('typing', { roomCode: room.roomCode, senderName: playerName, isTyping });
    };

    const sendReaction = (emoji) => {
        if (!room) return;
        socket.emit('send_reaction', { roomCode: room.roomCode, senderName: playerName, emoji });
    };

    const leaveRoom = () => {
        socket.disconnect();
        setRoom(null);
        setSecretPeek(null);
        setRoundRevealData(null);
        currentRoundRef.current = 0;
        newPeekReceivedRef.current = false;
        setTypingUsers([]);
        setUnreadChatCount(0);
        setIsChatOpenMobile(false);
    };

    const openMobileChat = () => {
        setIsChatOpenMobile(true);
        setUnreadChatCount(0);
        setLatestChatBanner(null);
    };

    return {
        room,
        currentUserId,
        secretPeek,
        roundRevealData,
        typingUsers,
        reactions,
        unreadChatCount,
        latestChatBanner,
        dismissChatBanner: () => setLatestChatBanner(null),
        isChatOpenMobile,
        openMobileChat,
        closeMobileChat: () => setIsChatOpenMobile(false),
        createRoom,
        joinRoom,
        startGame,
        placeBid,
        usePower,
        sendMessage,
        setTyping,
        sendReaction,
        leaveRoom
    };
}