import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Cpu,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Mic,
  Pause,
  Play,
  Radio,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  Target,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  controlAdminMatch,
  deleteAdminUser,
  getAdminAiStatus,
  getAdminAuditLogs,
  getAdminChat,
  getAdminMatchBalls,
  getAdminMatches,
  getAdminOverview,
  getAdminPredictions,
  getAdminReports,
  getAdminSettings,
  getAdminTeams,
  getAdminUsers,
  removeAdminChatMessage,
  sendAdminAnnouncement,
  updateAdminChatRestriction,
  updateAdminReport,
  updateAdminSettings,
  updateAdminUserRole,
  updateAdminUserStatus,
} from '../../services/adminService';
import styles from './AdminPanel.module.css';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'matches', label: 'Matches & Live', icon: Radio },
  { id: 'teams', label: 'Teams & Squads', icon: Shield },
  { id: 'commentary', label: 'Commentary', icon: Mic },
  { id: 'ai', label: 'AI Management', icon: Cpu },
  { id: 'chat', label: 'Chat Moderation', icon: MessageSquareWarning },
  { id: 'predictions', label: 'Predictions & Ranks', icon: Target },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'notifications', label: 'Announcements', icon: Bell },
  { id: 'audit', label: 'Admin Activity', icon: ScrollText },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

