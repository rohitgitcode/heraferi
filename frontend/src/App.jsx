import { useToast } from './hooks/useToast';
import { useGameSocket } from './hooks/useGameSocket';
import ToastContainer from './components/Toast';
import HomeLobby from './pages/HomeLobby';
import GameRoom from './pages/GameRoom';

/**
 * Root Application Shell.
 * Delegates notification state to useToast and real-time game logic to useGameSocket.
 */
export default function App() {
  const { toasts, addToast, dismissToast } = useToast();
  const game = useGameSocket(addToast);

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {!game.room ? (
        <HomeLobby
          onCreateRoom={game.createRoom}
          onJoinRoom={game.joinRoom}
          addToast={addToast}
        />
      ) : (
        <GameRoom
          room={game.room}
          currentUserId={game.currentUserId}
          secretPeek={game.secretPeek}
          roundRevealData={game.roundRevealData}
          typingUsers={game.typingUsers}
          reactions={game.reactions}
          unreadChatCount={game.unreadChatCount}
          latestChatBanner={game.latestChatBanner}
          onDismissChatBanner={game.dismissChatBanner}
          isChatOpenMobile={game.isChatOpenMobile}
          onOpenChatMobile={game.openMobileChat}
          onCloseChatMobile={game.closeMobileChat}
          onStartGame={game.startGame}
          onPlaceBid={game.placeBid}
          onUsePower={game.usePower}
          onSendMessage={game.sendMessage}
          onTypingChange={game.setTyping}
          onSendReaction={game.sendReaction}
          onLeaveRoom={game.leaveRoom}
          addToast={addToast}
        />
      )}
    </>
  );
}