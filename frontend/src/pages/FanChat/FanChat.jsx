import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConnectionStatus } from '../../components/common/ConnectionStatus';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import { getChatHistory, sendChatMessage } from '../../services/chatService';
import styles from './FanChat.module.css';

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function FanChat() {
  const { user, token } = useAuth();
  const { matchState, connectionStatus, lastChatEvent } = useMatch();
  const matchId = matchState.id || 'demo';

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [newMessageBadge, setNewMessageBadge] = useState(false);

  const listRef = useRef(null);
  const isNearBottomRef = useRef(true);

  const loadHistory = useCallback(async () => {
    try {
      const data = await getChatHistory(matchId, 60);
      setMessages(data?.messages || []);
    } catch (err) {
      setError(err.message || 'Could not load chat history.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Recover history whenever WebSocket reconnects cleanly.
  useEffect(() => {
    if (connectionStatus === 'CONNECTED') {
      loadHistory();
    }
  }, [connectionStatus, loadHistory]);

  // Append incoming real-time chat events with duplicate suppression.
  useEffect(() => {
    if (!lastChatEvent) return;

    if (lastChatEvent.type === 'chat_message' && lastChatEvent.data) {
      const incoming = lastChatEvent.data;
      setMessages((prev) => {
        if (prev.some((m) => m.messageId === incoming.messageId)) {
          return prev;
        }
        return [...prev, incoming];
      });
      if (isNearBottomRef.current) {
        window.setTimeout(() => {
          if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
          }
        }, 40);
      } else {
        setNewMessageBadge(true);
      }
    }

    if (lastChatEvent.type === 'chat_message_removed' && lastChatEvent.data?.messageId) {
      const removedId = lastChatEvent.data.messageId;
      setMessages((prev) => prev.filter((m) => m.messageId !== removedId));
    }
  }, [lastChatEvent]);

  function handleScroll() {
    if (!listRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = listRef.current;
    const nearBottom = scrollHeight - scrollTop - clientHeight < 80;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setNewMessageBadge(false);
    }
  }

  function scrollToLatest() {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
    setNewMessageBadge(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError('');
    setSending(true);
    try {
      const res = await sendChatMessage({ matchId, text: trimmed, token });
      setText('');
      if (res?.message) {
        setMessages((prev) =>
          prev.some((m) => m.messageId === res.message.messageId)
            ? prev
            : [...prev, res.message]
        );
      }
      window.setTimeout(scrollToLatest, 40);
    } catch (err) {
      setError(err.message || 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Fan Chat"
        subtitle={`${matchState.battingTeam.name} vs ${matchState.bowlingTeam.name} • ${matchState.score.runs}/${matchState.score.wickets} (${matchState.score.overs} ov)`}
        action={<ConnectionStatus status={connectionStatus} />}
      />

      <Card padding="none" className={styles.chatCard}>
        <div className={styles.chatHeader}>
          <span className={styles.roomTitle}>
            <MessageSquare size={16} aria-hidden="true" />
            Match Community Room
          </span>
          <span className={styles.ruleHint}>Moderated • Max 5 msgs / 10s</span>
        </div>

        <div ref={listRef} onScroll={handleScroll} className={styles.messageList}>
          {loading ? (
            <div className={styles.emptyState}>Loading fan discussion...</div>
          ) : messages.length === 0 ? (
            <div className={styles.emptyState}>
              <p className={styles.emptyTitle}>No messages yet</p>
              <p className={styles.emptyDesc}>
                Start the conversation about {matchState.battingTeam.name} vs{' '}
                {matchState.bowlingTeam.name}!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.userId === user?.id;
              return (
                <div
                  key={msg.messageId}
                  className={`${styles.bubbleRow} ${isMine ? styles.mineRow : styles.otherRow}`}
                >
                  <div className={`${styles.bubble} ${isMine ? styles.mineBubble : styles.otherBubble}`}>
                    <div className={styles.bubbleMeta}>
                      <span className={styles.username}>
                        {isMine ? 'You' : msg.username}
                      </span>
                      <span className={styles.time}>{formatTime(msg.createdAt)}</span>
                    </div>
                    <p className={styles.text}>{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {newMessageBadge && (
          <button
            type="button"
            className={styles.newMsgPill}
            onClick={scrollToLatest}
          >
            New messages ↓
          </button>
        )}

        {error && (
          <div className={styles.errorBar} role="alert">
            {error}
          </div>
        )}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <input
            type="text"
            value={text}
            maxLength={400}
            placeholder="Share your thoughts on the match..."
            aria-label="Chat message"
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            disabled={sending}
            className={styles.input}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={sending || !text.trim()}
          >
            <Send size={15} aria-hidden="true" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