export function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [section, setSection] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [overview, setOverview] = useState(null);
  const [usersData, setUsersData] = useState({ users: [], total: 0 });
  const [userSearch, setUserSearch] = useState('');
  const [matchesData, setMatchesData] = useState({ matches: [], simulator: null });
  const [balls, setBalls] = useState([]);
  const [teams, setTeams] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatSearch, setChatSearch] = useState('');
  const [predData, setPredData] = useState({ predictions: [], leaderboard: [], total: 0 });
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [sysSettings, setSysSettings] = useState(null);
  const [announcementText, setAnnouncementText] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }, []);

  const loadSection = useCallback(async (target = section) => {
    setLoading(true);
    setError('');
    try {
      if (target === 'overview') {
        const res = await getAdminOverview();
        setOverview(res);
      } else if (target === 'users') {
        const qs = userSearch.trim() ? `search=${encodeURIComponent(userSearch.trim())}` : '';
        setUsersData(await getAdminUsers(qs));
      } else if (target === 'matches') {
        const [mRes, bRes] = await Promise.all([getAdminMatches(), getAdminMatchBalls('demo', 25)]);
        setMatchesData(mRes);
        setBalls(bRes?.balls || []);
      } else if (target === 'teams') {
        const res = await getAdminTeams();
        setTeams(res?.teams || []);
      } else if (target === 'commentary') {
        const res = await getAdminMatchBalls('demo', 40);
        setBalls(res?.balls || []);
      } else if (target === 'ai') {
        setAiStatus(await getAdminAiStatus());
      } else if (target === 'chat') {
        const qs = chatSearch.trim() ? `search=${encodeURIComponent(chatSearch.trim())}` : '';
        const res = await getAdminChat(qs);
        setChatMessages(res?.messages || []);
      } else if (target === 'predictions') {
        setPredData(await getAdminPredictions());
      } else if (target === 'reports') {
        const res = await getAdminReports();
        setReports(res?.reports || []);
      } else if (target === 'audit') {
        const res = await getAdminAuditLogs();
        setAuditLogs(res?.logs || []);
      } else if (target === 'settings' || target === 'notifications') {
        const res = await getAdminSettings();
        setSysSettings(res?.settings || null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [section, userSearch, chatSearch]);

  useEffect(() => {
    loadSection(section);
  }, [section, loadSection]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const handleSimControl = async (action) => {
    try {
      await controlAdminMatch('demo', action);
      showToast(`Simulator ${action}d successfully.`);
      loadSection('matches');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUserStatus = async (u) => {
    const next = u.status === 'suspended' ? 'active' : 'suspended';
    try {
      await updateAdminUserStatus(u.id, next);
      showToast(`${u.email} marked ${next}.`);
      loadSection('users');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChatRestrict = async (u) => {
    try {
      await updateAdminChatRestriction(u.id, !u.chatRestricted);
      showToast(`Chat ${!u.chatRestricted ? 'restricted' : 'restored'} for ${u.email}.`);
      loadSection('users');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUserRole = async (u, role) => {
    try {
      await updateAdminUserRole(u.id, role);
      showToast(`Role updated to ${role} for ${u.email}.`);
      loadSection('users');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Permanently delete user ${u.email}? This cannot be undone.`)) return;
    try {
      await deleteAdminUser(u.id);
      showToast(`Deleted ${u.email}.`);
      loadSection('users');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveChat = async (id) => {
    try {
      await removeAdminChatMessage(id);
      showToast('Chat message removed & broadcast.');
      loadSection('chat');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReportStatus = async (r, status) => {
    try {
      await updateAdminReport(r.id, { status });
      showToast(`Report marked ${status}.`);
      loadSection('reports');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementText.trim()) return;
    try {
      await sendAdminAnnouncement(announcementText.trim());
      setAnnouncementText('');
      showToast('Announcement broadcast live via WebSocket.');
      loadSection('notifications');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSettingToggle = async (key, val) => {
    try {
      const res = await updateAdminSettings({ [key]: val });
      setSysSettings(res.settings);
      showToast(`Updated ${key}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const activeNavLabel = SIDEBAR_ITEMS.find((i) => i.id === section)?.label || 'Overview';

  return (
    <div className={styles.shell}>
      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.brand}>
          <span className={styles.brandDot} />
          <div>
            <strong>Krikbuzz Admin</strong>
            <small>{user?.role?.toUpperCase()}</small>
          </div>
          <button
            type="button"
            className={styles.closeSidebar}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className={styles.nav}>
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.navItem} ${section === item.id ? styles.navActive : ''}`}
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={styles.sidebarFoot}>
          <Link to="/" className={styles.footLink}>
            ← Back to Live App
          </Link>
          <button type="button" className={styles.footLogout} onClick={handleLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.topLeft}>
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 className={styles.pageTitle}>{activeNavLabel}</h1>
          </div>

          <div className={styles.topRight}>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={() => loadSection(section)}
              disabled={loading}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <span className={styles.rolePill}>{user?.role?.replace('_', ' ').toUpperCase()}</span>
            <span className={styles.adminEmail}>{user?.email}</span>
          </div>
        </header>

        <div className={styles.content}>
          {toast && <div className={styles.toast}>{toast}</div>}
          {error && <div className={styles.errorBar}>{error}</div>}

          {/* 1. OVERVIEW */}
          {section === 'overview' && overview && (
            <>
              <div className={styles.kpiGrid}>
                {[
                  ['Total Users', overview.stats.totalUsers],
                  ['Active Users', overview.stats.activeUsers],
                  ['Online WS Fans', overview.stats.onlineWsClients],
                  ['Live Matches', overview.stats.liveMatches],
                  ['Total Balls', overview.stats.totalBalls],
                  ['Chat Messages', overview.stats.totalChatMessages],
                  ['Predictions', overview.stats.totalPredictions],
                  ['Open Reports', overview.stats.openReports],
                ].map(([label, val]) => (
                  <div key={label} className={styles.kpiCard}>
                    <span>{label}</span>
                    <strong>{val}</strong>
                  </div>
                ))}
              </div>

              <div className={styles.twoCol}>
                <div className={styles.panel}>
                  <h3>System Health</h3>
                  <ul className={styles.healthList}>
                    <li><span>MongoDB Atlas</span><strong className={styles.ok}>{overview.systemHealth.database}</strong></li>
                    <li><span>Simulator</span><strong className={overview.systemHealth.simulator?.isRunning ? styles.ok : styles.warn}>{overview.systemHealth.simulator?.isRunning ? `RUNNING (${overview.systemHealth.simulator.intervalMs}ms)` : 'PAUSED'}</strong></li>
                    <li><span>AI Provider</span><strong>{overview.systemHealth.ai?.provider} ({overview.systemHealth.ai?.model})</strong></li>
                    <li><span>Active Match</span><strong>{overview.activeMatch ? `${overview.activeMatch.battingTeam?.shortName} ${overview.activeMatch.totalRuns}/${overview.activeMatch.wickets} (${overview.activeMatch.currentOver})` : 'None'}</strong></li>
                  </ul>
                </div>

                <div className={styles.panel}>
                  <h3>Recent Admin Activity</h3>
                  {overview.recentLogs.length === 0 ? (
                    <p className={styles.muted}>No admin actions logged yet.</p>
                  ) : (
                    <ul className={styles.simpleList}>
                      {overview.recentLogs.map((l) => (
                        <li key={l.id}>
                          <strong>{l.action}</strong>
                          <span>{l.summary}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {/* 2. USERS */}
          {section === 'users' && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <h3>Users ({usersData.total})</h3>
                <div className={styles.searchRow}>
                  <input
                    className={styles.input}
                    placeholder="Search name or email…"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                  <button type="button" className={styles.actionBtn} onClick={() => loadSection('users')}>
                    Search
                  </button>
                </div>
              </div>

              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersData.users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <select
                            className={styles.select}
                            value={u.role}
                            disabled={u.id === user?.id}
                            onChange={(e) => handleUserRole(u, e.target.value)}
                          >
                            <option value="fan">fan</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                            {user?.role === 'super_admin' && (
                              <option value="super_admin">super_admin</option>
                            )}
                          </select>
                        </td>
                        <td>
                          <span className={u.status === 'suspended' ? styles.badgeBad : styles.badgeOk}>
                            {u.status}
                          </span>
                        </td>
                        <td>
                          <div className={styles.btnRow}>
                            <button type="button" className={styles.smallBtn} onClick={() => handleUserStatus(u)}>
                              {u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                            </button>
                            <button type="button" className={styles.smallBtn} onClick={() => handleChatRestrict(u)}>
                              {u.chatRestricted ? 'Unmute Chat' : 'Mute Chat'}
                            </button>
                            <button type="button" className={styles.smallDanger} onClick={() => handleDeleteUser(u)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. MATCHES & LIVE */}
          {section === 'matches' && (
            <>
              <div className={styles.panel}>
                <div className={styles.panelHead}>
                  <h3>Live Match Controls (demo)</h3>
                  <div className={styles.btnRow}>
                    <button type="button" className={styles.emeraldBtn} onClick={() => handleSimControl('start')}>
                      <Play size={14} /> Start / Resume
                    </button>
                    <button type="button" className={styles.dangerBtn} onClick={() => handleSimControl('pause')}>
                      <Pause size={14} /> Pause
                    </button>
                  </div>
                </div>
                {matchesData.matches.map((m) => (
                  <p key={m.matchId} className={styles.matchLine}>
                    <strong>{m.battingTeam?.name}</strong> {m.totalRuns}/{m.wickets} ({m.currentOver} ov) vs{' '}
                    <strong>{m.bowlingTeam?.name}</strong> • Seq #{m.lastSequenceNumber} • Status: {m.simulatorStatus}
                  </p>
                ))}
              </div>

              <div className={styles.panel}>
                <h3>Latest Persisted Deliveries</h3>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr><th>Seq</th><th>Ball</th><th>Matchup</th><th>Result</th><th>Runs</th></tr>
                    </thead>
                    <tbody>
                      {balls.slice(0, 20).map((b) => (
                        <tr key={b.sequenceNumber}>
                          <td>#{b.sequenceNumber}</td>
                          <td>{b.displayBall}</td>
                          <td>{b.bowler} → {b.batter}</td>
                          <td>{b.label}</td>
                          <td>{b.totalRuns}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 4. TEAMS */}
          {section === 'teams' && (
            <div className={styles.twoCol}>
              {teams.map((t) => (
                <div key={t.shortName} className={styles.panel}>
                  <h3>{t.name} ({t.shortName})</h3>
                  <p className={styles.muted}>Batting Squad</p>
                  <ul className={styles.simpleList}>
                    {t.battingOrder.map((p, idx) => (
                      <li key={p}><span>{idx + 1}. {p}</span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* 5. COMMENTARY */}
          {section === 'commentary' && (
            <div className={styles.panel}>
              <h3>Persisted Ball Commentary</h3>
              <ul className={styles.simpleList}>
                {balls.map((b) => (
                  <li key={b.sequenceNumber}>
                    <strong>#{b.sequenceNumber} ({b.displayBall}) {b.label}</strong>
                    <span>{b.commentary || 'No commentary recorded.'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 6. AI MANAGEMENT */}
          {section === 'ai' && aiStatus && (
            <div className={styles.panel}>
              <h3>AI Service Status (Secrets Hidden)</h3>
              <ul className={styles.healthList}>
                <li><span>Configured</span><strong className={aiStatus.ai.configured ? styles.ok : styles.warn}>{aiStatus.ai.configured ? 'YES' : 'FALLBACK ONLY'}</strong></li>
                <li><span>Provider</span><strong>{aiStatus.ai.provider}</strong></li>
                <li><span>Model</span><strong>{aiStatus.ai.model}</strong></li>
                <li><span>Tokens Used (Process)</span><strong>{aiStatus.ai.totalTokensUsed}</strong></li>
              </ul>
            </div>
          )}

          {/* 7. CHAT MODERATION */}
          {section === 'chat' && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <h3>Fan Chat Moderation</h3>
                <div className={styles.searchRow}>
                  <input
                    className={styles.input}
                    placeholder="Filter messages…"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                  />
                  <button type="button" className={styles.actionBtn} onClick={() => loadSection('chat')}>
                    Filter
                  </button>
                </div>
              </div>
              {chatMessages.length === 0 ? (
                <p className={styles.muted}>No chat messages found.</p>
              ) : (
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr><th>User</th><th>Message</th><th>Status</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {chatMessages.map((m) => (
                        <tr key={m.id}>
                          <td>{m.username}</td>
                          <td>{m.text}</td>
                          <td>{m.moderationStatus}</td>
                          <td>
                            {m.moderationStatus === 'approved' && (
                              <button type="button" className={styles.smallDanger} onClick={() => handleRemoveChat(m.id)}>
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 8. PREDICTIONS & LEADERBOARD */}
          {section === 'predictions' && (
            <div className={styles.twoCol}>
              <div className={styles.panel}>
                <h3><Trophy size={16} /> Live Leaderboard</h3>
                {predData.leaderboard.length === 0 ? (
                  <p className={styles.muted}>No scored predictions yet.</p>
                ) : (
                  <ul className={styles.healthList}>
                    {predData.leaderboard.map((row) => (
                      <li key={row.userId}>
                        <span>#{row.rank} {row.name}</span>
                        <strong>{row.totalPoints} pts ({row.correctPredictions}/{row.totalScored})</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className={styles.panel}>
                <h3>Recent Predictions ({predData.total})</h3>
                <ul className={styles.simpleList}>
                  {predData.predictions.slice(0, 15).map((p) => (
                    <li key={p.id}>
                      <strong>{p.userName} • Inn {p.innings} Ov {p.overNumber}</strong>
                      <span>Picked {p.selectedBucket} • {p.status} {p.awardedPoints !== null ? `(+${p.awardedPoints})` : ''}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* 9. REPORTS */}
          {section === 'reports' && (
            <div className={styles.panel}>
              <h3>User &amp; Content Reports</h3>
              {reports.length === 0 ? (
                <p className={styles.muted}>No reports submitted yet.</p>
              ) : (
                <ul className={styles.simpleList}>
                  {reports.map((r) => (
                    <li key={r.id}>
                      <strong>{r.category.toUpperCase()} — {r.status}</strong>
                      <span>{r.reason}</span>
                      <div className={styles.btnRow}>
                        <button type="button" className={styles.smallBtn} onClick={() => handleReportStatus(r, 'resolved')}>Resolve</button>
                        <button type="button" className={styles.smallBtn} onClick={() => handleReportStatus(r, 'dismissed')}>Dismiss</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* 10. ANNOUNCEMENTS */}
          {section === 'notifications' && (
            <div className={styles.panel}>
              <h3>Broadcast Live Announcement</h3>
              <form onSubmit={handleAnnouncement} className={styles.searchRow}>
                <input
                  className={styles.input}
                  placeholder="Write an announcement for connected fans…"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                />
                <button type="submit" className={styles.emeraldBtn}>
                  Send Live
                </button>
              </form>
              {sysSettings?.announcement && (
                <p className={styles.muted} style={{ marginTop: 12 }}>
                  Latest saved announcement: <strong>{sysSettings.announcement}</strong>
                </p>
              )}
            </div>
          )}

          {/* 11. AUDIT LOGS */}
          {section === 'audit' && (
            <div className={styles.panel}>
              <h3><Activity size={16} /> Immutable Admin Audit Logs</h3>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Time</th><th>Admin</th><th>Action</th><th>Summary</th></tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td>{new Date(l.createdAt).toLocaleString()}</td>
                        <td>{l.adminEmail}</td>
                        <td>{l.action}</td>
                        <td>{l.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. SYSTEM SETTINGS */}
          {section === 'settings' && sysSettings && (
            <div className={styles.panel}>
              <h3>Platform Feature Controls</h3>
              <ul className={styles.healthList}>
                {[
                  ['maintenanceMode', 'Maintenance Mode'],
                  ['registrationsEnabled', 'Allow New User Registrations'],
                  ['chatEnabled', 'Enable Fan Chat'],
                  ['commentaryEnabled', 'Enable Live Commentary'],
                  ['predictionsEnabled', 'Enable Over Predictions'],
                ].map(([key, label]) => (
                  <li key={key}>
                    <span>{label}</span>
                    <button
                      type="button"
                      className={sysSettings[key] ? styles.emeraldBtn : styles.smallBtn}
                      onClick={() => handleSettingToggle(key, !sysSettings[key])}
                    >
                      {sysSettings[key] ? 'ON' : 'OFF'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
