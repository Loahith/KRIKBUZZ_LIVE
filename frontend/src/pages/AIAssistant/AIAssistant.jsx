import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageHeader } from '../../components/common/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useMatch } from '../../hooks/useMatch';
import { askMatch } from '../../services/aiService';
import styles from './AIAssistant.module.css';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: "Welcome to Ask the Match.\n\nI'm your Krikbuzz Live cricket assistant. Ask me anything about the match, players, scorecard or recent overs.",
};

const SUGGESTED_QUESTIONS = [
  'Current match situation?',
  'Who is the top scorer?',
  'What happened in the last over?',
  'Who is bowling now?',
  'How many boundaries have been scored?',
  'Who is currently batting?',
];

export function AIAssistant() {
  const { token } = useAuth();
  const { matchState } = useMatch();
  const matchId = matchState.id || 'demo';

  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  async function submitQuestion(raw) {
    const trimmed = (raw || '').trim();
    if (!trimmed || loading) return;

    setError('');
    setQuestion('');
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
    ]);
    setLoading(true);

    try {
      const data = await askMatch({ matchId, question: trimmed, token });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.answer,
          source: data.source,
        },
      ]);
    } catch (err) {
      setError(err.message || 'Could not reach Ask the Match right now.');
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitQuestion(question);
  }

  function handleClear() {
    setMessages([WELCOME_MESSAGE]);
    setError('');
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Ask the Match"
        subtitle={`${matchState.battingTeam.name} vs ${matchState.bowlingTeam.name} • Grounded in verified match data`}
        action={
          <Button variant="secondary" size="sm" onClick={handleClear}>
            <Trash2 size={14} aria-hidden="true" />
            Clear Chat
          </Button>
        }
      />

      <Card padding="none" className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.headerTitle}>
            <Sparkles size={16} aria-hidden="true" />
            Krikbuzz AI Assistant
          </span>
          <span className={styles.headerHint}>Verified match facts only</span>
        </div>

        <div ref={listRef} className={styles.thread}>
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`${styles.row} ${msg.role === 'user' ? styles.userRow : styles.assistantRow}`}
            >
              <div
                className={`${styles.bubble} ${msg.role === 'user' ? styles.userBubble : styles.assistantBubble}`}
              >
                <p className={styles.text}>{msg.text}</p>
              </div>
            </div>
          ))}

          {loading && (
            <div className={`${styles.row} ${styles.assistantRow}`}>
              <div className={`${styles.bubble} ${styles.assistantBubble}`}>
                <p className={styles.typing}>Checking verified match data...</p>
              </div>
            </div>
          )}
        </div>

        <div className={styles.chipsWrap}>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => submitQuestion(q)}
              className={styles.chip}
            >
              {q}
            </button>
          ))}
        </div>

        {error && (
          <div className={styles.errorBar} role="alert">
            {error}
          </div>
        )}

        <form className={styles.composer} onSubmit={handleFormSubmit}>
          <input
            type="text"
            value={question}
            maxLength={300}
            placeholder="Ask about the score, players, or last over..."
            aria-label="Ask the Match question"
            onChange={(e) => {
              setQuestion(e.target.value);
              if (error) setError('');
            }}
            disabled={loading}
            className={styles.input}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading || !question.trim()}
          >
            <Send size={15} aria-hidden="true" />
            <span>Ask</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
